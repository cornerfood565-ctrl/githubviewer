import { json, err, guard, isResponse } from "@/lib/api";
import { rateLimit } from "@/lib/rateLimit";
import { isGroqConfigured } from "@/lib/env";
import { getSettings, getInstallation, createInspection, updateInspection, addFindings, upsertRepository } from "@/lib/store";
import { fetchRepoMeta, fetchRepoTree, fetchFileContent, getInstallationToken } from "@/lib/github";
import { isEligible, buildChunks, redactSecrets, priority } from "@/lib/inspect-context";
import { callGroqChunk, computeHealthScore } from "@/lib/groq";
import { sendDiscordWebhook, webhookFromIntegration, renderTemplate } from "@/lib/discord";
import { getDiscordIntegration, logNotification } from "@/lib/store";
import { uid, nowIso } from "@/lib/crypto";
import type { Category, Finding, Severity } from "@/lib/types";

const VALID_SEVERITY: Severity[] = ["critical", "high", "medium", "low"];
const VALID_CATEGORY: Category[] = ["bugs", "code_quality", "security", "dependencies", "dead_code", "architecture", "performance", "improvements"];

export const maxDuration = 300;
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const g = await guard(); if (isResponse(g)) return g;
  const userId = g.session.user.id;

  if (!rateLimit(`inspect:${userId}`, 5, 60 * 60 * 1000)) return err("Inspection rate limit reached (5 per hour). Please wait and try again.", 429);
  if (!isGroqConfigured()) return err("GROQ_API_KEY is not configured on the server. Inspections cannot run without it — no findings will be fabricated.", 503);

  const body = await req.json().catch(() => ({}));
  const repoFullName = typeof body.repoFullName === "string" ? body.repoFullName.trim() : "";
  const installationId = Number.isInteger(body.installationId) ? body.installationId : null;
  const branchOverride = typeof body.branch === "string" && body.branch ? body.branch : null;
  if (!/^[\w.-]+\/[\w.-]+$/.test(repoFullName)) return err("repoFullName must look like owner/repository.", 400);

  const started = Date.now();
  const settings = await getSettings(g.session.token, userId).catch(() => ({
    user_id: userId, groq_model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
    max_context_chars: 110000, max_files: 60, min_confidence: 40, created_at: nowIso(), updated_at: nowIso(),
  }));

  const inspectionId = uid();
  const baseInspection = {
    id: inspectionId, user_id: userId, repository_id: null, repo_full_name: repoFullName,
    branch: branchOverride || "", status: "running" as const, health_score: null,
    files_analyzed: 0, files_considered: 0, duration_ms: null, model: settings.groq_model,
    error: null, summary: null, created_at: nowIso(), completed_at: null,
  };
  await createInspection(g.session.token, baseInspection).catch(() => undefined);

  const fail = async (message: string) => {
    await updateInspection(g.session.token, inspectionId, { status: "failed", error: message, duration_ms: Date.now() - started, completed_at: nowIso() }).catch(() => undefined);
    await notifyDiscord(g.session.token, userId, "inspection_failed", `❌ Inspection failed for **${repoFullName}**\n${message}`).catch(() => undefined);
    return err(message, 502);
  };

  try {
    // 1. Verify repository access. With an installation we use an installation
    // token (scoped, short-lived). Without one we only read public repos.
    let accessToken: string | null = null;
    if (installationId) {
      const inst = await getInstallation(g.session.token, userId, installationId);
      if (!inst) return await fail("GitHub installation not found for this account. Reconnect GitHub and try again.");
      accessToken = await getInstallationToken(installationId).catch((e) => { throw new Error(`Could not obtain installation token: ${e.message}`); });
    }

    const meta = await fetchRepoMeta(repoFullName, accessToken);
    if (installationId && !meta) return await fail("Repository is not accessible through this installation.");
    const branch = branchOverride || meta.default_branch;
    await upsertRepository(g.session.token, {
      id: uid(), user_id: userId, installation_id: installationId, github_id: meta.id,
      full_name: meta.full_name, name: meta.name, owner: meta.owner.login, private: meta.private,
      default_branch: meta.default_branch, description: meta.description, html_url: meta.html_url,
      language: meta.language, stargazers_count: meta.stargazers_count, forks_count: meta.forks_count,
      pushed_at: meta.pushed_at, updated_at: meta.updated_at, last_synced_at: nowIso(),
    }).catch(() => undefined);

    await updateInspection(g.session.token, inspectionId, { branch }).catch(() => undefined);

    // 2. Collect a filtered, prioritized file set. Never send a whole repo blindly.
    const tree = await fetchRepoTree(repoFullName, branch, accessToken);
    const eligible = tree.filter(isEligible)
      .sort((a, b) => priority(a.path) - priority(b.path) || (a.size || 0) - (b.size || 0))
      .slice(0, settings.max_files);
    if (!eligible.length) return await fail("No supported source files were found in this repository after filtering.");

    const files: Array<{ path: string; content: string }> = [];
    for (const entry of eligible) {
      const raw = await fetchFileContent(repoFullName, entry.path, accessToken);
      if (raw) files.push({ path: entry.path, content: redactSecrets(raw) });
    }
    if (!files.length) return await fail("Source files could not be read from GitHub (possibly binary or access-restricted).");

    // 3. Chunk context under the configured budget and call Groq per chunk.
    const chunks = buildChunks(files, Math.max(12_000, Math.floor(settings.max_context_chars / 2)));
    const allRaw: any[] = [];
    const mergedSummary: Record<string, string> = {};
    for (let i = 0; i < chunks.length; i++) {
      const analysis = await callGroqChunk({
        model: settings.groq_model, repo: repoFullName, branch,
        chunkIndex: i, chunkCount: chunks.length, context: chunks[i],
        settings: { min_confidence: settings.min_confidence },
      });
      for (const [k, v] of Object.entries(analysis.summary || {})) {
        if (typeof v === "string" && v.trim() && !mergedSummary[k]) mergedSummary[k] = redactSecrets(v);
      }
      allRaw.push(...analysis.findings);
    }

    // 4. Validate / sanitize AI output. Drop anything malformed or low-confidence.
    const seen = new Set<string>();
    const findings: Finding[] = [];
    for (const f of allRaw) {
      if (!f || typeof f.title !== "string" || !f.title.trim()) continue;
      const severity = VALID_SEVERITY.includes(f.severity) ? f.severity : "low";
      const category = VALID_CATEGORY.includes(f.category) ? f.category : "code_quality";
      const confidence = typeof f.confidence === "number" ? Math.max(0, Math.min(100, Math.round(f.confidence))) : 50;
      if (confidence < settings.min_confidence) continue;
      const key = `${category}:${severity}:${f.title.toLowerCase()}:${f.file_path || ""}`;
      if (seen.has(key)) continue; seen.add(key);
      findings.push({
        id: uid(), inspection_id: inspectionId, user_id: userId, category, severity,
        title: f.title.trim().slice(0, 200),
        file_path: typeof f.file_path === "string" && f.file_path ? f.file_path : null,
        line_start: Number.isInteger(f.line_start) && f.line_start > 0 ? f.line_start : null,
        line_end: Number.isInteger(f.line_end) && f.line_end > 0 ? f.line_end : null,
        explanation: redactSecrets(String(f.explanation || "")).slice(0, 4000),
        why_it_matters: redactSecrets(String(f.why_it_matters || "")).slice(0, 2000),
        suggested_solution: redactSecrets(String(f.suggested_solution || "")).slice(0, 3000),
        confidence, verified: false, created_at: nowIso(),
      });
    }

    const health = computeHealthScore(findings);
    const summary = {
      overview: mergedSummary.overview || `${findings.length} finding(s) across ${files.length} analyzed file(s).`,
      code_quality: mergedSummary.code_quality || "See findings for code-quality notes.",
      security: mergedSummary.security || "No verified security conclusion — review security-category findings.",
      dependencies: mergedSummary.dependencies || "Dependency analysis is limited to manifests present in the sampled files.",
      performance: mergedSummary.performance || "See performance-category findings.",
      architecture: mergedSummary.architecture || "See architecture-category findings.",
    };

    await addFindings(g.session.token, findings);
    await updateInspection(g.session.token, inspectionId, {
      status: "completed", health_score: health, files_analyzed: files.length,
      files_considered: tree.filter(isEligible).length, duration_ms: Date.now() - started,
      summary, completed_at: nowIso(),
    });

    const criticalCount = findings.filter((f) => f.severity === "critical").length;
    const template = "{{repo}} inspection complete — health score {{score}}/100 ({{critical}} critical).";
    await notifyDiscord(g.session.token, userId, criticalCount ? "critical_detected" : "inspection_completed", renderTemplate(template, { repo: repoFullName, score: String(health), critical: String(criticalCount) })).catch(() => undefined);

    return json({
      inspection: { id: inspectionId, repo_full_name: repoFullName, branch, status: "completed", health_score: health, files_analyzed: files.length, duration_ms: Date.now() - started },
      findings,
      summary,
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Inspection failed unexpectedly.";
    return await fail(message);
  }
}

async function notifyDiscord(token: string, userId: string, kind: "inspection_completed" | "critical_detected" | "inspection_failed", message: string) {
  const integration = await getDiscordIntegration(token, userId).catch(() => null);
  if (!integration?.enabled || !integration.encrypted_webhook_url) return;
  const flag = kind === "inspection_completed" ? integration.notify_inspection_completed
    : kind === "critical_detected" ? integration.notify_critical
    : integration.notify_inspection_failed;
  if (!flag) return;
  const url = webhookFromIntegration(integration);
  if (!url) return;
  const result = await sendDiscordWebhook(url, message);
  await logNotification(token, {
    id: uid(), user_id: userId, kind, channel: "discord-webhook", status: result.ok ? "sent" : "failed",
    message_preview: message.slice(0, 200), error: result.error || null, created_at: nowIso(),
  }).catch(() => undefined);
}

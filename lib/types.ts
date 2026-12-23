export type Severity = "critical" | "high" | "medium" | "low";
export type Category =
  | "bugs" | "code_quality" | "security" | "dependencies" | "dead_code" | "architecture" | "performance" | "improvements";

export interface User { id: string; email: string; created_at?: string }
export interface Profile {
  id: string; user_id: string; email: string; display_name: string | null;
  avatar_url: string | null; github_username: string | null; timezone: string;
  created_at: string; updated_at: string;
}
export interface GithubInstallation {
  id: string; user_id: string; installation_id: number; account_login: string;
  account_type: string; repository_selection: string; status: "connected" | "disconnected";
  encrypted_access_token: string | null; created_at: string; updated_at: string;
}
export interface Repository {
  id: string; user_id: string; installation_id: number | null; github_id: number;
  full_name: string; name: string; owner: string; private: boolean;
  default_branch: string; description: string | null; html_url: string;
  language: string | null; stargazers_count: number; forks_count: number;
  pushed_at: string | null; updated_at: string; last_synced_at: string;
}
export interface Inspection {
  id: string; user_id: string; repository_id: string | null; repo_full_name: string;
  branch: string; status: "queued" | "running" | "completed" | "failed";
  health_score: number | null; files_analyzed: number; files_considered: number;
  duration_ms: number | null; model: string | null; error: string | null;
  summary: Record<string, string> | null; created_at: string; completed_at: string | null;
}
export interface Finding {
  id: string; inspection_id: string; user_id: string; category: Category;
  severity: Severity; title: string; file_path: string | null; line_start: number | null;
  line_end: number | null; explanation: string; why_it_matters: string;
  suggested_solution: string; confidence: number; verified: boolean; created_at: string;
}
export interface InspectionReport {
  id: string; inspection_id: string; user_id: string; repo_full_name: string;
  health_score: number; generated_at: string; findings: Finding[];
  summary: Record<string, string> | null;
}
export interface DiscordIntegration {
  id: string; user_id: string; encrypted_webhook_url: string | null;
  webhook_masked: string | null; enabled: boolean;
  notify_inspection_completed: boolean; notify_critical: boolean;
  notify_inspection_failed: boolean; notify_reminders: boolean; notify_weekly_summary: boolean;
  custom_message: string; test_status: "never" | "success" | "failed";
  last_test_at: string | null; created_at: string; updated_at: string;
}
export interface Reminder {
  id: string; user_id: string; title: string; description: string;
  scheduled_at: string; timezone: string; frequency: "once" | "daily" | "weekly" | "monthly";
  status: "active" | "paused" | "completed" | "cancelled"; next_run_at: string;
  created_at: string; updated_at: string;
}
export interface NotificationLog {
  id: string; user_id: string; kind: string; channel: string; status: "sent" | "failed";
  message_preview: string; error: string | null; created_at: string;
}
export interface UserSettings {
  user_id: string; groq_model: string; max_context_chars: number;
  max_files: number; min_confidence: number; created_at: string; updated_at: string;
}
export interface LocalDb {
  users: Array<User & { password_hash: string; password_salt: string; sessions: Record<string, { created_at: string }> }>;
  profiles: Profile[]; github_installations: GithubInstallation[]; repositories: Repository[];
  inspections: Inspection[]; findings: Finding[]; discord_integrations: DiscordIntegration[];
  reminders: Reminder[]; notification_logs: NotificationLog[]; user_settings: UserSettings[];
  password_resets: Array<{ token_hash: string; user_id: string; expires_at: string; used: boolean }>;
}

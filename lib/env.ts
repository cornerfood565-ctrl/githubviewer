export const env = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "",
  supabaseServiceKey: process.env.SUPABASE_SERVICE_ROLE_KEY || "",
  sessionSecret: process.env.SESSION_SECRET || "dev-only-insecure-session-secret-change-me",
  groqApiKey: process.env.GROQ_API_KEY || "",
  groqModel: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
  githubAppId: process.env.GITHUB_APP_ID || "",
  githubPrivateKey: (process.env.GITHUB_PRIVATE_KEY || "").replace(/\\n/g, "\n"),
  githubClientId: process.env.GITHUB_CLIENT_ID || "",
  githubClientSecret: process.env.GITHUB_CLIENT_SECRET || "",
  discordBotToken: process.env.DISCORD_BOT_TOKEN || "",
  discordClientId: process.env.DISCORD_CLIENT_ID || "",
  discordClientSecret: process.env.DISCORD_CLIENT_SECRET || "",
  cronSecret: process.env.CRON_SECRET || "",
  appUrl: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
};

export const isSupabaseConfigured = () => Boolean(env.supabaseUrl && env.supabaseAnonKey);
export const isGroqConfigured = () => Boolean(env.groqApiKey);
export const isGithubConfigured = () => Boolean(env.githubClientId && env.githubClientSecret);
export const isGithubAppConfigured = () => Boolean(env.githubAppId && env.githubPrivateKey);
export const isLocalMode = () => !isSupabaseConfigured();

/** Public-safe configuration flags — never expose secrets to the client. */
export function publicConfig() {
  return {
    mode: isLocalMode() ? "local" : "supabase",
    supabaseConfigured: isSupabaseConfigured(),
    groqConfigured: isGroqConfigured(),
    groqModel: env.groqModel,
    githubConfigured: isGithubConfigured(),
    githubAppConfigured: isGithubAppConfigured(),
    discordBotConfigured: Boolean(env.discordBotToken && env.discordClientId),
    appUrl: env.appUrl,
  };
}

import { App } from "@octokit/app";
let app: App | null = null;
export function getGitHubApp() {
  const appId=process.env.GITHUB_APP_ID;
  const privateKey=process.env.GITHUB_PRIVATE_KEY?.replace(/\\n/g,"\n");
  if(!appId||!privateKey) throw new Error("GitHub App credentials are not configured.");
  if(!app) app=new App({appId,privateKey});
  return app;
}
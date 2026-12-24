import {NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";
import {getGitHubApp} from "@/lib/github/app";
export async function POST(){
 const supabase=await createClient();const{data:{user}}=await supabase.auth.getUser();if(!user)return NextResponse.json({error:"Unauthorized"},{status:401});
 const{data:installations,error:installError}=await supabase.from("github_installations").select("installation_id").eq("user_id",user.id);
 if(installError)return NextResponse.json({error:"Could not load GitHub installation"},{status:500});
 if(!installations?.length)return NextResponse.json({error:"Install the GitHub App first."},{status:409});
 try{
  const app=getGitHubApp();let synced=0;
  for(const installation of installations){
   const octokit=await app.getInstallationOctokit(Number(installation.installation_id));
   const repos=await octokit.paginate(octokit.rest.apps.listReposAccessibleToInstallation,{per_page:100});
   for(const repo of repos){
    const{error}=await supabase.from("repositories").upsert({user_id:user.id,github_repo_id:repo.id,installation_id:Number(installation.installation_id),full_name:repo.full_name,description:repo.description,default_branch:repo.default_branch,language:repo.language,updated_at:repo.updated_at},{onConflict:"user_id,github_repo_id"});
    if(error)throw new Error("Repository sync failed.");
    synced++;
   }
  }
  return NextResponse.json({ok:true,synced});
 }catch(e){return NextResponse.json({error:e instanceof Error?e.message:"GitHub sync failed."},{status:502});}
}
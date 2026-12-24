import {NextResponse} from "next/server";
import {z} from "zod";
import {createClient} from "@/lib/supabase/server";
const schema=z.object({installation_id:z.number().int().positive(),account_login:z.string().max(100).optional()});
export async function POST(req:Request){
 const supabase=await createClient();const{data:{user}}=await supabase.auth.getUser();if(!user)return NextResponse.json({error:"Unauthorized"},{status:401});
 const parsed=schema.safeParse(await req.json().catch(()=>null));if(!parsed.success)return NextResponse.json({error:"Invalid installation payload"},{status:400});
 const{error}=await supabase.from("github_installations").upsert({user_id:user.id,installation_id:parsed.data.installation_id,account_login:parsed.data.account_login??null},{onConflict:"user_id,installation_id"});
 if(error)return NextResponse.json({error:"Could not save GitHub installation"},{status:500});
 return NextResponse.json({ok:true});
}
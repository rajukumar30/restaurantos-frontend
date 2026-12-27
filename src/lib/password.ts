const API=(process.env.NEXT_PUBLIC_API_BASE_URL??"https://krlio-g5egfgctbteadvc4.westus3-01.azurewebsites.net").replace(/\/$/,"");
export const PASSWORD_HINT="At least 12 characters. A few unrelated words work well.";
export const resetTokenPattern=/^[0-9a-f]{64}$/;

/** Mirrors the API's rules. Returns a message to show, or null when the password is acceptable. */
export function passwordProblem(password:string,confirmation?:string):string|null{
 if(!password.trim()||password.length<12)return "Use at least 12 characters.";
 if(new TextEncoder().encode(password).length>72)return "Use at most 72 characters (fewer with emoji or non-English letters).";
 if(confirmation!==undefined&&password!==confirmation)return "The two passwords do not match.";
 return null;
}

/** Sends a password request and returns the API's message, or throws an error that is safe to show. */
export async function passwordRequest(action:"change"|"forgot"|"reset",body:Record<string,string>,token?:string):Promise<string>{
 let response:Response;
 try{
  response=await fetch(API+"/api/v1/auth/password/"+action,{
   method:"POST",cache:"no-store",
   headers:{"Content-Type":"application/json",...(token?{Authorization:"Bearer "+token}:{})},
   body:JSON.stringify(body),
  });
 }catch{throw new Error("Could not reach Orvilo. Check your connection and try again.");}
 const payload=await response.json().catch(()=>null);
 if(response.status===429)throw new Error("Too many attempts. Wait a few minutes and try again.");
 if(!response.ok||!payload?.success)throw new Error(payload?.detail||payload?.message||"Request failed ("+response.status+"). Please try again.");
 return payload.message as string;
}

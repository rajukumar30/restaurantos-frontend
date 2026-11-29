export const ONBOARDING_API=process.env.NEXT_PUBLIC_API_BASE_URL??"https://krlio-g5egfgctbteadvc4.westus3-01.azurewebsites.net";
export const rupees=(paise:number)=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:2}).format(paise/100);
export type Plan={id:string;name:string;description:string|null;monthlyPricePaise:number;annualPricePaise:number};
export async function onboardingRequest<T>(path:string,options:RequestInit={},admin=false):Promise<T>{
 const token=admin?localStorage.getItem("restaurantos_access_token"):null;
 if(admin&&!token)throw Error("Sign in again.");
 const r=await fetch(ONBOARDING_API+"/api/v1/"+(admin?"platform":"public")+"/onboarding"+path,{...options,cache:"no-store",headers:{"Content-Type":"application/json",...(token?{Authorization:"Bearer "+token}:{}),...options.headers}});
 const p=await r.json().catch(()=>null);
 if(!r.ok||!p?.success)throw Error(p?.detail||p?.message||"Request failed ("+r.status+"). Please try again.");
 return p.data as T;
}

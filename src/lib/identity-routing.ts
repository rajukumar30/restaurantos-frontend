import {tenantBaseDomain, validTenantSubdomain} from "./tenant-domain";

export const identityEnabled = process.env.NEXT_PUBLIC_IDENTITY_ENABLED === "true";
export const identityOrigin = "https://id." + tenantBaseDomain;
export const platformOrigin = "https://" + tenantBaseDomain;
export const identityHost = "id." + tenantBaseDomain;
export const adminHost = "admin." + tenantBaseDomain;
export const identityKey = "orvilo_identity_session";
export const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const proofPattern = /^[A-Za-z0-9_-]{43}$/;
export function workspaceLabel(host: string): string | null {
 const suffix = "." + tenantBaseDomain;
 if (!tenantBaseDomain || !host.endsWith(suffix)) return null;
 const label = host.slice(0, -suffix.length);
 return label === "admin" || validTenantSubdomain(label) ? label : null;
}
export function workspaceOrigin(label: string): string | null {
 return label === "admin" || validTenantSubdomain(label) ? "https://" + label + "." + tenantBaseDomain : null;
}
export type IdentityMembership = {tenantId:string; tenantName:string; roles:string; subdomain:string};
export type IdentitySession = {accessToken:string;userId:string;name:string;email:string;authorities:string[];memberships:IdentityMembership[]};
export type WorkspaceChoice = {label:string;tenantId:string|null;name:string;roles:string};
export function workspaceChoices(session: IdentitySession): WorkspaceChoice[] {
 const choices: WorkspaceChoice[] = [];
 if (session.authorities?.includes("PLATFORM_ADMIN")) choices.push({label:"admin",tenantId:null,name:"Orvilo administration",roles:"Super Admin"});
 for (const m of session.memberships ?? []) if (uuidPattern.test(m.tenantId) && typeof m.subdomain === "string" && validTenantSubdomain(m.subdomain))
  choices.push({label:m.subdomain,tenantId:m.tenantId,name:m.tenantName,roles:m.roles});
 return choices;
}
export function dashboardPath(choice:WorkspaceChoice):string {
 if(choice.label==="admin")return "/admin/dashboard";
 return /(?:^|[,;\s])(?:RESTAURANT_OWNER|OWNER)(?:$|[,;\s])/i.test(choice.roles) ? "/owner/" : "/staff/";
}
export function tokenClaims(token:string): {exp?:number;jti?:string;identityOnly?:boolean;workspaceKind?:string;workspaceTenant?:string;workspaceSource?:string} {
 try{return JSON.parse(atob(token.split(".")[1].replace(/-/g,"+").replace(/_/g,"/")));}catch{return {};}
}
export function isIdentitySession(session: IdentitySession | null):session is IdentitySession {
 if(!session || typeof session.accessToken!=="string")return false;
 const p=tokenClaims(session.accessToken);
 return p.identityOnly===true && typeof p.exp==="number" && p.exp*1000>Date.now()+1000;
}

import { NextRequest, NextResponse } from "next/server";
import { tenantBaseDomain, tenantSubdomain } from "@/lib/tenant-domain";
import {identityEnabled,identityHost,adminHost,identityOrigin,workspaceLabel} from "@/lib/identity-routing";

export function middleware(request: NextRequest) {
 const host=(request.headers.get("host")??"").split(":")[0].toLowerCase().replace(/\.$/,"");
 const path=request.nextUrl.pathname;
 const rewrite=(pathname:string)=>{const url=request.nextUrl.clone();url.pathname=pathname;return NextResponse.rewrite(url);};
 const missing=()=>new NextResponse("Not found",{status:404});
 const isDashboard=/^\/(owner|staff|admin)(\/|$)/.test(path);
 const isLogin=path==="/login"||path==="/login/";
 const isTransfer=/^\/workspace\/(connect|callback)\/?$/.test(path);
 if(identityEnabled&&host===tenantBaseDomain&&(isLogin||isDashboard))return NextResponse.redirect(identityOrigin+"/login");
 if(host===identityHost){
  if(!identityEnabled)return missing();
  if(path==="/"||isLogin)return rewrite("/identity");
  return path==="/identity"?NextResponse.next():missing();
 }
 if(host===adminHost){
  if(!identityEnabled)return missing();
  if(path==="/"||isLogin)return rewrite("/workspace/connect");
  return isTransfer||/^\/admin(\/|$)/.test(path)?NextResponse.next():missing();
 }
 if(tenantBaseDomain&&host.endsWith("."+tenantBaseDomain)){
  const label=tenantSubdomain(host);
  if(!label||!workspaceLabel(host))return missing();
  if(path==="/"||path==="/menu"||path==="/menu/")return rewrite("/tenant-host/"+label);
  if(identityEnabled&&isLogin)return rewrite("/workspace/connect");
  if(identityEnabled&&(/^\/admin(\/|$)/.test(path)||path==="/identity"))return missing();
  if(isTransfer&&!identityEnabled)return missing();
  return NextResponse.next();
 }
 if(path==="/identity"||isTransfer)return missing();
 return NextResponse.next();
}
export const config={matcher:["/((?!_next/|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:png|jpg|jpeg|svg|webp|ico|gif|woff2?|css|js|mp4|pdf)$).*)"]};

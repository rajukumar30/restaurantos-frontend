import {androidAssetLinks} from "@/lib/android-assetlinks";
export const dynamic="force-dynamic";
export function GET(){
 const links=androidAssetLinks(process.env.ORVILO_ANDROID_CERT_SHA256);
 if(!links)return new Response("Android release verification not configured",{status:404,headers:{"Cache-Control":"no-store"}});
 return Response.json(links,{headers:{"Cache-Control":"public, max-age=300"}});
}

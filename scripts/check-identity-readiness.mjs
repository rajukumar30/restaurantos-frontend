import {randomBytes} from "node:crypto";
import {pathToFileURL} from "node:url";

export async function verifyIdentityBackend({api, domain, request=fetch}) {
  const url=new URL(api);
  if(url.protocol!=="https:"||url.username||url.password||url.search||url.hash)throw new Error("Identity API must use HTTPS.");
  if(!/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(domain))throw new Error("Invalid identity base domain.");
  const origin="https://admin."+domain;
  const body=JSON.stringify({label:"admin",code:randomBytes(32).toString("base64url"),verifier:randomBytes(32).toString("base64url")});
  const response=await request(api.replace(/\/+$/,"")+"/api/v1/auth/workspace/exchange",{
    method:"POST",headers:{Origin:origin,"Content-Type":"application/json"},body,redirect:"error",signal:AbortSignal.timeout(20000)
  });
  // An enabled exchange endpoint rejects a nonexistent code with 401.
  // A disabled endpoint returns 404. No real credentials or codes are used.
  if(response.status!==401||response.headers.get("access-control-allow-origin")!==origin)throw new Error("Identity readiness failed: expected 401 and the exact workspace CORS origin; received "+response.status+". Existing deployment must remain active.");
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href && process.env.NEXT_PUBLIC_IDENTITY_ENABLED==="true" && process.env.VERCEL_ENV==="production") {
  try {
    await verifyIdentityBackend({api:process.env.NEXT_PUBLIC_API_BASE_URL??"",domain:(process.env.NEXT_PUBLIC_TENANT_BASE_DOMAIN??"orvilo.byraju.in").trim().toLowerCase().replace(/\.$/,"")});
    console.log("Identity API readiness check passed.");
  } catch(error) {
    console.error("Identity release blocked:", error instanceof Error?error.message:"Backend check failed.");
    process.exitCode=1;
  }
}

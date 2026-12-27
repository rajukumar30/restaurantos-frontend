"use client";

import { FormEvent, useEffect, useState } from "react";
import { LockKeyhole, Mail, Eye, EyeOff } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {PublicShell} from "@/components/public-site";
import {ProductExample} from "@/components/public-workflow";
import {membershipRoles,staffRole,roleHome} from "../staff/role-routes";

const API = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "");

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword,setShowPassword] = useState(false);
  const [needsAuthenticator, setNeedsAuthenticator] = useState(false);
  const [authenticatorCode, setAuthenticatorCode] = useState("");
  const [passwordChanged, setPasswordChanged] = useState(false);
  useEffect(()=>setPasswordChanged(new URLSearchParams(window.location.search).get("reason")==="password-changed"),[]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    localStorage.removeItem("restaurantos_access_token");
    localStorage.removeItem("restaurantos_user");
    const startedAt = performance.now();
    try {
      if (!API) throw new Error("Backend URL is not configured. Set NEXT_PUBLIC_API_BASE_URL in Vercel.");
      const response = await fetch(`${API}/api/v1/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, ...(needsAuthenticator ? { authenticatorCode } : {}) }),
      });
      const apiElapsedMs = Math.round(performance.now() - startedAt);
      console.info("[Orvilo performance] Login API response:", apiElapsedMs, "ms", "status:", response.status);
      if (response.status === 428) {
        setNeedsAuthenticator(true);
        setAuthenticatorCode("");
        return;
      }
      if (response.status === 429) {
        throw new Error("Too many sign-in attempts. Wait a few minutes and try again.");
      }
      const raw = await response.text();
      let payload = null;
      if (raw.trim()) {
        try { payload = JSON.parse(raw); } catch { /* Upstream can return HTML. */ }
      }
      if (!response.ok) {
        const message=payload?.message||payload?.error||"";
        throw new Error(response.status===403 ? "Account disabled or access denied. Contact your restaurant administrator." : (message||"Login failed (HTTP "+response.status+")."));
      }
      if (!payload?.success || !payload.data) throw new Error("Login server returned an empty or invalid response. Please retry.");
      if(!(payload.data.authorities??[]).includes("PLATFORM_ADMIN")&&!(payload.data.memberships??[]).length)
        throw new Error("Account disabled or access denied. Contact your restaurant administrator.");
      if(new URLSearchParams(window.location.search).get("next")==="/business"&&((payload.data.authorities??[]).includes("PLATFORM_ADMIN")||!(payload.data.memberships??[]).length))throw new Error("Orvilo Business is for restaurant owners and staff. Use your restaurant account.");
      localStorage.setItem("restaurantos_access_token", payload.data.accessToken);
      localStorage.setItem("restaurantos_user", JSON.stringify({
        userId: payload.data.userId,
        name: payload.data.name,
        email: payload.data.email,
        authorities: payload.data.authorities,
        memberships: payload.data.memberships ?? [],
      }));
      const roles=membershipRoles(payload.data.memberships??[]);
      const roleKeys=roles.map(r=>r.toUpperCase());
      const next=new URLSearchParams(window.location.search).get("next");
      const destination=(payload.data.authorities??[]).includes("PLATFORM_ADMIN")?"/admin/":roleKeys.includes("OWNER")?"/owner/":(payload.data.memberships??[]).length?roleHome(staffRole(roles)):"/login";
      const staffDestination=destination.startsWith("/staff/");
      const allowedNext=next&&next.startsWith("/")&&!next.startsWith("//")&&!next.includes("\\\\")&&(
       (destination==="/admin/"&&next.startsWith("/admin/"))||
       (destination==="/owner/"&&next.startsWith("/owner/"))||
       (staffDestination&&(next===destination||next==="/staff/"||next==="/staff/dashboard"||
         (staffRole(roles)==="MANAGER"&&["/staff/kitchen","/staff/tables","/staff/billing"].includes(next))||
         (staffRole(roles)==="WAITER"&&next==="/staff/tables")||
         (staffRole(roles)==="CASHIER"&&next==="/staff/billing")))
      );
      const safeNext=allowedNext&&next?next:destination;
      console.info("[Orvilo performance] Login processing and navigation initiated:", Math.round(performance.now() - startedAt), "ms");
      router.replace(safeNext);
    } catch (err) {
      console.warn("[Orvilo performance] Login request failed after", Math.round(performance.now() - startedAt), "ms");
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return <PublicShell path="/login"><main className="marketing-wrap marketing-auth">
      <div className="marketing-auth-aside">
        <p className="marketing-label">Restaurant workspace</p>
        <h2>Your next service starts here.</h2>
        <ProductExample kind="kitchen" />
      </div>
      <section className="marketing-form">
        <h1>Sign in to Orvilo.</h1>
        <p className="mt-3 mb-6 text-sm text-[#505b4f]">Use your restaurant workspace credentials.</p>
          {passwordChanged&&<p role="status" className="mb-5 rounded-xl bg-[#eaf2e9] px-4 py-3 text-sm">Password changed. Sign in with your new password.</p>}
          <form onSubmit={submit} className="space-y-5">
            <label className="block"><span className="text-sm font-semibold text-[#42463e]">Email address</span><span className="mt-2 flex items-center gap-3 rounded-xl border border-[#dedbd3] bg-[#fdfcf9] px-4 focus-within:border-[#d56a45] focus-within:ring-2 focus-within:ring-[#f7e2d8]"><Mail size={18} className="shrink-0 text-[#878b80]"/><input type="email" required maxLength={255} autoComplete="email" value={email} onChange={e=>{setEmail(e.target.value);setNeedsAuthenticator(false);setAuthenticatorCode("");}} placeholder="you@restaurant.com" className="min-w-0 w-full bg-transparent py-3.5 text-base outline-none"/></span></label>
            <label className="block"><span className="text-sm font-semibold text-[#42463e]">Password</span><span className="mt-2 flex items-center gap-3 rounded-xl border border-[#dedbd3] bg-[#fdfcf9] px-4 focus-within:border-[#d56a45] focus-within:ring-2 focus-within:ring-[#f7e2d8]"><LockKeyhole size={18} className="shrink-0 text-[#878b80]"/><input type={showPassword?"text":"password"} required maxLength={100} autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter your password" className="min-w-0 w-full bg-transparent py-3.5 text-base outline-none"/><button type="button" aria-label={showPassword?"Hide password":"Show password"} onClick={()=>setShowPassword(v=>!v)} className="shrink-0 p-1 text-[#77796f] hover:text-[#171916]">{showPassword?<EyeOff size={19}/>:<Eye size={19}/>}</button></span></label>
            {needsAuthenticator && <label className="block">
              <span className="text-sm font-semibold text-[#42463e]">Authenticator code</span>
              <input autoFocus type="text" inputMode="numeric" autoComplete="one-time-code" required
                pattern="[0-9]{6}" maxLength={6} value={authenticatorCode}
                onChange={event=>setAuthenticatorCode(event.target.value.replace(/[^0-9]/g,""))}
                aria-describedby="authenticator-help"
                className="mt-2 w-full rounded-xl border border-[#dedbd3] bg-[#fdfcf9] px-4 py-3.5 text-base outline-none focus:border-[#d56a45] focus:ring-2 focus:ring-[#f7e2d8]"/>
              <span id="authenticator-help" className="mt-2 block text-sm text-[#505b4f]">Enter the six-digit code from your authenticator app.</span>
            </label>}
            {error && <p role="alert" className="rounded-xl bg-[#fbede7] px-4 py-3 text-sm text-[#a7442a]">{error}</p>}
            <button disabled={loading} className="marketing-button w-full disabled:cursor-wait disabled:opacity-65">{loading?"Signing in…":"Sign in"}</button>
          </form>
        <p className="mt-5 text-sm"><Link className="font-bold underline" href="/forgot-password">Forgot your password?</Link></p>
        <p className="mt-3 text-sm text-[#505b4f]">New restaurant? <Link className="font-bold underline" href="/join">Apply for early access</Link>.</p>
        <p className="mt-3 text-sm text-[#505b4f]">Staff can request access from their restaurant owner.</p>
      </section>
  </main></PublicShell>;
}

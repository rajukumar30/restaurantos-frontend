import Link from "next/link";
import {ArrowRight} from "lucide-react";
import {PublicShell} from "@/components/public-site";
import {PublicShowcase} from "@/components/public-showcase";
import "./marketing-home.css";

export default function HomePage() {
  return <PublicShell path="/">
    <main className="marketing-wrap showcase-home">
      <div className="showcase-intro">
        <h1>From table QR <em>to one bill.</em></h1>
        <div className="marketing-actions">
          <Link href="/join" className="marketing-button">Request early access <ArrowRight size={16}/></Link>
          <Link href="/pricing" className="marketing-text-link">View plans</Link>
        </div>
      </div>
      <PublicShowcase />
    </main>
  </PublicShell>;
}

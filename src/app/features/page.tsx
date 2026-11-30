import type {Metadata} from "next";
import {QrCode,ChefHat,UtensilsCrossed,ReceiptText,Users,ChartNoAxesCombined,Palette,ShieldCheck} from "lucide-react";
import {PublicShell,PublicIntro,PublicCTA} from "@/components/public-site";
export const metadata:Metadata={title:"Features | Orvilo",description:"Explore Orvilo restaurant ordering, kitchen, floor and billing tools."};
const features=[
 [QrCode,"QR menu & ordering","Let seated guests browse your menu and place orders from their phones. Configure the ordering protection rules for your restaurant."],
 [ChefHat,"Kitchen display","Follow incoming tickets and track preparation from acceptance through ready status."],
 [UtensilsCrossed,"Live floor & table service","Manage table visits, cleaning and staff handoffs in a connected workspace."],
 [ReceiptText,"Guest bills","Combine orders within a dining visit and record payments through your staff workflow."],
 [Users,"Team & access","Give managers, kitchen staff, waiters and cashiers access according to their roles."],
 [ChartNoAxesCombined,"Business insights","Review sales, orders and popular dishes using your operational data."],
 [Palette,"Branded guest website","Customize your menu, colors, logo and banner to reflect your restaurant."],
 [ShieldCheck,"Connected operations","Keep supported workflows synchronized with real-time updates and branch-scoped access."]
] as const;
export default function Features(){return <PublicShell><main><PublicIntro eyebrow="Product" title="One platform, from the first scan to the final bill." description="Explore the tools that help restaurants manage daily operations. Feature availability depends on your assigned subscription."/><div className="mx-auto grid max-w-6xl gap-4 px-5 sm:grid-cols-2 sm:px-8 lg:grid-cols-3">{features.map(([Icon,title,desc])=><article key={title} className="rounded-2xl border border-[#dfe5dc] bg-white p-6"><Icon size={26} className="text-[#527a5b]"/><h2 className="mt-4 text-lg font-bold">{title}</h2><p className="mt-2 text-sm leading-6 text-[#657168]">{desc}</p></article>)}</div><PublicCTA/></main></PublicShell>}

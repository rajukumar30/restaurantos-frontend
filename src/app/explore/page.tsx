import type {Metadata} from "next";
import {PublicShell,PublicIntro,PublicCTA} from "@/components/public-site";
import {PanelGallery} from "@/components/public-showcase";
import "../marketing-home.css";
export const metadata:Metadata={title:"Explore the Orvilo product | Orvilo",description:"See illustrative guest, kitchen, waiter, cashier, manager and owner workspaces."};
export default function ExplorePage(){
 return <PublicShell path="/explore"><main><PublicIntro eyebrow="Product tour" title="One restaurant. Six perspectives." description="Explore the guest menu, kitchen, floor, cashier and owner workspaces. These product views use illustrative restaurant data; features depend on your approved plan."/><section className="marketing-wrap explore"><PanelGallery/></section><PublicCTA/></main></PublicShell>;
}

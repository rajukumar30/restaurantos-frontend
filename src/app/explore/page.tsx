import {PublicShell} from "@/components/public-site";
import {PanelGallery} from "@/components/public-showcase";
import "../marketing-home.css";
export default function ExplorePage(){
  return <PublicShell path="/explore"><main className="marketing-wrap explore"><h1>Explore Orvilo</h1><PanelGallery/></main></PublicShell>;
}

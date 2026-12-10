import type { DeliverableSceneProps } from "@/types/sections";
import BrandScene from "./BrandScene";
import CampaignScene from "./CampaignScene";
import ChatScene from "./ChatScene";
import CommerceScene from "./CommerceScene";
import FeedScene from "./FeedScene";
import WebScene from "./WebScene";

/** The animated stage for one deliverable card. */
export default function DeliverableScene({ kind }: DeliverableSceneProps) {
  switch (kind) {
    case "brand":
      return <BrandScene />;
    case "web":
      return <WebScene />;
    case "commerce":
      return <CommerceScene />;
    case "campaign":
      return <CampaignScene />;
    case "ai":
      return <ChatScene />;
    default:
      return <FeedScene />;
  }
}

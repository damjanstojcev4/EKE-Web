import { twMerge } from "tailwind-merge";
import ContentBlock from "@/components/ContentBlock";
import { siteContent } from "@/content/site-content";
import { Button, Stripe } from "../ui";
export default function PartnerSection({ stripeClassName }: { stripeClassName?: string }) {
  return (
    <section className="partner" id="contact">
      <Stripe className={twMerge("h-[calc(22*var(--u))] w-[calc(1936*var(--u))] ml-[calc(2*var(--u))] [@media(max-width:700px)]:w-full [@media(max-width:700px)]:ml-0 [@media(max-width:700px)]:h-[15px]", stripeClassName)} accentClassName="w-[calc(473*var(--u))]" />
      <div className="partner-content">
        <div className="partner-heading">
          <ContentBlock block={siteContent.partnerLabel} />
          <ContentBlock block={siteContent.partnerHeading} as="h2" />
        </div>
        <ContentBlock block={siteContent.partnerIntro} />
        <div className="partner-button" style={{ position: "relative", zIndex: 1 }}>
          <Button light compact href="/contact" className="[@media(max-width:700px)]:w-fit">
            Contact us
          </Button>
        </div>
        <div className="partner-decoration" aria-hidden="true">
          <img src="/assets/group2.svg" alt="" />
          <img src="/assets/group3.svg" alt="" />
          <img src="/assets/group4.svg" alt="" />
          <img src="/assets/group5.svg" alt="" />
        </div>
      </div>
    </section>
  );
}

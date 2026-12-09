import { pageMetadata } from "@/lib/seo";
import { BreadcrumbStructuredData } from "@/components/SeoStructuredData";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import PartnerSection from "@/components/home/PartnerSection";
import SessionListings from "@/components/SessionListings";
import { opportunityPaths } from "@/data/opportunities.mock";

export const metadata = pageMetadata("opportunities");
const asset = (name: string) =>
  `/assets/opportunities-page/${encodeURIComponent(name)}`;

export default function OpportunitiesPage() {
  return (
    <div
      className={[
        "bg-surface-muted overflow-clip [&_.nav-cta]:text-brand-blue! [&_.footer]:h-[calc(629_*_var(--u))]!",
        "[@media(max-width:700px)]:[&_.footer]:h-auto!",
      ].join(" ")}
    >
      <Header />
      <BreadcrumbStructuredData page="opportunities" />
      <main id="main">
        <section
          className={[
            "relative isolate h-[calc(1225_*_var(--u))] p-[calc(278_*_var(--u))_calc(80_*_var(--u))_0]",
            "bg-[linear-gradient(_var(--dark-blue)_0_calc(865_*_var(--u)),_transparent_calc(865_*_var(--u))_)] text-white",
            "[@media(max-width:1100px)]:h-auto [@media(max-width:1100px)]:p-[140px_40px_0]",
            "[@media(max-width:1100px)]:bg-[linear-gradient(var(--dark-blue)_0_85%,_transparent_85%)]",
            "[@media(max-width:700px)]:p-[145px_24px_0]",
          ].join(" ")}
          aria-labelledby="opportunities-title"
        >
          <div
            className={[
              "absolute inset-[0_0_auto] h-[calc(865_*_var(--u))] overflow-hidden pointer-events-none -z-1",
              "[@media(max-width:700px)]:h-[85%]",
            ].join(" ")}
            aria-hidden="true"
          >
            <img
              className={[
                "absolute top-0 left-[calc(255_*_var(--u))] w-[calc(1196_*_var(--u))] h-[calc(805_*_var(--u))] max-w-none",
                "[@media(max-width:700px)]:left-[-200px] [@media(max-width:700px)]:w-195 [@media(max-width:700px)]:h-auto",
              ].join(" ")}
              src={asset("hero-svg.svg")}
              alt=""
              width={1196}
              height={805}
            />
          </div>
          <p
            className={[
              "text-[length:calc(calc(24_*_var(--u))_-_var(--mobile-paragraph-reduction,_0px))] leading-[calc(30_*_var(--u))] font-bold",
              "uppercase",
              "[@media(max-width:1100px)]:text-[length:calc(18px_-_var(--mobile-paragraph-reduction,_0px))]",
              "[@media(max-width:1100px)]:leading-[26px]",
            ].join(" ")}
          >
            Grow as you go
          </p>
          <h1
            className={[
              "relative mt-[calc(18_*_var(--u))]! text-[length:calc(110_*_var(--u)_-_2px)] leading-[calc(120_*_var(--u))] font-bold",
              "text-brand-blue",
              "[@media(max-width:1100px)]:mt-5! [@media(max-width:1100px)]:text-[length:62px] [@media(max-width:1100px)]:leading-[1.05]",
              "[@media(max-width:700px)]:text-[length:44px] [@media(max-width:700px)]:wrap-anywhere",
            ].join(" ")}
            id="opportunities-title"
          >
            Opportunities Worth{" "}
            <br className="[@media(max-width:700px)]:hidden" />
            Saying Yes to
          </h1>
          <p
            className={[
              "hero-copy absolute top-[calc(475_*_var(--u))] left-[calc(853_*_var(--u))] w-[calc(906_*_var(--u))]",
              "text-[length:calc(calc(24_*_var(--u))_-_var(--mobile-paragraph-reduction,_0px))] leading-[calc(32_*_var(--u))]",
              "[@media(max-width:1100px)]:static [@media(max-width:1100px)]:w-auto [@media(max-width:1100px)]:mt-7.5!",
              "[@media(max-width:1100px)]:text-[length:calc(18px_-_var(--mobile-paragraph-reduction,_0px))]",
              "[@media(max-width:1100px)]:leading-[1.5]",
            ].join(" ")}
          >
            Every meaningful experience starts with a decision to show up. At
            EKE, we make sure that the door to learning and solidarity is always
            open. Our initiatives let you step out of your comfort zone and
            build real-world skills, with openings active at home, abroad,
            individually, or as part of a group.
          </p>
          <img
            className={[
              "absolute top-[calc(747_*_var(--u))] left-[calc(80_*_var(--u))] w-[calc(1760_*_var(--u))] h-[calc(478_*_var(--u))]",
              "object-cover rounded-[calc(24_*_var(--u))_calc(24_*_var(--u))_0_0]",
              "[@media(max-width:1100px)]:static [@media(max-width:1100px)]:w-full [@media(max-width:1100px)]:h-70",
              "[@media(max-width:1100px)]:mt-10 [@media(max-width:1100px)]:rounded-[20px_20px_0_0]",
              "[@media(max-width:700px)]:h-55",
            ].join(" ")}
            src={asset("img.webp")}
            alt="A group of young people standing together with arms around each other"
          />
        </section>
        <div
          className={[
            "p-[calc(102_*_var(--u))_calc(85_*_var(--u))_0] h-[calc(384_*_var(--u))] text-[length:calc(40_*_var(--u))]",
            "leading-[calc(50_*_var(--u))]",
            "[@media(max-width:1100px)]:h-auto [@media(max-width:1100px)]:p-[60px_40px] [@media(max-width:1100px)]:text-[length:28px]",
            "[@media(max-width:1100px)]:leading-[1.4]",
            "[@media(max-width:700px)]:p-[50px_24px] [@media(max-width:700px)]:text-[length:24px]",
          ].join(" ")}
        >
          <p className="indent-[calc(140_*_var(--u))] [@media(max-width:1100px)]:indent-0">
            Explore upcoming opportunities to travel, volunteer, learn, lead,
            and contribute through{" "}
            <strong>
              European Solidarity Corps, Erasmus+, specialized training, and
              local initiatives.
            </strong>{" "}
            Find a call that feels right for you, discover what it offers, and
            take the next step.
          </p>
        </div>
        <section className="bg-brand-navy" aria-labelledby="calls-title">
          <h2
            className={[
              "h-[calc(105_*_var(--u))] bg-brand-blue flex items-center gap-[calc(16_*_var(--u))] pl-[calc(80_*_var(--u))] text-white",
              "text-[length:calc(64_*_var(--u)_-_2px)] leading-none font-bold",
              "[@media(max-width:1100px)]:h-auto [@media(max-width:1100px)]:p-[15px_40px] [@media(max-width:1100px)]:text-[length:38px]",
              "[@media(max-width:1100px)]:gap-[15px]",
              "[@media(max-width:700px)]:p-[18px_24px] [@media(max-width:700px)]:text-[length:30px]",
            ].join(" ")}
            id="calls-title"
          >
            <img
              className="w-[calc(64_*_var(--u))] h-[calc(51_*_var(--u))] [@media(max-width:1100px)]:w-10.5 [@media(max-width:1100px)]:h-auto"
              src={asset("Group.svg")}
              alt=""
            />
            OPEN CALLS
          </h2>
          <div
            className={[
              "min-h-60 p-[calc(69_*_var(--u))_calc(80_*_var(--u))_calc(130_*_var(--u))]",
              "[@media(max-width:1100px)]:h-auto [@media(max-width:1100px)]:p-[40px_40px_60px]",
              "[@media(max-width:700px)]:p-[30px_24px_50px]",
            ].join(" ")}
          >
            <p
              className={[
                "text-brand-blue text-[length:calc(calc(24_*_var(--u))_-_var(--mobile-paragraph-reduction,_0px))]",
                "leading-[calc(32_*_var(--u))] mb-[calc(20_*_var(--u))]!",
                "[@media(max-width:1100px)]:text-[length:calc(18px_-_var(--mobile-paragraph-reduction,_0px))]",
                "[@media(max-width:1100px)]:leading-[26px] [@media(max-width:1100px)]:mb-5!",
              ].join(" ")}
            >
              Closing soonest first
            </p>
            <SessionListings module="opportunities" />
          </div>
        </section>
        <section
          className={[
            "h-[calc(1614_*_var(--u))] relative",
            "bg-[linear-gradient(_#fafafa_0_calc(880_*_var(--u)),_var(--light-blue)_calc(880_*_var(--u))_)]",
            "[@media(max-width:1100px)]:h-auto [@media(max-width:1100px)]:pb-20",
            "[@media(max-width:1100px)]:bg-[linear-gradient(#fafafa_0_480px,_var(--light-blue)_480px)]",
          ].join(" ")}
          aria-labelledby="paths-title"
        >
          <div
            className={[
              "h-[calc(637_*_var(--u))] relative p-[calc(120_*_var(--u))_calc(80_*_var(--u))_0] isolate overflow-hidden",
              "[@media(max-width:1100px)]:h-auto [@media(max-width:1100px)]:p-[60px_40px]",
              "[@media(max-width:700px)]:p-[50px_24px]",
            ].join(" ")}
          >
            <img
              className={[
                "absolute -z-1 w-[calc(1139_*_var(--u))] h-[calc(967_*_var(--u))] left-[calc(150_*_var(--u))] top-[calc(-382_*_var(--u))]",
                "[@media(max-width:700px)]:w-162.5 [@media(max-width:700px)]:h-auto [@media(max-width:700px)]:top-[-50px]",
                "[@media(max-width:700px)]:left-[-100px]",
              ].join(" ")}
              src={asset("Group (1).svg")}
              alt=""
            />
            <p
              className={[
                "text-[length:calc(calc(28_*_var(--u))_-_var(--mobile-paragraph-reduction,_0px))] leading-[calc(36_*_var(--u))] font-bold",
                "uppercase",
                "[@media(max-width:1100px)]:text-[length:calc(18px_-_var(--mobile-paragraph-reduction,_0px))]",
                "[@media(max-width:1100px)]:leading-[26px]",
              ].join(" ")}
            >
              Individual opportunities
            </p>
            <h2
              className={[
                "text-[length:calc(100_*_var(--u)_-_2px)] leading-[calc(100_*_var(--u))] font-bold text-brand-blue mt-[calc(34_*_var(--u))]!",
                "[@media(max-width:1100px)]:text-[length:56px] [@media(max-width:1100px)]:leading-[1.05] [@media(max-width:1100px)]:mt-6!",
                "[@media(max-width:700px)]:text-[length:41px]",
              ].join(" ")}
              id="paths-title"
            >
              Different Paths{" "}
              <br className="[@media(max-width:700px)]:hidden" />
              To Engage &amp; Learn
            </h2>
            <p
              className={[
                "absolute left-[calc(1019_*_var(--u))] top-[calc(185_*_var(--u))] w-[calc(820_*_var(--u))]",
                "text-[length:calc(calc(24_*_var(--u))_-_var(--mobile-paragraph-reduction,_0px))] leading-[calc(32_*_var(--u))]",
                "[@media(max-width:1100px)]:static [@media(max-width:1100px)]:w-auto [@media(max-width:1100px)]:mt-7.5!",
                "[@media(max-width:1100px)]:text-[length:calc(18px_-_var(--mobile-paragraph-reduction,_0px))]",
                "[@media(max-width:1100px)]:leading-[1.5]",
              ].join(" ")}
            >
              Getting involved with EKE is about finding a space where your
              background, voice, and ideas can connect with others. We cultivate
              open environments where different generations cross paths to learn
              by doing. It is a simple invitation to share your unique
              perspective and grow alongside a supportive network where no one
              gets left behind.
            </p>
          </div>
          <div
            className={[
              "grid grid-cols-4 gap-[calc(66_/_3_*_var(--u))] m-[0_calc(80_*_var(--u))]",
              "[@media(max-width:1100px)]:m-[0_40px] [@media(max-width:1100px)]:grid-cols-2 [@media(max-width:1100px)]:gap-[70px_24px]",
              "[@media(max-width:700px)]:m-0 [@media(max-width:700px)]:p-[0_24px_40px] [@media(max-width:700px)]:grid-cols-none",
              "[@media(max-width:700px)]:grid-flow-col [@media(max-width:700px)]:auto-cols-[min(82vw,_360px)]",
              "[@media(max-width:700px)]:gap-5 [@media(max-width:700px)]:overflow-x-auto [@media(max-width:700px)]:snap-x",
              "[@media(max-width:700px)]:snap-mandatory [@media(max-width:700px)]:scroll-px-[24px]",
            ].join(" ")}
          >
            {opportunityPaths.map((path) => (
              <article
                className="relative min-w-0 [@media(max-width:700px)]:snap-start group"
                key={path.id}
              >
                <div
                  className={[
                    "w-full h-[calc(326_*_var(--u))] overflow-hidden rounded-[calc(24_*_var(--u))_calc(24_*_var(--u))_0_0]",
                    "[@media(max-width:1100px)]:h-65 [@media(max-width:1100px)]:rounded-[20px_20px_0_0]",
                    "[@media(max-width:700px)]:h-[265px]",
                  ].join(" ")}
                >
                  <img
                    className={[
                      "block w-full h-full object-fill group-first:h-[112.05%] group-first:object-cover group-first:object-top",
                      "group-last:object-cover",
                    ].join(" ")}
                    src={asset(path.image)}
                    alt={path.alt}
                  />
                </div>
                <div
                  className={[
                    "relative h-[calc(444_*_var(--u))] bg-[#438edc] p-[calc(76_*_var(--u))_calc(24_*_var(--u))_0] text-white",
                    "text-[length:calc(18_*_var(--u))] leading-[calc(28_*_var(--u))] before:content-[''] before:absolute before:inset-[0_0_auto]",
                    "before:h-[calc(64_*_var(--u))] before:bg-[linear-gradient(#788c9e80,_transparent)]",
                    "[@media(max-width:1100px)]:h-92.5 [@media(max-width:1100px)]:p-[40px_24px] [@media(max-width:1100px)]:text-[length:18px]",
                    "[@media(max-width:1100px)]:leading-[28px]",
                    "[@media(max-width:700px)]:h-auto [@media(max-width:700px)]:min-h-85 [@media(max-width:700px)]:p-[40px_24px_70px]",
                  ].join(" ")}
                >
                  <img
                    className={[
                      "absolute top-0 left-0 w-full h-[calc(70_*_var(--u))] object-cover object-[bottom] [filter:blur(calc(18_*_var(--u)))]",
                      "opacity-[0.55] mask-[linear-gradient(black,_transparent)] pointer-events-none",
                    ].join(" ")}
                    src={asset(path.image)}
                    alt=""
                    aria-hidden="true"
                  />
                  <p>{path.text}</p>
                </div>
                <h3
                  className={[
                    "absolute bottom-[calc(-30_*_var(--u))] left-0 w-full flex items-center justify-center gap-[calc(16_*_var(--u))] text-white",
                    "text-[length:calc(46_*_var(--u)_-_2px)] leading-none font-bold whitespace-nowrap",
                    "[@media(max-width:1100px)]:text-[length:30px] [@media(max-width:1100px)]:bottom-[-25px] [@media(max-width:1100px)]:gap-3",
                    "[@media(max-width:700px)]:text-[length:32px]",
                  ].join(" ")}
                >
                  {path.id === "volunteering" ? (
                    <>
                      <img
                        className="w-auto h-[calc(81_*_var(--u))] [@media(max-width:1100px)]:h-16"
                        src={asset("svg1.svg")}
                        alt=""
                      />
                      {path.title}
                    </>
                  ) : path.id === "internships" ? (
                    <>
                      <svg
                        className={[
                          "w-[calc(65_*_var(--u))] h-[calc(83_*_var(--u))] overflow-hidden shrink-0",
                          "[@media(max-width:1100px)]:w-12.5 [@media(max-width:1100px)]:h-16",
                        ].join(" ")}
                        viewBox="0 0 65 83"
                        aria-hidden="true"
                      >
                        <image
                          href={asset("Group 646.svg")}
                          width="318"
                          height="83"
                        />
                      </svg>
                      {path.title}
                    </>
                  ) : (
                    <>
                      <img
                        className="w-auto h-[calc(81_*_var(--u))] [@media(max-width:1100px)]:h-16"
                        src={asset(
                          path.id === "jobs" ? "Group (2).svg" : "Group 84.svg",
                        )}
                        alt=""
                      />
                      {path.title}
                    </>
                  )}
                </h3>
              </article>
            ))}
          </div>
        </section>
        <div
          className={[
            "p-[calc(102_*_var(--u))_calc(85_*_var(--u))_0] h-[calc(528_*_var(--u))] text-[length:calc(40_*_var(--u))]",
            "leading-[calc(50_*_var(--u))] pt-[calc(151_*_var(--u))]",
            "[@media(max-width:1100px)]:h-auto [@media(max-width:1100px)]:p-[60px_40px] [@media(max-width:1100px)]:text-[length:28px]",
            "[@media(max-width:1100px)]:leading-[1.4]",
            "[@media(max-width:700px)]:p-[50px_24px] [@media(max-width:700px)]:text-[length:24px]",
          ].join(" ")}
        >
          <p className="indent-[calc(140_*_var(--u))] [@media(max-width:1100px)]:indent-0">
            Real-world experience is something we build together, not a
            prerequisite to join. We anchor our network around real people ready
            to <strong>show up, listen, and push things forward.</strong> If
            there isn’t a live call that mirrors your direction today, drop us a
            message anyway. Tell us what sparks your focus, and let&apos;s map
            out how to <strong>move forward together.</strong>
          </p>
        </div>
        <PartnerSection />
      </main>
      <Footer />
    </div>
  );
}

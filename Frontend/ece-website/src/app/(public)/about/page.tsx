import { twMerge } from "tailwind-merge";
import { pageMetadata } from "@/lib/seo";
import { BreadcrumbStructuredData } from "@/components/SeoStructuredData";
import Header from "@/components/layout/Header";
import PartnerSection from "@/components/home/PartnerSection";
import { Arrow, Stripe, buttonSizes } from "@/components/ui";
import {
  pillars,
  values,
  members,
  documents,
} from "@/components/about/content";

export const metadata = pageMetadata("about");
const asset = (name: string) => `/assets/about/images/${name}`;

export default function About() {
  return (
    <div className="bg-surface-muted overflow-x-clip [@media(max-width:700px)]:overflow-y-clip">
      <Header />
      <BreadcrumbStructuredData page="about" />
      <main id="main">
        <section
          className="relative h-[calc(1255*var(--u))] [padding:calc(280*var(--u))_calc(81*var(--u))_0]
          bg-[linear-gradient(#212c5d_0_calc(865*var(--u)),transparent_calc(865*var(--u)))]
          [@media(width<=700px)]:h-auto [@media(width<=700px)]:py-14 [@media(width<=700px)]:px-6
          [@media(width<=700px)]:pt-[145px] [@media(width<=700px)]:bg-none [@media(width<=700px)]:bg-brand-navy
          [@media(width<=700px)]:text-white"
          aria-labelledby="about-heading"
        >
          <div
            className="absolute [inset:0_0_auto] h-[calc(865*var(--u))] overflow-hidden pointer-events-none
            [@media(width<=700px)]:h-175"
            aria-hidden="true"
          >
            <img
              className="absolute left-[calc(244*var(--u))] top-0 max-w-none transform-[scale(var(--s))] origin-top-left
              [@media(width<=700px)]:left-0 [@media(width<=700px)]:top-25
              [@media(width<=700px)]:transform-[scale(0.48)]"
              src="/assets/about/assets/Group.svg"
              alt=""
            />
          </div>
          <p
            className="text-[length:calc(22*var(--u)_-_var(--mobile-paragraph-reduction,0px)_-_6px)] leading-[calc(32*var(--u))]
            font-bold uppercase text-white relative
            [@media(width<=700px)]:text-[length:calc(18px_-_var(--mobile-paragraph-reduction,0px)_-_6px)]
            [@media(width<=700px)]:leading-[1.4]"
          >
            About Us
          </p>
          <h1
            className="relative text-brand-blue text-[calc(110*var(--u)_-_2px)] leading-[calc(120*var(--u))] font-bold
            mt-[calc(15*var(--u))] ml-[calc(-5*var(--u))] [@media(width<=700px)]:text-[44px]
            [@media(width<=700px)]:leading-[1.08] [@media(width<=700px)]:mt-6"
            id="about-heading"
          >
            Inspiring Locally, Impacting
            <br className="[@media(width<=700px)]:hidden" /> Globally
          </h1>
          <p
            className="font-brand-flex font-extralight absolute left-[calc(572*var(--u))] top-[calc(481*var(--u))]
            w-[calc(910*var(--u))] text-white text-[calc(24*var(--u)_-_var(--mobile-paragraph-reduction,0px))]
            leading-[calc(32*var(--u))] [@media(width<=700px)]:static [@media(width<=700px)]:w-auto
            [@media(width<=700px)]:text-[calc(20px_-_var(--mobile-paragraph-reduction,0px))]
            [@media(width<=700px)]:leading-[1.5] [@media(width<=700px)]:mt-7"
          >
            <strong>Association for non-formal education EUROPEAN CULTURAL EPICENTER Bitola (EKE Bitola) is a vision-led non-profit organisation from N. Macedonia.</strong> Established in 2012 by Youth in Action alumni, EKE Bitola has grown from a passionate grassroots initiative into an trusted association uniting generations across education, community development, and international cooperation.
          </p>
          <div
            className="absolute top-[calc(759*var(--u))] left-[calc(81*var(--u))] grid grid-cols-[553fr_578fr_578fr]
            gap-[calc(23*var(--u))] w-[calc(1755*var(--u))] [@media(width<=700px)]:static
            [@media(width<=700px)]:w-auto [@media(width<=700px)]:grid [@media(width<=700px)]:grid-cols-[1fr]
            [@media(width<=700px)]:gap-[35px] [@media(width<=700px)]:mt-10"
          >
            {pillars.map((p, index) => (
              <article className="relative" key={p.title}>
                <img
                  className="w-full h-[calc(378*var(--u))] [@media(width<=700px)]:w-full [@media(width<=700px)]:h-auto"
                  src={asset(p.image)}
                  alt={p.title}
                  width={index === 0 ? 553 : 578}
                  height={378}
                />
                <div
                  className="absolute left-[calc(21*var(--u))] right-[calc(21*var(--u))] top-[calc(259*var(--u))]
                  min-h-[calc(155*var(--u))] [padding:calc(22*var(--u))_calc(27*var(--u))]
                  rounded-t-[calc(24*var(--u))] bg-[linear-gradient(#fafafa55,#fafafa)]
                  backdrop-blur-[calc(24*var(--u))] [@media(width<=700px)]:relative [@media(width<=700px)]:inset-auto
                  [@media(width<=700px)]:[margin:-70px_12px_0] [@media(width<=700px)]:min-h-0
                  [@media(width<=700px)]:p-5 [@media(width<=700px)]:text-brand-navy"
                >
                  <h2
                    className="text-brand-navy text-[calc(24*var(--u)_-_2px)] leading-[calc(32*var(--u))] font-bold
                    [@media(width<=700px)]:text-[20px] [@media(width<=700px)]:leading-[1.3]"
                  >
                    {p.title}
                  </h2>
                  <p
                    className="text-[calc(20*var(--u)_-_var(--mobile-paragraph-reduction,0px))] leading-[calc(24*var(--u))]
                    mt-[calc(4*var(--u))]
                    [@media(width<=700px)]:text-[calc(18px_-_var(--mobile-paragraph-reduction,0px))]
                    [@media(width<=700px)]:leading-[1.4]"
                  >
                    {p.text}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>
        <section
          className="relative h-[calc(680*var(--u))] [padding:calc(12*var(--u))_calc(81*var(--u))_0]
          [@media(width<=700px)]:h-auto [@media(width<=700px)]:py-14 [@media(width<=700px)]:px-6"
          aria-labelledby="mission-heading"
        >
          <p
            className="text-[length:calc(28*var(--u)_-_var(--mobile-paragraph-reduction,0px)_-_6px)] leading-[calc(40*var(--u))]
            font-bold uppercase [@media(width<=700px)]:text-[length:calc(18px_-_var(--mobile-paragraph-reduction,0px)_-_6px)]
            [@media(width<=700px)]:leading-[1.4]"
          >
            Mission &amp; Vision
          </p>
          <h2
            className="text-[calc(100*var(--u)_-_2px)] leading-[calc(120*var(--u))] text-brand-blue mt-[calc(18*var(--u))]
            font-bold [@media(width<=700px)]:text-[44px] [@media(width<=700px)]:leading-[1.1]
            [@media(width<=700px)]:mt-6"
            id="mission-heading"
          >
            What Guides Our Work
          </h2>
          <ul
            className="p-0 [margin:calc(83*var(--u))_0_0_calc(312*var(--u))] w-[calc(1300*var(--u))] list-none
            text-[calc(24*var(--u))] leading-[calc(32*var(--u))] [@media(width<=700px)]:[margin:35px_0_0_25px]
            [@media(width<=700px)]:w-auto [@media(width<=700px)]:text-[20px] [@media(width<=700px)]:leading-[1.5]"
          >
            <li
              className="[@media(width>700px)]:nth-2:w-[calc(1250*var(--u))] relative mb-[calc(56*var(--u))]
              before:content-[''] before:w-[calc(20*var(--u))] before:h-[calc(20*var(--u))] before:absolute
              before:top-[calc(4*var(--u))] before:left-[calc(-35*var(--u))] before:bg-brand-blue
              before:rounded-[calc(2*var(--u))] [@media(width<=700px)]:w-auto [@media(width<=700px)]:mb-7.5
              [@media(width<=700px)]:before:w-3 [@media(width<=700px)]:before:h-3
              [@media(width<=700px)]:before:left-[-25px] [@media(width<=700px)]:before:top-[9px]"
            >
              We believe in a future where every individual is personally,
              professionally, and socially fulfilled. We visualize a resilient
              community of active, informed citizens who can navigate
              contemporary professional demands and societal transitions with
              confidence, purpose, and solidarity.
            </li>
            <li
              className="[@media(width>700px)]:nth-2:w-[calc(1250*var(--u))] relative mb-[calc(56*var(--u))]
              before:content-[''] before:w-[calc(20*var(--u))] before:h-[calc(20*var(--u))] before:absolute
              before:top-[calc(4*var(--u))] before:left-[calc(-35*var(--u))] before:bg-brand-blue
              before:rounded-[calc(2*var(--u))] [@media(width<=700px)]:w-auto [@media(width<=700px)]:mb-7.5
              [@media(width<=700px)]:before:w-3 [@media(width<=700px)]:before:h-3
              [@media(width<=700px)]:before:left-[-25px] [@media(width<=700px)]:before:top-[9px]"
            >
              Our work is grounded in a simple mandate: to democratize education
              and foster lifelong learning. By designing inclusive,
              learner-centered non-formal programs, we dismantle socio-economic,
              geographic, and digital barriers. From marginalized urban
              neighborhoods and isolated rural communities to correctional
              settings, we provide vulnerable groups with the vital competencies
              needed for personal and professional development.
            </li>
          </ul>
        </section>
        <section
          className="relative h-[calc(1652*var(--u))] bg-brand-navy text-white
          [padding:calc(118*var(--u))_calc(81*var(--u))_0] [@media(width<=700px)]:h-auto
          [@media(width<=700px)]:py-14 [@media(width<=700px)]:px-6"
          aria-labelledby="values-heading"
        >
          <h2
            className="text-[calc(60*var(--u)_-_2px)] leading-[calc(72*var(--u))] font-bold ml-[calc(304*var(--u))]
            mb-[calc(74*var(--u))] [@media(width<=700px)]:[margin:0_0_35px] [@media(width<=700px)]:text-[40px]
            [@media(width<=700px)]:leading-[1.2]"
            id="values-heading"
          >
            Values
          </h2>
          {values.map((v, i) => (
            <article
              className="group flex relative min-h-[calc(282*var(--u))] not-first-of-type:min-h-[calc(365*var(--u))]
              not-first-of-type:[border-top:calc(1*var(--u))_solid_#00e2bc]
              not-first-of-type:rounded-tl-[calc(24*var(--u))] not-first-of-type:pt-[calc(89*var(--u))]
              [@media(width>700px)]:nth-of-type-3:min-h-[calc(364*var(--u))] [@media(width<=700px)]:block
              [@media(width<=700px)]:min-h-0 [@media(width<=700px)]:py-8
              [@media(width<=700px)]:nth-of-type-3:min-h-0 [@media(width<=700px)]:nth-of-type-3:py-8
              [@media(width<=700px)]:not-first-of-type:pt-8"
              key={v.title}
            >
              <div
                className="absolute left-0 top-[calc(27*var(--u))] w-[157px] h-[145px] transform-[scale(var(--s))]
                origin-top-left pointer-events-none [@media(width>700px)]:group-nth-of-type-2:left-[calc(6*var(--u))]
                [@media(width>700px)]:group-nth-of-type-2:top-[calc(121*var(--u))]
                [@media(width>700px)]:group-nth-of-type-3:left-[calc(-1*var(--u))]
                [@media(width>700px)]:group-nth-of-type-3:top-[calc(108*var(--u))]
                [@media(width>700px)]:group-nth-of-type-4:left-[calc(-1*var(--u))]
                [@media(width>700px)]:group-nth-of-type-4:top-[calc(98*var(--u))] [@media(width<=700px)]:relative
                [@media(width<=700px)]:left-auto [@media(width<=700px)]:top-auto
                [@media(width<=700px)]:transform-[scale(0.75)] [@media(width<=700px)]:mb-[-16px]"
                aria-hidden="true"
              >
                {(i === 1 || i === 3) && (
                  <img
                    className="absolute max-w-none left-14 top-6 group-nth-of-type-2:left-12.5 group-nth-of-type-4:left-[57px]
                      group-nth-of-type-4:top-[45px]"
                    src={`/assets/about/assets/${i === 1 ? "Ellipse 5.svg" : "Group 41.svg"}`}
                    alt=""
                  />
                )}
                <img
                  className="absolute max-w-none left-0 top-0"
                  src={`/assets/about/assets/${["Group 71.svg", "Group 37.svg", "Group 42.svg", "Vector.svg"][i]}`}
                  alt=""
                />
              </div>
              <div
                className="ml-[calc(304*var(--u))] w-[calc(880*var(--u))] [@media(width<=700px)]:m-0
                [@media(width<=700px)]:w-auto [@media(width<=700px)]:pr-[35px]"
              >
                <h3
                  className="text-[calc(28*var(--u)_-_2px)] leading-[calc(36*var(--u))] font-bold
                  [@media(width<=700px)]:text-[23px] [@media(width<=700px)]:leading-[1.25]"
                >
                  {v.title}
                </h3>
                <p
                  className="text-[calc(18*var(--u)_-_var(--mobile-paragraph-reduction,0px))] leading-[calc(32*var(--u))]
                  mt-[calc(32*var(--u))]
                  [@media(width<=700px)]:text-[calc(18px_-_var(--mobile-paragraph-reduction,0px))]
                  [@media(width<=700px)]:leading-[1.6] [@media(width<=700px)]:mt-5"
                >
                  {v.text}
                </p>
              </div>
              <span
                className="ml-auto text-[calc(80*var(--u))] leading-[calc(100*var(--u))] text-brand-blue self-start
                mt-[calc(42*var(--u))] [transform:translateX(calc(12*var(--u)))]
                [@media(width<=700px)]:transform-none [@media(width<=700px)]:absolute [@media(width<=700px)]:right-0
                [@media(width<=700px)]:top-8 [@media(width<=700px)]:m-0 [@media(width<=700px)]:text-[25px]
                [@media(width<=700px)]:leading-[1.2]"
              >
                0{i + 1}
              </span>
            </article>
          ))}
        </section>
        <section
          className="relative [padding:calc(121*var(--u))_calc(150*var(--u))_calc(150*var(--u))]
            [@media(width<=700px)]:h-auto [@media(width<=700px)]:py-14 [@media(width<=700px)]:px-6"
          id="team"
          aria-labelledby="team-heading"
        >
          <p
            className="text-[length:calc(22*var(--u)_-_var(--mobile-paragraph-reduction,0px)_-_6px)] leading-[calc(32*var(--u))]
            font-bold uppercase [@media(width<=700px)]:text-[length:calc(18px_-_var(--mobile-paragraph-reduction,0px)_-_6px)]
            [@media(width<=700px)]:leading-[1.4]"
          >
            Inside EKE
          </p>
          <h2
            className="uppercase text-[calc(100*var(--u)_-_2px)] leading-[calc(100*var(--u))] font-bold
            mt-[calc(23*var(--u))] [@media(width<=700px)]:text-[37px] [@media(width<=700px)]:leading-[1.3]
            [@media(width<=700px)]:mt-6"
            id="team-heading"
          >
            <span
              className="bg-[linear-gradient(90deg,#00e2bc_0_40%,#4da6ff_40%_87%,#00e2bc_87%)] bg-no-repeat
              bg-size-[100%_0.72em] bg-position-[left_0_top_0.13em] leading-none inline-block"
            >
              Meet the Team
            </span>
          </h2>
          <p
            className="w-[calc(1690*var(--u))] text-[calc(40*var(--u)_-_var(--mobile-paragraph-reduction,0px))]
            leading-[calc(50*var(--u))] indent-[calc(298*var(--u))] mt-[calc(55*var(--u))]
            [@media(width<=700px)]:w-auto
            [@media(width<=700px)]:text-[calc(24px_-_var(--mobile-paragraph-reduction,0px))]
            [@media(width<=700px)]:leading-[1.5] [@media(width<=700px)]:indent-0 [@media(width<=700px)]:mt-7.5"
          >
            Our work is driven by a passionate network of{" "}
            <strong>educators, coordinators, and visionaries</strong> united for
            lasting community impact. Meet the dedicated people and minds
            bringing our mission to life every single day.
          </p>
          <div
            className="grid grid-cols-[calc(720*var(--u))_calc(720*var(--u))] gap-x-[calc(136*var(--u))]
            gap-y-[calc(115*var(--u))] mt-[calc(167*var(--u))] ml-[calc(6*var(--u))] [@media(width<=700px)]:grid
            [@media(width<=700px)]:grid-cols-[1fr] [@media(width<=700px)]:gap-12.5
            [@media(width<=700px)]:[margin:45px_0_0]"
          >
            {members.map((m) => (
              <article
                className="group grid grid-cols-[calc(241*var(--u))_calc(435*var(--u))] gap-[calc(22*var(--u))]
                min-h-[calc(390*var(--u))] [@media(width>700px)]:last:odd:col-span-full
                [@media(width>700px)]:last:odd:grid-cols-[calc(241*var(--u))_calc(630*var(--u))]
                [@media(width>700px)]:last:odd:ml-[calc(372*var(--u))]
                [@media(width>700px)]:last:odd:mt-[calc(-18*var(--u))]
                [@media(width>700px)]:last:odd:min-h-[calc(339*var(--u))] [@media(width<=700px)]:block
                [@media(width<=700px)]:min-h-0"
                key={m.name}
              >
                <div
                  className="relative w-[calc(241*var(--u))] h-[calc(339*var(--u))] group-[:nth-child(n+5)]:after:content-['']
                  group-[:nth-child(n+5)]:after:absolute group-[:nth-child(n+5)]:after:[inset:3.54%_4.98%_0]
                  group-[:nth-child(n+5)]:after:[border:1px_solid_var(--light-blue)]
                  group-[:nth-child(n+5)]:after:rounded-t-[calc(20*var(--u))]
                  group-[:nth-child(n+5)]:after:pointer-events-none [@media(width<=700px)]:w-50
                  [@media(width<=700px)]:h-[calc(200px*339_/_241)]"
                >
                  <img
                    className="w-[calc(241*var(--u))] h-auto [@media(width<=700px)]:w-50 [@media(width<=700px)]:h-auto"
                    src={asset(m.image)}
                    alt={m.name}
                    width={241}
                    height={339}
                  />
                </div>
                <div>
                  <h3
                    className="text-[calc(24*var(--u)_-_2px)] leading-[calc(32*var(--u))] uppercase font-bold
                    mt-[calc(49*var(--u))] pb-[calc(19*var(--u))] [border-bottom:calc(1*var(--u))_solid_#212c5d40]
                    [@media(width<=700px)]:mt-6 [@media(width<=700px)]:pb-3 [@media(width<=700px)]:text-[22px]
                    [@media(width<=700px)]:leading-[1.4]"
                  >
                    {m.name}
                  </h3>
                  <p
                    className="text-[calc(22*var(--u)_-_var(--mobile-paragraph-reduction,0px))] leading-[calc(28*var(--u))]
                    font-medium mt-[calc(11*var(--u))] whitespace-normal [@media(width<=700px)]:whitespace-normal
                    [@media(width<=700px)]:text-[calc(20px_-_var(--mobile-paragraph-reduction,0px))]
                    [@media(width<=700px)]:leading-[1.4] [@media(width<=700px)]:mt-3"
                  >
                    {m.role}
                  </p>
                  <p
                    className="w-[calc(450*var(--u))] text-[calc(18*var(--u)_-_var(--mobile-paragraph-reduction,0px))]
                    leading-[calc(24*var(--u))] mt-[calc(99*var(--u))]
                    [@media(width>700px)]:group-[:nth-child(n+2)]:w-[calc(435*var(--u))]
                    [@media(width>700px)]:group-nth-2:mt-[calc(77*var(--u))]
                    [@media(width>700px)]:group-[:nth-child(n+3)]:mt-[calc(74*var(--u))]
                    [@media(width>700px)]:group-[:nth-child(n+5)]:mt-[calc(48*var(--u))]
                    [@media(width>700px)]:group-[:last-child:nth-child(odd)]:w-[calc(630*var(--u))]
                    [@media(width>700px)]:group-[:last-child:nth-child(odd)]:mt-[calc(56*var(--u))]
                    [@media(width<=700px)]:w-auto
                    [@media(width<=700px)]:text-[calc(18px_-_var(--mobile-paragraph-reduction,0px))]
                    [@media(width<=700px)]:leading-[1.6] [@media(width<=700px)]:mt-6"
                  >
                    {m.bio}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>
        <section
          className="relative h-[calc(1587*var(--u))] [@media(width<=700px)]:h-auto [@media(width<=700px)]:pb-12.5"
          aria-labelledby="network-heading"
        >
          <Stripe className="ml-[calc(55*var(--u))] w-[calc(1761*var(--u))] [@media(max-width:700px)]:mx-6 [@media(max-width:700px)]:w-[calc(100%-48px)] [@media(max-width:700px)]:h-[15px]" />
          <div className="relative">
            <img
              className="w-full h-[calc(682*var(--u))] [@media(width<=700px)]:h-75 [@media(width<=700px)]:object-cover"
              src={asset("unsplash_M5k978V3qBc.webp")}
              alt="Field experts exchanging ideas"
              width={1920}
              height={682}
            />
            <div
              className="absolute left-[calc(148*var(--u))] bottom-[calc(-47*var(--u))] w-[calc(895*var(--u))]
              [padding:calc(51*var(--u))_calc(45*var(--u))_calc(32*var(--u))] rounded-t-[calc(24*var(--u))]
              bg-[linear-gradient(#fafafa55,#fafafa)] backdrop-blur-[calc(24*var(--u))]
              [@media(width<=700px)]:relative [@media(width<=700px)]:left-auto [@media(width<=700px)]:bottom-auto
              [@media(width<=700px)]:w-auto [@media(width<=700px)]:[margin:-65px_24px_0] [@media(width<=700px)]:p-6"
            >
              <p
                className="text-[length:calc(22*var(--u)_-_var(--mobile-paragraph-reduction,0px)_-_6px)] leading-[calc(32*var(--u))]
                font-bold uppercase text-brand-blue mb-[calc(15*var(--u))]
                [@media(width<=700px)]:text-[length:calc(18px_-_var(--mobile-paragraph-reduction,0px)_-_6px)]
                [@media(width<=700px)]:leading-[1.4] [@media(width<=700px)]:mb-4"
              >
                Our extended network
              </p>
              <h2
                className="whitespace-nowrap text-[calc(60*var(--u)_-_2px)] leading-[calc(72*var(--u))] uppercase font-bold
                [@media(width<=700px)]:whitespace-normal [@media(width<=700px)]:text-[28px]
                [@media(width<=700px)]:leading-[1.2]"
                id="network-heading"
              >
                Volunteers
                <br className="[@media(width<=700px)]:hidden" />
                &amp; Experts
              </h2>
            </div>
          </div>
          <div
            className="[margin:calc(127*var(--u))_calc(188*var(--u))_0] w-[calc(1530*var(--u))]
            [@media(width<=700px)]:w-auto [@media(width<=700px)]:[margin:35px_24px]"
          >
            <p
              className="text-[calc(35*var(--u)_-_var(--mobile-paragraph-reduction,0px))] leading-[calc(50*var(--u))]
              indent-[calc(187*var(--u))]
              [@media(width<=700px)]:text-[calc(24px_-_var(--mobile-paragraph-reduction,0px))]
              [@media(width<=700px)]:leading-[1.5] [@media(width<=700px)]:indent-0"
            >
              Our central hub in Bitola thrives on the{" "}
              <strong>
                collaborative energy shared between our core team and
                international youth volunteers.
              </strong>{" "}
              Traveling from across Europe through the European Solidarity
              Corps, these volunteers add fresh global perspectives to our
              ongoing local efforts. On the ground, they work closely alongside
              us as supportive co-facilitators, learning the ropes while helping
              our team deliver{" "}
              <strong>
                open-air classrooms, street workout sessions, and digital
                workshops across generations.
              </strong>
            </p>
            <div
              className="grid grid-cols-[calc(750*var(--u))_calc(750*var(--u))] gap-[calc(48*var(--u))]
              mt-[calc(107*var(--u))] text-[calc(20*var(--u))] leading-[calc(30*var(--u))]
              [@media(width<=700px)]:grid-cols-[1fr] [@media(width<=700px)]:gap-6 [@media(width<=700px)]:mt-[35px]
              [@media(width<=700px)]:text-[18px] [@media(width<=700px)]:leading-[1.6]"
            >
              <p>
                To keep our non-formal learning deeply credible, we blend daily this enthusiasm with a specialised network of{" "}
                <strong>
                  university professors, researchers, entrepreneurs, journalists, activists and specialists
                </strong>{" "}
                in areas such as inclusion, media, literacy, sport, law and gender equality. This professional circle provides the evidence-based backbone required to handle our most sensitive areas of expertise.
              </p>
              <p>
                By combining their academic research with our practical field experience, we are able to{" "}
                <strong>
                  design high-quality, trusted educational curricula for complex initiatives,
                </strong>{" "}
                ranging from digital literacy toolkits to pioneering resocialisation programmes inside correctional institutions. Each programme is developed to meet the specific demands of its field and the people it serves.
              </p>
            </div>
          </div>
          <Stripe className="absolute bottom-[calc(33*var(--u))] left-[calc(81*var(--u))] w-[calc(1758*var(--u))] [@media(max-width:700px)]:bottom-0 [@media(max-width:700px)]:left-6 [@media(max-width:700px)]:w-[calc(100%-48px)] [@media(max-width:700px)]:h-[15px]" />
        </section>
        <section
          className="relative isolate h-[calc(1338*var(--u))] bg-brand-blue
            [padding:calc(122*var(--u))_calc(81*var(--u))_0] [@media(width<=700px)]:h-auto
            [@media(width<=700px)]:py-14 [@media(width<=700px)]:px-6"
          aria-labelledby="governance-heading"
        >
          <img
            className="absolute left-[calc(534*var(--u))] top-[calc(60*var(--u))] max-w-none transform-[scale(var(--s))]
              origin-top-left pointer-events-none -z-1 [@media(width<=700px)]:left-[-200px]
              [@media(width<=700px)]:top-62.5 [@media(width<=700px)]:transform-[scale(0.55)]"
            src="/assets/about/assets/Vector1.svg"
            alt=""
            aria-hidden="true"
          />
          <p
            className="text-[length:calc(22*var(--u)_-_var(--mobile-paragraph-reduction,0px)_-_6px)] leading-[calc(32*var(--u))]
            font-bold uppercase text-white ml-[calc(8*var(--u))]
            [@media(width<=700px)]:text-[length:calc(18px_-_var(--mobile-paragraph-reduction,0px)_-_6px)]
            [@media(width<=700px)]:leading-[1.4] [@media(width<=700px)]:m-0"
          >
            How we work and stay accountable
          </p>
          <div
            className="grid grid-cols-[calc(690*var(--u))_1fr] gap-[calc(70*var(--u))] mt-[calc(39*var(--u))]
            [@media(width<=700px)]:block [@media(width<=700px)]:mt-7"
          >
            <h2
              className="[transform:translateY(calc(5*var(--u)))] text-[calc(100*var(--u)_-_2px)] leading-[calc(90*var(--u))]
              font-bold [@media(width<=700px)]:text-[38px] [@media(width<=700px)]:leading-[1.1]"
              id="governance-heading"
            >
              Governance &amp;
              <br />
              Transparency
            </h2>
            <p
              className="text-[calc(20*var(--u)_-_var(--mobile-paragraph-reduction,0px))] leading-[calc(30*var(--u))]
              pt-[calc(21*var(--u))] w-[calc(935*var(--u))] [@media(width<=700px)]:w-auto
              [@media(width<=700px)]:pt-[25px]
              [@media(width<=700px)]:text-[calc(20px_-_var(--mobile-paragraph-reduction,0px))]
              [@media(width<=700px)]:leading-[1.5]"
            >
              Accountability is the backbone of our mission. EKE Bitola operates
              with a stable structure rooted in our internal statutes and driven
              by total transparency. Our strategic direction is led by the
              Assembly of Citizens, handled operationally by the Executive
              Board, and audited for complete compliance. From grassroots
              funding to global initiatives, we ensure every project and
              financial line stands up to the highest standards of public trust.
            </p>
          </div>
          <div className="mt-[calc(170*var(--u))] [@media(width<=700px)]:mt-10">
            {documents.map((d) => (
              <article
                className="flex items-center gap-[calc(25*var(--u))] [border:calc(1*var(--u))_solid_white]
                rounded-[calc(24*var(--u))]
                [padding:calc(14*var(--u))_calc(21*var(--u))_calc(14*var(--u))_calc(23*var(--u))]
                w-[calc(874*var(--u))] min-h-[calc(119*var(--u))] ml-[calc(220*var(--u))] mb-[calc(51*var(--u))]
                [@media(width>700px)]:nth-2:ml-[calc(472*var(--u))]
                [@media(width>700px)]:nth-2:w-[calc(968*var(--u))]
                [@media(width>700px)]:nth-3:ml-[calc(223*var(--u))]
                [@media(width>700px)]:nth-3:w-[calc(918*var(--u))]
                [@media(width>700px)]:nth-4:ml-[calc(528*var(--u))]
                [@media(width>700px)]:nth-4:w-[calc(906*var(--u))] [@media(width<=700px)]:w-auto
                [@media(width<=700px)]:[margin:0_0_24px] [@media(width<=700px)]:p-5 [@media(width<=700px)]:flex-col
                [@media(width<=700px)]:items-start [@media(width<=700px)]:gap-5"
                key={d.title}
              >
                <p
                  className="text-[calc(20*var(--u)_-_var(--mobile-paragraph-reduction,0px))] leading-[calc(30*var(--u))]
                  text-white flex-1 [@media(width<=700px)]:text-[calc(18px_-_var(--mobile-paragraph-reduction,0px))]
                  [@media(width<=700px)]:leading-[1.5]"
                >
                  {d.text}
                </p>
                <div className="group relative [@media(width<=700px)]:w-full [@media(width<=700px)]:[&_.arrow-down]:scale-70">
                  {d.href ? (
                    <a
                      href={d.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={twMerge(
                        buttonSizes.standard,
                        "w-full justify-center border-[length:calc(1*var(--u))]",
                        "border-solid border-brand-navy bg-brand-navy text-surface rounded-[calc(8*var(--u))] uppercase font-bold",
                      )}
                    >
                      {d.title}
                      <Arrow file="vector4.svg" down />
                    </a>
                  ) : (
                    <>
                      <button
                        type="button"
                        className={twMerge(
                          buttonSizes.standard,
                          "w-full [@media(max-width:700px)]:w-full justify-center cursor-not-allowed border-[length:calc(1*var(--u))]",
                          "border-solid border-brand-navy bg-brand-navy text-surface rounded-[calc(8*var(--u))] uppercase font-bold",
                        )}
                        aria-disabled="true"
                        aria-label={`${d.title} — download unavailable`}
                        aria-describedby="document-status"
                      >
                        {d.title}
                        <Arrow file="vector4.svg" down />
                      </button>
                      <span
                        className="hidden absolute bottom-full right-0 bg-white text-brand-navy py-2 px-3 text-[16px] w-52.5
                        rounded-[6px] group-hover:block group-focus-within:block [@media(width<=700px)]:static
                        [@media(width<=700px)]:block [@media(width<=700px)]:w-auto [@media(width<=700px)]:mt-2
                        [@media(width<=700px)]:p-0 [@media(width<=700px)]:bg-transparent [@media(width<=700px)]:text-[14px]"
                        role="tooltip"
                      >
                        Document not yet available
                      </span>
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
          <p
            id="document-status"
            className="absolute w-[1px] h-[1px] overflow-hidden [clip-path:inset(50%)]"
          >
            Policies: download not yet available.
          </p>
        </section>
        <div
          className="pt-[calc(34*var(--u))]
          [@media(width<=700px)]:pt-6"
        >
          <PartnerSection stripeClassName="w-full ml-0" />
        </div>
      </main>
    </div>
  );
}

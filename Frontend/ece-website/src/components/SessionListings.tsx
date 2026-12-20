"use client";
import { useEffect, useState } from "react";
import { useApi } from "@/lib/api/use-api";
import { externalUrl } from "@/lib/api/client";
import {
  deadlineLabel,
  sessionLifecycle,
  type SessionRecord,
} from "@/lib/api/sessions";
export default function SessionListings({
  module,
}: {
  module: "opportunities" | "training";
}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const { data, error } = useApi<SessionRecord[]>(
    module === "training" ? "/training/sessions" : "/opportunities/public",
  );
  if (error) return <p role="alert">{error}</p>;
  if (!data) return <p role="status">Loading {module}…</p>;
  if (!data.length) {
    if (module === "training") return <p>No published training sessions yet.</p>;

    return (
      <p
        className={[
          "text-brand-blue text-[length:calc(calc(24_*_var(--u))_-_var(--mobile-paragraph-reduction,_0px))]",
          "leading-[calc(32_*_var(--u))] mb-[calc(20_*_var(--u))]",
          "[@media(max-width:1100px)]:text-[length:calc(18px_-_var(--mobile-paragraph-reduction,_0px))]",
          "[@media(max-width:1100px)]:leading-[26px] [@media(max-width:1100px)]:mb-5",
        ].join(" ")}
      >
        No calls at the moment
      </p>
    );
  }
  return (
    <div
      className={
        module === "training"
          ? [
              "[padding:calc(174*var(--u))_calc(130*var(--u))_calc(74*var(--u))]",
              "[@media(max-width:1100px)]:[padding:65px_40px]",
              "[@media(max-width:700px)]:[padding:45px_24px]",
            ].join(" ")
          : "grid grid-cols-2 gap-x-[calc(20_*_var(--u))] gap-y-[calc(60_*_var(--u))] [@media(max-width:1100px)]:grid-cols-[1fr] [@media(max-width:1100px)]:gap-6"
      }
    >
      {data.map((s) => {
        const deadline = s.applicationDeadline || s.registrationDeadline;
        const url = externalUrl(s.applicationUrl || s.registrationUrl);
        const state = sessionLifecycle(s, now);
        const label = deadlineLabel(deadline, state, now);
        const days =
          state === "OPEN" && deadline
            ? Math.max(0, Math.ceil((Date.parse(deadline) - now) / 86400000))
            : null;
        const trainingActionClass = [
          "absolute right-[calc(26*var(--u))] bottom-[calc(38*var(--u))]",
          "[@media(max-width:1100px)]:right-[24px] [@media(max-width:1100px)]:bottom-[20px]",
          "inline-flex items-center justify-center min-h-[48px] [padding:12px_24px] [border:1px_solid_#4da6ff99] rounded-[8px] bg-brand-navy font-bold",
          state === "OPEN" ? "text-brand-turquoise" : "text-[#FE6464]",
        ].join(" ");
        const action =
          state === "OPEN" && url ? (
            <a
              className={
                "col-span-full place-self-end mt-4 ml-auto [@media(max-width:700px)]:w-full! " +
                (module === "training"
                  ? "inline-flex items-center justify-center min-w-[clamp(84px,7.1vw,136px)] min-h-[clamp(44px,3.95vw,76px)] px-[1em] py-[.5em] rounded-[clamp(5px,.42vw,8px)] bg-brand-navy text-brand-turquoise text-[length:clamp(14px,1.15vw,22px)] font-bold leading-[1.25] uppercase"
                  : "flex items-center justify-center gap-[calc(16_*_var(--u))] h-[calc(76_*_var(--u))] p-[0_calc(24_*_var(--u))] rounded-[calc(8_*_var(--u))] text-[length:calc(22_*_var(--u))] font-bold uppercase whitespace-nowrap w-[calc(166_*_var(--u))] bg-brand-navy text-brand-turquoise border-none [@media(max-width:1100px)]:h-12.5 [@media(max-width:1100px)]:text-[length:16px] [@media(max-width:1100px)]:p-[0_15px] [@media(max-width:1100px)]:gap-2.5 [@media(max-width:1100px)]:rounded-[6px] [@media(max-width:1100px)]:w-30.5")
              }
              href={url}
            >
              {module === "training" ? "Open" : "Apply"}
              {module === "opportunities" && (
                <img
                  className="w-[calc(35_*_var(--u))] h-[calc(27_*_var(--u))] shrink-0 [@media(max-width:1100px)]:w-6.5 [@media(max-width:1100px)]:h-5"
                  src="/assets/opportunities-page/arrow-apply.svg"
                  width="35"
                  height="27"
                  alt=""
                  aria-hidden="true"
                />
              )}
            </a>
          ) : (
            <span
              className={
                module === "training"
                  ? trainingActionClass + " cursor-default"
                  : "absolute right-[calc(23_*_var(--u))] bottom-[calc(25_*_var(--u))] flex items-center justify-center gap-[calc(16_*_var(--u))] h-[calc(76_*_var(--u))] p-[0_calc(24_*_var(--u))] rounded-[calc(8_*_var(--u))] text-[length:calc(22_*_var(--u))] font-bold uppercase whitespace-nowrap min-w-[calc(136_*_var(--u))] px-[calc(22_*_var(--u))] text-[#db0e0e] [border:var(--u)_solid_#db0e0e] bg-transparent cursor-default [@media(max-width:1100px)]:right-5 [@media(max-width:1100px)]:bottom-5 [@media(max-width:1100px)]:h-12.5 [@media(max-width:1100px)]:text-[length:16px] [@media(max-width:1100px)]:p-[0_15px] [@media(max-width:1100px)]:gap-2.5 [@media(max-width:1100px)]:rounded-[6px] [@media(max-width:1100px)]:min-w-25 [@media(max-width:1100px)]:px-[15px] [@media(max-width:700px)]:bottom-5 [@media(max-width:700px)]:right-5.5"
              }
            >
              {state === "OPEN" ? "Link not supplied" : state}
            </span>
          );
        return module === "opportunities" ? (
          <article
            key={s.id}
            className={[
              "has-[>a]:pb-6 relative grid grid-cols-[calc(205_*_var(--u))_1fr] grid-rows-[auto_auto_auto] gap-x-[calc(24_*_var(--u))]",
              "min-h-[calc(245_*_var(--u))] p-[calc(25_*_var(--u))_calc(30_*_var(--u))_calc(126_*_var(--u))] rounded-[calc(16_*_var(--u))]",
              "bg-brand-blue",
              "[@media(max-width:1100px)]:h-auto [@media(max-width:1100px)]:grid-cols-[180px_1fr]",
              "[@media(max-width:1100px)]:grid-rows-[minmax(100px,_auto)_auto_auto] [@media(max-width:1100px)]:p-[24px_24px_90px]",
              "[@media(max-width:1100px)]:gap-x-6 [@media(max-width:1100px)]:rounded-[16px]",
              "[@media(max-width:700px)]:h-auto [@media(max-width:700px)]:min-h-85 [@media(max-width:700px)]:p-[22px_22px_90px]",
              "[@media(max-width:700px)]:grid-cols-[1fr] [@media(max-width:700px)]:grid-rows-[auto] [@media(max-width:700px)]:gap-4.5",
            ].join(" ")}
          >
            <div
              className={[
                "[border-right:var(--u)_solid_var(--dark-blue)] pt-[calc(14_*_var(--u))] min-h-[calc(88_*_var(--u))]",
                "[@media(max-width:1100px)]:h-20 [@media(max-width:1100px)]:pt-2.5",
                "[@media(max-width:700px)]:border-0 [@media(max-width:700px)]:h-auto [@media(max-width:700px)]:p-0",
              ].join(" ")}
            >
              <strong
                className={[
                  "block text-[length:calc(38_*_var(--u))] leading-[calc(40_*_var(--u))] font-bold",
                  "[@media(max-width:1100px)]:text-[length:32px] [@media(max-width:1100px)]:leading-[36px]",
                  "[@media(max-width:700px)]:text-[length:28px] [@media(max-width:700px)]:leading-[32px]",
                ].join(" ")}
              >
                {days ?? label}
              </strong>
              {days !== null && (
                <span
                  className={[
                    "text-[length:calc(24_*_var(--u))] leading-[calc(28_*_var(--u))]",
                    "[@media(max-width:1100px)]:text-[length:20px] [@media(max-width:1100px)]:leading-[26px]",
                  ].join(" ")}
                >
                  days left
                </span>
              )}
              {deadline && (
                <time
                  className="block text-[length:14px] leading-[1.4]"
                  dateTime={deadline}
                >
                  {new Date(deadline).toLocaleDateString("en-GB", {
                    timeZone: "Europe/Skopje",
                  })}
                </time>
              )}
            </div>
            <h3
              className={[
                "text-[length:calc(28_*_var(--u)_-_2px)] leading-[calc(32_*_var(--u))] font-bold text-white whitespace-pre-line",
                "pt-[calc(13_*_var(--u))]",
                "[@media(max-width:1100px)]:text-[length:22px] [@media(max-width:1100px)]:leading-[28px] [@media(max-width:1100px)]:pt-2",
                "[@media(max-width:700px)]:row-[1] [@media(max-width:700px)]:text-[length:21px] [@media(max-width:700px)]:leading-[28px]",
                "[@media(max-width:700px)]:p-0 [@media(max-width:700px)]:whitespace-normal",
              ].join(" ")}
            >
              {s.title}
            </h3>
            {s.category && (
              <p
                className={[
                  "mt-[calc(19_*_var(--u))] [border-top:var(--u)_solid_var(--dark-blue)] w-[calc(174_*_var(--u))] pt-[calc(16_*_var(--u))]",
                  "whitespace-pre-line text-[length:calc(calc(20_*_var(--u))_-_var(--mobile-paragraph-reduction,_0px))]",
                  "leading-[calc(24_*_var(--u))] font-bold",
                  "[@media(min-width:701px)]:col-[1] [@media(min-width:701px)]:row-[2]",
                  "[@media(max-width:1100px)]:w-40 [@media(max-width:1100px)]:mt-2.5 [@media(max-width:1100px)]:pt-[15px]",
                  "[@media(max-width:1100px)]:text-[length:calc(17px_-_var(--mobile-paragraph-reduction,_0px))]",
                  "[@media(max-width:1100px)]:leading-[22px]",
                  "[@media(max-width:700px)]:m-0 [@media(max-width:700px)]:pt-3.5 [@media(max-width:700px)]:w-full",
                  "[@media(max-width:700px)]:text-[length:calc(16px_-_var(--mobile-paragraph-reduction,_0px))]",
                  "[@media(max-width:700px)]:leading-[20px] [@media(max-width:700px)]:whitespace-normal",
                ].join(" ")}
              >
                {s.category}
              </p>
            )}
            {s.description && (
              <p className="col-span-full row-[3] wrap-anywhere [@media(max-width:700px)]:row-auto">
                {s.description}
              </p>
            )}
            <ul
              className={[
                "m-[calc(13_*_var(--u))_0_0] p-0 [list-style:square] text-[length:calc(20_*_var(--u))] leading-[calc(28_*_var(--u))]",
                "font-bold",
                "[@media(min-width:701px)]:col-[2] [@media(min-width:701px)]:row-[2]",
                "[@media(max-width:1100px)]:mt-1 [@media(max-width:1100px)]:text-[length:17px] [@media(max-width:1100px)]:leading-[24px]",
                "[@media(max-width:700px)]:m-[0_0_0_18px] [@media(max-width:700px)]:text-[length:16px]",
              ].join(" ")}
            >
              {s.minimumAge != null && (
                <li className="pl-0 marker:text-[length:calc(25_*_var(--u))] [@media(max-width:1100px)]:marker:text-[length:20px]">
                  Ages {s.minimumAge}
                  {s.maximumAge != null ? `–${s.maximumAge}` : "+"}
                </li>
              )}
              {(s.location || s.country) && (
                <li className="pl-0 marker:text-[length:calc(25_*_var(--u))] [@media(max-width:1100px)]:marker:text-[length:20px]">
                  {[s.location, s.country].filter(Boolean).join(", ")}
                </li>
              )}
              {(s.startDate || s.endDate) && (
                <li className="pl-0 marker:text-[length:calc(25_*_var(--u))] [@media(max-width:1100px)]:marker:text-[length:20px]">
                  {[s.startDate, s.endDate].filter(Boolean).join(" – ")}
                </li>
              )}
            </ul>
            {action}
          </article>
        ) : (
          <article
            className={[
              'relative isolate mb-[calc(120*var(--u))] [&::before]:[content:""] [&::before]:absolute [&::before]:z-[-1] [&::before]:left-[calc(-40*var(--u))] [&::before]:right-[calc(-40*var(--u))] [&::before]:top-[calc(-40*var(--u))] [&::before]:bottom-[calc(66*var(--u))] [&::before]:[border:1px_solid_#4da6ff66] [&::before]:rounded-[calc(16*var(--u))] [&:first-child_>div:last-child>span:last-child]:[border-color:#212c5d] [&:last-of-type]:mb-[0]',
              "[@media(max-width:1100px)]:mb-[65px] [@media(max-width:1100px)]:[&::before]:left-[-15px] [@media(max-width:1100px)]:[&::before]:right-[-15px] [@media(max-width:1100px)]:[&::before]:top-[-15px] [@media(max-width:1100px)]:[&::before]:bottom-[35px] [@media(max-width:1100px)]:[&::before]:rounded-[12px]",
              "[@media(max-width:700px)]:mb-[50px] [@media(max-width:700px)]:[&::before]:left-[-10px] [@media(max-width:700px)]:[&::before]:right-[-10px] [@media(max-width:700px)]:[&::before]:top-[-10px]",
            ].join(" ")}
            key={s.id}
          >
            <dl
              className={[
                "grid grid-cols-[repeat(4,_minmax(0,_1fr))] gap-[calc(20*var(--u))] [margin:0_0_calc(20*var(--u))]",
                "[@media(max-width:1100px)]:gap-[12px] [@media(max-width:1100px)]:mb-[12px]",
                "[@media(max-width:700px)]:grid-cols-[repeat(2,_minmax(0,_1fr))] [@media(max-width:700px)]:gap-[10px]",
              ].join(" ")}
            >
              {[
                ["Audience", s.audience],
                ["Format", s.format],
                ["Language", s.language],
                ["Cost", s.cost],
              ]
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div
                    className={[
                      "h-[calc(180*var(--u))] [padding:calc(24*var(--u))_calc(34*var(--u))] bg-brand-blue rounded-[calc(16*var(--u))]",
                      "[@media(max-width:1100px)]:h-[auto] [@media(max-width:1100px)]:min-h-[140px] [@media(max-width:1100px)]:[padding:18px_14px] [@media(max-width:1100px)]:rounded-[12px]",
                      "[@media(max-width:700px)]:min-h-[150px] [@media(max-width:700px)]:[padding:16px_12px]",
                    ].join(" ")}
                    key={k}
                  >
                    <dt
                      className={[
                        'relative pl-[calc(24*var(--u))] text-[length:calc(20*var(--u))] leading-[calc(28*var(--u))] uppercase before:[content:""] before:w-[calc(12*var(--u))] before:h-[calc(12*var(--u))] before:[background:var(--tirkiz)] before:absolute before:left-[0] before:top-[calc(8*var(--u))]',
                        "[@media(max-width:1100px)]:pl-[16px] [@media(max-width:1100px)]:text-[length:13px] [@media(max-width:1100px)]:leading-[20px] [@media(max-width:1100px)]:before:w-[8px] [@media(max-width:1100px)]:before:h-[8px] [@media(max-width:1100px)]:before:top-[6px]",
                        "[@media(max-width:700px)]:text-[length:12px]",
                      ].join(" ")}
                    >{k}</dt>
                    <dd
                      className={[
                        "whitespace-pre-line [margin:calc(12*var(--u))_0_0_calc(24*var(--u))] text-[length:calc(24*var(--u))] leading-[calc(28*var(--u))] font-medium",
                        "[@media(max-width:1100px)]:[margin:10px_0_0_16px] [@media(max-width:1100px)]:text-[length:17px] [@media(max-width:1100px)]:leading-[21px] [@media(max-width:1100px)]:[overflow-wrap:anywhere]",
                        "[@media(max-width:700px)]:text-[length:16px] [@media(max-width:700px)]:leading-[21px] [@media(max-width:700px)]:ml-[0]",
                      ].join(" ")}
                    >{v}</dd>
                  </div>
                ))}
            </dl>
            <div
              className={[
                "has-[>a]:pb-6 relative grid grid-cols-[calc(340*var(--u))_1fr] gap-[calc(42*var(--u))] min-h-[calc(368*var(--u))] [padding:calc(24*var(--u))_calc(40*var(--u))] bg-brand-blue rounded-[calc(16*var(--u))]",
                "[@media(max-width:1100px)]:grid-cols-[155px_1fr] [@media(max-width:1100px)]:gap-[24px] [@media(max-width:1100px)]:min-h-[0] [@media(max-width:1100px)]:[padding:25px_24px_85px] [@media(max-width:1100px)]:rounded-[12px]",
                "[@media(max-width:700px)]:grid-cols-[1fr] [@media(max-width:700px)]:[padding:24px_20px_88px] [@media(max-width:700px)]:gap-[24px]",
              ].join(" ")}
            >
              <div
                className={
                  "[@media(max-width:700px)]:flex [@media(max-width:700px)]:gap-[18px] [@media(max-width:700px)]:items-center"
                }
              >
                <div
                  className={[
                    "[border-right:1px_solid_#212c5d80] min-h-[calc(88*var(--u))] pt-[calc(10*var(--u))]",
                    "[@media(max-width:1100px)]:min-h-[70px] [@media(max-width:1100px)]:pt-[4px]",
                    "[@media(max-width:700px)]:w-[125px] [@media(max-width:700px)]:shrink-0 [@media(max-width:700px)]:[border:0] [@media(max-width:700px)]:h-[auto]",
                  ].join(" ")}
                >
                  <strong
                    className={[
                      "block text-[length:calc(46*var(--u))] leading-[calc(46*var(--u))] font-bold",
                      "[@media(max-width:1100px)]:text-[length:28px] [@media(max-width:1100px)]:leading-[32px]",
                      "[@media(max-width:700px)]:text-[length:26px]",
                    ].join(" ")}
                  >{days ?? label}</strong>
                  {days !== null && (
                    <span
                      className={[
                        "text-[length:calc(24*var(--u))] leading-[calc(28*var(--u))]",
                        "[@media(max-width:1100px)]:text-[length:18px] [@media(max-width:1100px)]:leading-[22px]",
                      ].join(" ")}
                    >days left</span>
                  )}
                  {deadline && (
                    <time
                      className={"block text-[length:14px] leading-[1.4]"}
                      dateTime={deadline}
                    >
                      {new Date(deadline).toLocaleDateString("en-GB", {
                        timeZone: "Europe/Skopje",
                      })}
                    </time>
                  )}
                </div>
                {s.category && (
                  <p
                    className={[
                      "whitespace-pre-line uppercase text-white w-[calc(278*var(--u))] [border-top:1px_solid_#212c5d80] mt-[calc(32*var(--u))] pt-[calc(18*var(--u))] text-[length:calc(calc(20*var(--u))_-_var(--mobile-paragraph-reduction,0px))] leading-[calc(24*var(--u))] font-bold",
                      "[@media(max-width:1100px)]:w-[140px] [@media(max-width:1100px)]:mt-[20px] [@media(max-width:1100px)]:pt-[16px] [@media(max-width:1100px)]:text-[length:calc(15px_-_var(--mobile-paragraph-reduction,0px))] [@media(max-width:1100px)]:leading-[20px]",
                      "[@media(max-width:700px)]:[border-top:0] [@media(max-width:700px)]:[border-left:1px_solid_#212c5d80] [@media(max-width:700px)]:[padding:0_0_0_18px] [@media(max-width:700px)]:[margin:0] [@media(max-width:700px)]:w-[auto] [@media(max-width:700px)]:text-[length:calc(13px_-_var(--mobile-paragraph-reduction,0px))] [@media(max-width:700px)]:leading-[17px]",
                    ].join(" ")}
                  >{s.category}</p>
                )}
              </div>
              <div className={""}>
                <h3
                  className={[
                    "whitespace-pre-line uppercase text-white text-[length:calc(36*var(--u)_-_2px)] leading-[calc(42*var(--u))] font-bold [letter-spacing:calc(0.6*var(--u))] [margin:calc(6*var(--u))_0_calc(20*var(--u))]",
                    "[@media(max-width:1100px)]:text-[length:22px] [@media(max-width:1100px)]:leading-[28px] [@media(max-width:1100px)]:[margin:0_0_18px] [@media(max-width:1100px)]:whitespace-normal [@media(max-width:1100px)]:[letter-spacing:0]",
                    "[@media(max-width:700px)]:text-[length:21px] [@media(max-width:700px)]:leading-[28px]",
                  ].join(" ")}
                >{s.title}</h3>
                {s.description && (
                  <p
                    className={[
                      "text-[length:calc(calc(20*var(--u))_-_var(--mobile-paragraph-reduction,0px))] leading-[calc(26*var(--u))] mt-[calc(14*var(--u))]",
                      "[@media(max-width:1100px)]:text-[length:calc(16px_-_var(--mobile-paragraph-reduction,0px))] [@media(max-width:1100px)]:leading-[22px] [@media(max-width:1100px)]:mt-[14px]",
                    ].join(" ")}
                  >{s.description}</p>
                )}
                {s.learningObjectives && (
                  <p
                    className={[
                      "text-[length:calc(calc(20*var(--u))_-_var(--mobile-paragraph-reduction,0px))] leading-[calc(26*var(--u))] mt-[calc(14*var(--u))]",
                      "[@media(max-width:1100px)]:text-[length:calc(16px_-_var(--mobile-paragraph-reduction,0px))] [@media(max-width:1100px)]:leading-[22px] [@media(max-width:1100px)]:mt-[14px]",
                    ].join(" ")}
                  >
                    <strong>WHAT YOU WILL LEARN:</strong> {s.learningObjectives}
                  </p>
                )}
                {s.trainingMethods && (
                  <p
                    className={[
                      "text-[length:calc(calc(20*var(--u))_-_var(--mobile-paragraph-reduction,0px))] leading-[calc(26*var(--u))] mt-[calc(14*var(--u))]",
                      "[@media(max-width:1100px)]:text-[length:calc(16px_-_var(--mobile-paragraph-reduction,0px))] [@media(max-width:1100px)]:leading-[22px] [@media(max-width:1100px)]:mt-[14px]",
                    ].join(" ")}
                  >
                    <strong>HOW WE TEACH IT:</strong> {s.trainingMethods}
                  </p>
                )}
                <ul
                  className={[
                    "flex flex-wrap gap-[calc(28*var(--u))] [margin:calc(40*var(--u))_calc(150*var(--u))_0_0] [padding:0] [list-style:none] text-[length:calc(20*var(--u))] leading-[calc(28*var(--u))] font-medium",
                    "[@media(max-width:1100px)]:[margin:24px_0_0] [@media(max-width:1100px)]:gap-[10px_18px] [@media(max-width:1100px)]:text-[length:14px] [@media(max-width:1100px)]:leading-[20px]",
                    "[@media(max-width:700px)]:grid [@media(max-width:700px)]:gap-[8px]",
                  ].join(" ")}
                >
                  {s.location && (
                    <li
                      className={[
                        'before:[content:""] before:w-[calc(12*var(--u))] before:h-[calc(12*var(--u))] before:[background:var(--tirkiz)] before:absolute before:left-[0] before:top-[calc(8*var(--u))] relative pl-[calc(20*var(--u))]',
                        "[@media(max-width:1100px)]:before:w-[8px] [@media(max-width:1100px)]:before:h-[8px] [@media(max-width:1100px)]:before:top-[6px] [@media(max-width:1100px)]:pl-[15px]",
                      ].join(" ")}
                    >{s.location}</li>
                  )}
                  {(s.startDate || s.endDate) && (
                    <li
                      className={[
                        'before:[content:""] before:w-[calc(12*var(--u))] before:h-[calc(12*var(--u))] before:[background:var(--tirkiz)] before:absolute before:left-[0] before:top-[calc(8*var(--u))] relative pl-[calc(20*var(--u))]',
                        "[@media(max-width:1100px)]:before:w-[8px] [@media(max-width:1100px)]:before:h-[8px] [@media(max-width:1100px)]:before:top-[6px] [@media(max-width:1100px)]:pl-[15px]",
                      ].join(" ")}
                    >
                    {[s.startDate, s.endDate].filter(Boolean).join(" – ")}
                  </li>
                  )}
                </ul>
              </div>
              {action}
            </div>
          </article>
        );
      })}
    </div>
  );
}

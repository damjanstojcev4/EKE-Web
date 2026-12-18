"use client";
import { Arrow } from "@/components/ui";
import { usePublicNews } from "./usePublicNews";
import Link from "next/link";
import { externalUrl, mediaUrl } from "@/lib/api/client";
import { categoryLabel, displayDate, newsHref } from "@/lib/api/news";

// Inclusive legacy boundaries: News switches to its mobile layout at 768px.
const feature =
  "relative grid grid-cols-[calc(766*var(--u))_minmax(0,1fr)] items-start [@media(max-width:768px)]:block";
// Paint behind the intro padding so the blue backgrounds join across pixel ratios.
const mobileHeroOverlap =
  "[@media(max-width:768px)]:relative [@media(max-width:768px)]:isolate [@media(max-width:768px)]:before:pointer-events-none [@media(max-width:768px)]:before:absolute [@media(max-width:768px)]:before:-inset-x-[24px] [@media(max-width:768px)]:before:-top-[24px] [@media(max-width:768px)]:before:-z-10 [@media(max-width:768px)]:before:h-[calc(30%+24px)] [@media(max-width:768px)]:before:bg-brand-blue";
const row =
  "relative grid grid-cols-[calc(766*var(--u))_1fr] gap-[calc(32*var(--u))] pt-[calc(52*var(--u))] pr-[calc(84*var(--u))] pb-[calc(60*var(--u))] pl-0 before:absolute before:top-0 before:left-[calc(379*var(--u))] before:right-0 before:h-px before:bg-[#ccc] before:content-[''] [@media(min-width:769px)_and_(max-width:1100px)]:pr-0 [@media(max-width:768px)]:grid-cols-1 [@media(max-width:768px)]:gap-0 [@media(max-width:768px)]:px-0 [@media(max-width:768px)]:py-[32px] [@media(max-width:768px)]:before:left-0";
const featureCopy =
  "relative col-start-2 row-start-1 mt-[calc(85*var(--u))] [@media(max-width:768px)]:mt-0 min-h-[calc(395*var(--u))] pt-[calc(30*var(--u))] pr-[calc(80*var(--u))] pb-[calc(25*var(--u))] pl-[calc(34*var(--u))] border border-solid border-[#ffffff70] [border-right:0] rounded-l-[calc(25*var(--u))] bg-[#fafafa38] backdrop-blur-[calc(38*var(--u))] [@media(min-width:769px)_and_(max-width:1100px)]:pr-[30px] [@media(min-width:769px)_and_(max-width:1100px)]:min-h-[calc(450*var(--u))] [@media(max-width:768px)]:w-full [@media(max-width:768px)]:min-h-0 [@media(max-width:768px)]:pt-[25px] [@media(max-width:768px)]:px-0 [@media(max-width:768px)]:pb-[30px] [@media(max-width:768px)]:border-0 [@media(max-width:768px)]:[border-style:none] [@media(max-width:768px)]:[border-color:currentColor] [@media(max-width:768px)]:rounded-none [@media(max-width:768px)]:bg-transparent [@media(max-width:768px)]:backdrop-filter-none";
const rowCopy =
  "pt-[calc(15*var(--u))] min-h-[calc(330*var(--u))] [@media(max-width:768px)]:pt-[24px] [@media(max-width:768px)]:min-h-0";
const copyText =
  "text-[length:calc(calc(18*var(--u))_-_var(--mobile-paragraph-reduction,0px))] leading-[calc(26*var(--u))] [@media(min-width:769px)_and_(max-width:1100px)]:text-[length:calc(14px_-_var(--mobile-paragraph-reduction,0px))] [@media(min-width:769px)_and_(max-width:1100px)]:leading-[1.45] [@media(max-width:768px)]:text-[length:calc(16px_-_var(--mobile-paragraph-reduction,0px))] [@media(max-width:768px)]:leading-[1.5]";
const readMore =
  "flex items-center whitespace-nowrap transition-colors duration-200 hover:text-brand-blue! focus-visible:text-brand-blue! gap-[calc(30*var(--u))] uppercase text-[length:calc(20*var(--u))] font-bold mt-auto self-end min-h-[44px] [@media(min-width:769px)_and_(max-width:1100px)]:text-[14px] [@media(max-width:768px)]:text-[16px] [@media(max-width:768px)]:gap-[20px] [@media(max-width:768px)]:pt-[20px]";
// Size the shared SVG relative to the label, including on narrow screens.
function NewsArrow() {
  return (
    <span className="flex [&_.original-arrow]:w-[1.5em]! [&_.original-arrow]:h-[1.15em]! [&_img]:w-[1.15em]! [&_img]:[transform:translate(-50%,-50%)_rotate(90deg)]!">
      <Arrow file="vector12.svg" />
    </span>
  );
}

export default function PublicNewsList() {
  const { articles, items, loading, error } = usePublicNews();
  const latest = articles.slice(0, 4);
  const media = items.flatMap((item) => {
    if (
      item.placement !== "MEDIA" ||
      !item.title ||
      (item.mediaKind !== "AUDIO" && item.mediaKind !== "VIDEO")
    )
      return [];
    const href = externalUrl(item.mediaUrl);
    return href ? [{ item, href }] : [];
  });

  return (
    <>
      <section className="relative" aria-label="Latest news and open calls">
        {loading ? (
          <p role="status">Loading news…</p>
        ) : (
          <>
            {!error && !latest.length && !media.length && (
              <p>No published news yet.</p>
            )}
            <div className="mt-[calc(51*var(--u))] mr-[calc(80*var(--u))] mb-0 ml-[calc(77*var(--u))] [@media(max-width:768px)]:mx-[24px] [@media(max-width:768px)]:mt-0">
              {latest.map((article, index) => {
                const href = newsHref(article.slug)!;
                const image = mediaUrl(article.imageUrl);
                const isFeature =
                  !!image && (index === 0 || article.placement === "FEATURED");
                const cover = image && (
                  <img
                    className={
                      isFeature
                        ? "w-[calc(1177*var(--u))] h-[calc(507*var(--u))] object-cover rounded-t-[calc(25*var(--u))] [@media(max-width:768px)]:w-full [@media(max-width:768px)]:h-auto [@media(max-width:768px)]:aspect-[1177/507] [@media(max-width:768px)]:rounded-t-[18px]"
                        : "w-full h-[calc(330*var(--u))] object-cover rounded-t-[calc(24*var(--u))] [@media(max-width:768px)]:h-auto [@media(max-width:768px)]:aspect-[766/330] [@media(max-width:768px)]:rounded-t-[18px]"
                    }
                    src={image}
                    alt={article.imageAlt || ""}
                  />
                );
                return (
                  <article
                    className={isFeature ? feature : row}
                    key={article.id}
                  >
                    {cover && isFeature ? (
                      <Link
                        href={href}
                        tabIndex={-1}
                        aria-hidden="true"
                        className={`col-span-full row-start-1 block w-fit [@media(max-width:768px)]:w-full ${index === 0 ? mobileHeroOverlap : ""}`}
                      >
                        {cover}
                      </Link>
                    ) : (
                      cover
                    )}
                    <div
                      className={`flex min-w-0 flex-col items-start [overflow-wrap:anywhere] ${!image ? "col-span-full" : ""} ${isFeature ? featureCopy : rowCopy}`}
                    >
                      <div className="flex gap-[calc(7*var(--u))] text-[length:calc(16*var(--u))] leading-[calc(20*var(--u))] [@media(min-width:769px)_and_(max-width:1100px)]:text-[12px] [@media(min-width:769px)_and_(max-width:1100px)]:leading-[1.3] [@media(max-width:768px)]:gap-[8px] [@media(max-width:768px)]:text-[14px] [@media(max-width:768px)]:leading-[19px]">
                        <span
                          className="w-[calc(18*var(--u))] h-[calc(18*var(--u))] bg-brand-blue [@media(max-width:768px)]:w-[16px] [@media(max-width:768px)]:h-[16px]"
                          aria-hidden="true"
                        />
                        <div>
                          <strong>{categoryLabel(article.category)}</strong>
                          <time
                            className="block"
                            dateTime={article.publishedAt || undefined}
                          >
                            {displayDate(article.publishedAt)}
                          </time>
                        </div>
                      </div>
                      <h2
                        className={`text-[length:calc(40*var(--u)-2px)] leading-[1.25] font-bold mb-[calc(26*var(--u))]! [@media(max-width:768px)]:text-[26px] [@media(max-width:768px)]:leading-[1.2] [@media(max-width:768px)]:my-[22px]! [@media(max-width:768px)]:max-w-none ${isFeature ? "mt-[calc(30*var(--u))]!" : "mt-[calc(25*var(--u))]!"} ${index === 0 ? "max-w-[calc(760*var(--u))]" : !isFeature && index === 1 ? "max-w-[calc(650*var(--u))]" : ""} ${!isFeature && index === latest.length - 1 ? "[@media(min-width:1101px)]:max-w-[calc(800*var(--u))]" : ""}`}
                      >
                        <Link
                          className="after:absolute after:inset-0"
                          href={href}
                        >
                          {article.title}
                        </Link>
                      </h2>
                      <p className={copyText}>
                        {article.shortDescription}{" "}
                        {article.emphasis && (
                          <strong>{article.emphasis}</strong>
                        )}
                      </p>
                      <Link
                        className={`relative ${readMore} ${isFeature ? "pt-[calc(28*var(--u))]" : "pt-[calc(12*var(--u))]"}`}
                        href={href}
                      >
                        Read more
                        <NewsArrow />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
            {error && <p role="alert">{error}</p>}
          </>
        )}
      </section>
      {media.length > 0 && (
        <section
          aria-label="Audio & Video"
          className="relative mx-6 border-t border-[#ccc] py-10 min-[769px]:mx-[calc(80*var(--u))] min-[769px]:py-[calc(60*var(--u))]"
        >
          <h2 className="mb-8! text-[clamp(28px,3vw,56px)] font-bold leading-tight">
            Audio &amp; Video
          </h2>
          <div
            className={
              media.length > 2
                ? "grid gap-8 sm:grid-cols-2 lg:grid-cols-3"
                : "grid gap-8 sm:grid-cols-2"
            }
          >
            {media.map(({ item, href }) => {
              const cover = mediaUrl(item.imageUrl);
              const image = cover || mediaUrl(item.heroUrl);
              return (
                <a
                  key={item.id}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex min-w-0 flex-col gap-4 [overflow-wrap:anywhere]"
                >
                  {image && (
                    <img
                      src={image}
                      alt={(cover ? item.imageAlt : item.heroAlt) || ""}
                      className="aspect-[766/330] w-full rounded-t-[18px] object-cover"
                    />
                  )}
                  <span className="flex items-center justify-between gap-3 font-bold uppercase">
                    {item.mediaKind === "AUDIO" ? "Audio" : "Video"}
                    <NewsArrow />
                  </span>
                  <h3 className="text-[clamp(22px,2vw,36px)] leading-tight font-bold transition-colors group-hover:text-brand-blue">
                    {item.title}
                  </h3>
                  <p className={copyText}>{item.shortDescription}</p>
                </a>
              );
            })}
          </div>
        </section>
      )}
    </>
  );
}

"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Arrow } from "@/components/ui";
import { useEffect, useRef, useState } from "react";
import { nav } from "@/data/navigation";
const labelClass = "relative inline-block group-[:is(:hover,:active,:focus-visible)]:text-brand-blue";
const currentMarker = "before:absolute before:left-1/2 before:top-[calc(3*var(--u))] before:size-[calc(8*var(--u))] before:-translate-x-1/2 before:rounded-[calc(2*var(--u))] before:bg-brand-blue";

function HomeLogo({ inMenu, onClick }: { inMenu?: boolean; onClick?: () => void }) {
  return (
    <Link
      href="/#home"
      aria-label="EKE home"
      onClick={onClick}
      className={`flex items-center gap-[calc(9.7*var(--u))] w-[calc(164*var(--u))] h-[calc(58*var(--u))] ${inMenu ? "menu-logo" : "[@media(max-width:700px)]:origin-left [@media(max-width:700px)]:scale-[.62]"}`}
    >
      <img className="w-[calc(62.14*var(--u))] h-[calc(57.45*var(--u))]" src="/assets/eke-logo-symbol.svg" alt="" />
      <span className="relative w-[calc(92.12*var(--u))] h-[calc(58*var(--u))]">
        <img className="absolute left-0 top-[calc(10.58*var(--u))] w-[calc(92.12*var(--u))] h-[calc(33.19*var(--u))]" src="/assets/eke-logo-wordmark.svg" alt="EKE" />
        <img className="absolute left-[calc(22.94*var(--u))] top-[calc(49.23*var(--u))] w-[calc(46.23*var(--u))] h-[calc(8.77*var(--u))]" src="/assets/eke-logo-bitola.svg" alt="Bitola" />
      </span>
    </Link>
  );
}

export default function Header() {
  const pathname = usePathname();
  const isCurrentPage = (href: string) => {
    const path = href.split("#")[0];
    return path === "/"
      ? pathname === "/"
      : pathname === path || Boolean(pathname?.startsWith(`${path}/`));
  };
  const dialog = useRef<HTMLDialogElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [hideInitialCloseOutline, setHideInitialCloseOutline] = useState(false);
  const previousOverflow = useRef("");
  useEffect(() => () => {
    document.body.style.overflow = previousOverflow.current;
  }, []);
  const close = () => {
    dialog.current?.close();
    setIsOpen(false);
    document.body.style.overflow = previousOverflow.current;
  };
  return (
    <>
      <Link href="#main" className="fixed z-100 top-[calc(-100*var(--u))] left-[calc(24*var(--u))] bg-white p-[calc(15*var(--u))] focus:top-[calc(12*var(--u))]">
        Skip to content
      </Link>
      <header className={[
        "header fixed z-50 flex items-center top-[calc(27*var(--u))] left-[calc(50*var(--u))] w-[calc(1818*var(--u))] h-[calc(95*var(--u))]",
        "rounded-[calc(16*var(--u))] bg-white/60 backdrop-blur-[14px] px-[calc(30*var(--u))] py-[calc(18*var(--u))]",
        "[@media(max-width:700px)]:top-4 [@media(max-width:700px)]:inset-x-2 [@media(max-width:700px)]:w-auto [@media(max-width:700px)]:h-15",
        "[@media(max-width:700px)]:rounded-lg [@media(max-width:700px)]:backdrop-blur-[20px] [@media(max-width:700px)]:px-3.5 [@media(max-width:700px)]:py-2",
      ].join(" ")}>
        <HomeLogo />
        <nav aria-label="Main navigation" className={[
          "absolute left-[calc(1196*var(--u))] top-1/2 -translate-y-1/2 flex items-center gap-[calc(26*var(--u))] [@media(max-width:700px)]:hidden",
          "[font-family:var(--font-google-flex)] text-[length:calc(20*var(--u)-2px)] font-semibold uppercase leading-[calc(50*var(--u))]",
        ].join(" ")}>
          {(["About", "Projects"] as const).map((label) => {
            const href = "/" + label.toLowerCase();
            const current = isCurrentPage(href);
            return (
              <Link key={href} className={label === "Projects" ? "group min-[701px]:ml-[calc(10*var(--u))]" : "group"} href={href} aria-current={current ? "page" : undefined}>
                <span className={current ? `${labelClass} ${currentMarker}` : labelClass}>{label}</span>
              </Link>
            );
          })}
          <Link
            className="group flex items-center justify-between gap-[calc(16*var(--u))] bg-brand-navy text-white aria-[current=page]:text-brand-blue rounded-[calc(8*var(--u))] px-[calc(19*var(--u))] w-[calc(238*var(--u))] h-[calc(53*var(--u))] ml-[calc(4*var(--u))] min-[701px]:ml-[calc(10*var(--u))]"
            href="/opportunities"
            aria-current={isCurrentPage("/opportunities") ? "page" : undefined}
          >
            <span className={labelClass}>Opportunities</span> <Arrow file="vector13.svg" kind="nav" />
          </Link>
        </nav>
        <button
          className="menu-toggle"
          aria-label="Open navigation menu"
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          aria-controls="navigation-menu"
          onClick={(event) => {
            previousOverflow.current = document.body.style.overflow;
            setHideInitialCloseOutline(event.detail > 0);
            dialog.current?.showModal();
            setIsOpen(true);
            document.body.style.overflow = "hidden";
          }}
        >
          <span />
          <span />
        </button>
      </header>
      <dialog
        ref={dialog}
        id="navigation-menu"
        className="menu-dialog"
        aria-label="Navigation menu"
        onClose={() => {
          setIsOpen(false);
          document.body.style.overflow = previousOverflow.current;
        }}
        onClick={(e) => {
          if (e.target === dialog.current) close();
        }}
      >
        <div className="menu-inner">
          <HomeLogo inMenu onClick={close} />
          <button
            autoFocus
            className="menu-close"
            data-hide-initial-outline={hideInitialCloseOutline || undefined}
            onBlur={() => setHideInitialCloseOutline(false)}
            onClick={close}
            aria-label="Close navigation menu"
          >
            <span>Close</span>{" "}
            <img src="/assets/menu-close.svg" alt="" width={28} height={28} />
          </button>
          <div className="menu-features">
            <Link href="/news" className="menu-feature" onClick={close} aria-current={isCurrentPage("/news") ? "page" : undefined}>
              <img src="/assets/menu-news.png" alt="" />
              <div>
                <h2>News</h2>
                <p>
                  Stay up to date with EKE’s latest projects, stories, open
                  calls, and resources. Explore the ideas, experiences, and
                  practical knowledge shaping our work across communities.
                </p>
              </div>
            </Link>
            <Link href="/training" className="menu-feature" onClick={close} aria-current={isCurrentPage("/training") ? "page" : undefined}>
              <img src="/assets/menu-training.png" alt="" />
              <div>
                <h2>Training</h2>
                <p>
                  Discover learning experiences designed to turn knowledge into
                  practice and respond to real-world needs, from digital
                  literacy and inclusion to environmental education and
                  wellbeing.
                </p>
              </div>
            </Link>
          </div>
          <nav className="mobile-nav" aria-label="Mobile navigation">
            {nav.filter((item) => item.label !== "Home").map((item) => (
              <Link key={item.label} href={item.href} onClick={close} aria-current={isCurrentPage(item.href) ? "page" : undefined}>
                <span className="nav-label">{item.label}</span>
              </Link>
            ))}
          </nav>
          <div className="menu-aside">
            <Link className="menu-contact" href="/contact" onClick={close} aria-current={isCurrentPage("/contact") ? "page" : undefined}>
              Contact
            </Link>
            <div className="menu-social-icons">
              <a href="https://www.facebook.com/EKEBitola" aria-label="EKE on Facebook">
                <picture>
                  <source media="(max-width: 700px)" srcSet="/assets/menu-fb-mobile.svg" />
                  <img src="/assets/menu-fb.svg" alt="" width={35} height={34} />
                </picture>
              </a>
              <a href="https://www.instagram.com/eke.bitola/" aria-label="EKE on Instagram">
                <picture>
                  <source media="(max-width: 700px)" srcSet="/assets/menu-ig-mobile.svg" />
                  <img src="/assets/menu-ig.svg" alt="" width={34} height={34} />
                </picture>
              </a>
              <a
                href="https://www.linkedin.com/company/european-cultural-epicenter-bitola/"
                aria-label="EKE on LinkedIn"
              >
                <picture>
                  <source media="(max-width: 700px)" srcSet="/assets/menu-linkedin-mobile.svg" />
                  <img src="/assets/menu-linkedin.svg" alt="" width={34} height={34} />
                </picture>
              </a>
              <span title="X destination not supplied">
                <picture>
                  <source media="(max-width: 700px)" srcSet="/assets/menu-x-mobile.svg" />
                  <img src="/assets/menu-x.svg" alt="X" width={34} height={34} />
                </picture>
              </span>
              <span title="YouTube destination not supplied">
                <picture>
                  <source media="(max-width: 700px)" srcSet="/assets/menu-yt-mobile.svg" />
                  <img src="/assets/menu-yt.svg" alt="YouTube" width={46} height={34} />
                </picture>
              </span>
            </div>
          </div>
          <p className="menu-tagline">Engage.Empower.<br />Transform.</p>
        </div>
      </dialog>
    </>
  );
}

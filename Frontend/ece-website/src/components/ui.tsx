import type { ReactNode } from "react";
import Link from "next/link";
import { twMerge } from "tailwind-merge";

const arrowSizes = {
  button: "w-[calc(32.5775*var(--u))] h-[calc(24.4331*var(--u))]",
  impact: "w-[calc(56.5775*var(--u))] h-[calc(42.4331*var(--u))]",
  service: "w-[calc(44*var(--u))] h-[calc(33*var(--u))]",
  nav: "w-[calc(19.1716*var(--u))] h-[calc(14.3787*var(--u))]",
};

export function Arrow({
  file = "vector11.svg",
  kind = "button",
  down = false,
  compact = false,
}: {
  file?: string;
  kind?: keyof typeof arrowSizes;
  down?: boolean;
  compact?: boolean;
}) {
  const size = compact
    ? "w-[1.5em] h-[1.15em]"
    : down
      ? "w-[calc(24.4331*var(--u))] h-[calc(32.5775*var(--u))]"
      : arrowSizes[kind];
  const transform = compact
    ? "w-[1.15em] [transform:translate(-50%,-50%)_rotate(90deg)]"
    : down
      ? "[transform:translate(-50%,-50%)_rotate(180deg)_scale(var(--s))]"
      : "[transform:translate(-50%,-50%)_rotate(90deg)_scale(var(--s))]";
  return (
    <span
      className={`original-arrow arrow-${kind} ${down ? "arrow-down" : ""} relative inline-block shrink-0 ${size}`}
      aria-hidden="true"
    >
      <img
        className={`absolute left-1/2 top-1/2 max-w-none origin-center ${transform}`}
        src={"/assets/" + file}
        alt=""
      />
    </span>
  );
}

export const buttonSizes = {
  standard: [
    "inline-flex items-center justify-between flex-none gap-[calc(12*var(--u))] w-[calc(360*var(--u))] max-w-full",
    "h-[max(44px,calc(76*var(--u)))] min-h-[max(44px,calc(76*var(--u)))] py-[calc(8*var(--u))] px-[calc(20*var(--u))]",
    "text-[length:calc(20*var(--u))] leading-[1.3] whitespace-normal text-left",
    "[@media(max-width:700px)]:w-full [@media(max-width:700px)]:h-14 [@media(max-width:700px)]:min-h-14",
    "[@media(max-width:700px)]:py-2 [@media(max-width:700px)]:px-[14px] [@media(max-width:700px)]:gap-2.5 [@media(max-width:700px)]:text-[14px]",
  ].join(" "),
  compact:
    "w-fit min-h-[clamp(44px,3.9vw,75px)] py-[.55em] px-[1.15em] gap-[.7em] text-[length:clamp(14px,1.15vw,22px)] leading-[1.25] whitespace-nowrap [@media(max-width:700px)]:w-full [@media(max-width:700px)]:whitespace-normal",
};

export function Button({
  children,
  href,
  light = false,
  outline = false,
  download = false,
  newTab = false,
  compact = false,
  className,
}: {
  children: ReactNode;
  href: string;
  light?: boolean;
  outline?: boolean;
  download?: boolean;
  newTab?: boolean;
  compact?: boolean;
  className?: string;
}) {
  const file = download
    ? "vector10.svg"
    : light
      ? outline
        ? "vector4.svg"
        : "vector5.svg"
      : outline
        ? "vector12.svg"
        : "vector11.svg";
  const appearance = light
    ? outline
      ? "bg-transparent border-surface text-surface"
      : "bg-surface border-surface text-brand-navy"
    : outline
      ? "bg-transparent border-brand-navy text-brand-navy"
      : "bg-brand-navy border-brand-navy text-surface";
  return (
    <Link
      href={href}
      target={newTab ? "_blank" : undefined}
      rel={newTab ? "noopener noreferrer" : undefined}
      className={twMerge(
        "button inline-flex items-center border-[length:calc(1*var(--u))] border-solid rounded-[calc(8*var(--u))] font-bold uppercase",
        appearance,
        compact ? buttonSizes.compact : buttonSizes.standard,
        compact && "[@media(max-width:700px)]:justify-between",
        "[@media(max-width:700px)]:max-w-full [@media(max-width:700px)]:text-left",
        "hover:bg-brand-blue hover:border-brand-blue hover:text-brand-navy active:bg-brand-blue active:border-brand-blue active:text-brand-navy focus-visible:bg-brand-blue focus-visible:border-brand-blue focus-visible:text-brand-navy",
        "[&:is(:hover,:active,:focus-visible)_img]:[filter:brightness(0)_saturate(100%)_invert(16%)_sepia(23%)_saturate(1979%)_hue-rotate(191deg)_brightness(94%)_contrast(94%)]",
        className,
      )}
    >
      {children}
      <Arrow file={file} down={download} compact={compact} />
    </Link>
  );
}

export function Stripe({
  className,
  accentClassName,
}: {
  className?: string;
  accentClassName?: string;
}) {
  return (
    <div
      className={twMerge(
        "stripe relative z-[2] flex h-[calc(23*var(--u))]",
        className,
      )}
      aria-hidden="true"
    >
      <span
        className={twMerge(
          "w-[calc(311*var(--u))] bg-brand-turquoise [@media(max-width:700px)]:w-1/4",
          accentClassName,
        )}
      />
      <span className="flex-1 bg-brand-blue" />
    </div>
  );
}
export function Divider({ file = "line21.svg" }: { file?: string }) {
  return (
    <img
      className="original-divider absolute h-auto max-w-none pointer-events-none [transform:translateY(calc(-1*var(--u)))] opacity-50"
      src={"/assets/" + file}
      alt=""
      aria-hidden="true"
    />
  );
}

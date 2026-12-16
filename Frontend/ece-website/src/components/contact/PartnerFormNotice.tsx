"use client";
import { buttonSizes } from "@/components/ui";
import { twMerge } from "tailwind-merge";
import { useState } from "react";

export default function PartnerFormNotice() {
  const [visible, setVisible] = useState(false);
  return (
    <>
      <button
        type="button"
        className={twMerge(
          buttonSizes.standard,
          "rounded-[calc(7*var(--u))] uppercase font-bold text-[length:calc(16*var(--u))] leading-[1.3] border",
          "border-[#ffffffb3] bg-transparent text-surface [&:is(:hover,:active,:focus-visible)]:bg-brand-blue",
          "[&:is(:hover,:active,:focus-visible)]:text-brand-navy! [&:is(:hover,:active,:focus-visible)]:border-brand-blue",
          "[@media(max-width:1100px)]:text-[12px] [@media(max-width:768px)]:text-[14px]",
          "[@media(max-width:768px)]:rounded-[6px]",
          "[@media(max-width:700px)]:justify-self-center",
        )}
        aria-describedby={visible ? "partner-form-notice" : undefined}
        onClick={() => setVisible(true)}
      >
        Fill in partner information form
      </button>
      {visible && (
        <p
          id="partner-form-notice"
          role="status"
          className="focus-visible:[outline:2px_solid_var(--color-brand-turquoise)] focus-visible:[outline-offset:4px] text-brand-turquoise text-[length:calc(max(12px,_calc(18*var(--u)))_-_var(--mobile-paragraph-reduction,0px))] leading-[1.4] [@media(max-width:768px)]:text-[length:calc(13px_-_var(--mobile-paragraph-reduction,0px))]"
        >
          The partner information form is not available in this preview.
        </p>
      )}
    </>
  );
}

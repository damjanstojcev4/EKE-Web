"use client";
import { buttonSizes } from "@/components/ui";
import { twMerge } from "tailwind-merge";
export default function PartnerInformationButton() {
  return (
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
      onClick={() => {
        const form = document.getElementById("contact-enquiry");
        const partner = form?.querySelector<HTMLInputElement>(
          'input[name="partner_opportunity"][value="partner"]',
        );
        if (!form || !partner) return;
        partner.checked = true;
        form.focus({ preventScroll: true });
        form.scrollIntoView();
      }}
    >
      Partner Information
    </button>
  );
}

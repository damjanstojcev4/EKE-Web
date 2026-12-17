import { nav } from "@/data/navigation";
import Link from "next/link";
import ContentBlock from "@/components/ContentBlock";
import { siteContent } from "@/content/site-content";
import { Divider } from "../ui";
import CopyrightYear from "./CopyrightYear";

const initialCopyrightYear = new Date().getFullYear();

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-left">
        <nav aria-label="Footer navigation">
          {nav.map((n) => (
            <Link key={n.label} href={n.href}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="social">
          <Divider file="line14.svg" />
          <strong>Social</strong>
          <div className="social-icons">
            <a
              href="https://www.facebook.com/EKEBitola"
              aria-label="EKE on Facebook"
            >
              <img src="/assets/menu-fb-mobile.svg" alt="" width={34} height={34} />
            </a>
            <a
              href="https://www.instagram.com/eke.bitola/"
              aria-label="EKE on Instagram"
            >
              <img src="/assets/menu-ig-mobile.svg" alt="" width={34} height={34} />
            </a>
            <a
              href="https://www.linkedin.com/company/european-cultural-epicenter-bitola/"
              aria-label="EKE on LinkedIn"
            >
              <img src="/assets/menu-linkedin-mobile.svg" alt="" width={34} height={34} />
            </a>
            <span title="X destination not supplied">
              <img src="/assets/menu-x-mobile.svg" alt="X" width={34} height={34} />
            </span>
            <span title="YouTube destination not supplied">
              <img src="/assets/menu-yt-mobile.svg" alt="YouTube" width={49} height={34} />
            </span>
          </div>
          <Divider file="line13.svg" />
        </div>
        <div className="address">
          <strong>Address</strong>
          <a href="https://www.google.com/maps/search/?api=1&query=Belgradska+27,+7000+Bitola,+North+Macedonia">
            Belgradska 27, 7000 Bitola, North Macedonia
          </a>
        </div>
        <p className="footer-association">
          Association for Non-formal Education EUROPEAN
          <br />
          CULTURAL EPICENTER Bitola (EKE Bitola)
        </p>
        <ContentBlock block={siteContent.registration} className="registration" />
      </div>
      <div className="footer-right">
        <h2>ENGAGE. EMPOWER. TRANSFORM.</h2>
        <p className="footer-legal">
          <Link className="footer-privacy" href="/privacy-policy">Privacy Policy</Link>
          <br />
          © <CopyrightYear initialYear={initialCopyrightYear} /> EKE Bitola. All Rights Reserved.
          <br />
          Created by <a href="https://damar.work/">Damar Digital Studio</a>
        </p>
      </div>
    </footer>
  );
}

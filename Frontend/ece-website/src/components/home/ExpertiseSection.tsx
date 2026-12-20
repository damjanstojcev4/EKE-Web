import Image from "next/image";
import ContentBlock from "@/components/ContentBlock";
import { siteContent } from "@/content/site-content";
import { Button } from "../ui";
const areas = [
  [
    "youthHeading",
    "youthBody",
    "vocation-training.webp",
    "Two participants doing push-ups outdoors",
  ],
  [
    "digitalHeading",
    "digitalBody",
    "sport-PE.webp",
    "A participant in a red sports jersey flashing peace signs outdoors",
  ],
  [
    "womenHeading",
    "womenBody",
    "adult-education.webp",
    "A person wearing safety gear and using a power tool at a woodworking bench",
  ],
  [
    "prisonHeading",
    "prisonBody",
    "youth-education.webp",
    "Seated audience members smiling and laughing at an event",
  ],
] as const;
export default function ExpertiseSection() {
  return (
    <section className="expertise" id="expertise">
      <div className="expertise-intro">
        <ContentBlock block={siteContent.expertiseLabel} />
        <ContentBlock block={siteContent.expertiseHeading} as="h2" />
        <ContentBlock block={siteContent.expertiseIntro} />
      </div>
      <div className="expertise-grid">
        {areas.map(([title, body, img, alt]) => (
          <article className="expertise-card" key={title}>
            <div className="expertise-image">
              <Image
                src={"/assets/" + img}
                alt={alt}
                fill
                sizes="(max-width:640px) 100vw,(max-width:1100px) 50vw,25vw"
              />
            </div>
            <div className="expertise-copy">
              <ContentBlock block={siteContent[title]} as="h3" />
              <ContentBlock block={siteContent[body]} />
            </div>
          </article>
        ))}
      </div>
      <div className="actions expertise-actions">
        <Button light outline href={"/projects"}>
          Related projects
        </Button>
        <Button light href="/training">
          Training Opportunities
        </Button>
      </div>
    </section>
  );
}

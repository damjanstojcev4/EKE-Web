import { BreadcrumbStructuredData } from "@/components/SeoStructuredData";
import ProjectRoute from "@/components/project-details/ProjectRoute";
import manifest from "@/content/route-manifest.json";
import { mediaUrl } from "@/lib/api/client";
import { exportedProjects } from "@/lib/project-seo";
import { createMetadata, seoPages, summarize } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const project = exportedProjects.find((item) => item.slug === slug);
  const path = `/projects/${slug}`;
  if (!project)
    return createMetadata({ ...seoPages.projects, path, noindex: true });
  return createMetadata({
    path,
    title: project.title,
    description: summarize(project.summary) || project.title,
    managedImage: mediaUrl(project.image),
    imageAlt: mediaUrl(project.image) ? project.imageAlt ?? undefined : undefined,
    fallbackImage: seoPages.projects.image,
  });
}

export const dynamicParams = false;

export function generateStaticParams() {
  return manifest.projects.map((slug) => ({ slug }));
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const project = exportedProjects.find((item) => item.slug === slug);
  return (
    <>
      {project && (
        <BreadcrumbStructuredData
          page="projects"
          detail={{ title: project.title, path: `/projects/${slug}` }}
        />
      )}
      <ProjectRoute />
    </>
  );
}

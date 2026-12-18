import snapshot from "@/content/project-seo.json";
import manifest from "@/content/route-manifest.json";

type ProjectSeo = {
  slug: string;
  title: string;
  summary: string;
  image?: string | null;
  imageAlt?: string | null;
  modifiedAt?: string;
};

export const exportedProjects = (snapshot as ProjectSeo[]).filter(
  (project) => manifest.projects.includes(project.slug),
);

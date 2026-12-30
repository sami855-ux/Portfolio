import type { Project } from "@/types/api"

export const HOME_PROJECT_LIMIT = 6

export const slugify = (text: string) =>
  text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 60)
    .replace(/^-+|-+$/g, "")

export const projectPath = (project: Project) => `/projects/${project.slug || project.id}`

export const projectUrl = (project: Project) => `${window.location.origin}${projectPath(project)}`

export const linkOf = (url?: string) => (url && url.trim() !== "" && url.trim() !== "#" ? url.trim() : undefined)

export const homeProjects = (projects: Project[]) => {
  const featured = projects.filter((project) => project.featured)
  return (featured.length > 0 ? featured : projects).slice(0, HOME_PROJECT_LIMIT)
}

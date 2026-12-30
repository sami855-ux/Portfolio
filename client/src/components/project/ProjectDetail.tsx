import { CaseStudy } from "@/components/project/CaseStudy"
import { ProjectGallery } from "@/components/project/ProjectGallery"
import { ProjectLinks } from "@/components/project/ProjectLinks"
import { getProjectImages } from "@/lib/projectImages"
import type { Project } from "@/types/api"

export function ProjectDetail({ project }: { project: Project }) {
  const images = getProjectImages(project)

  return (
    <article className="w-full min-w-0 space-y-8 sm:space-y-10">
      <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
        <div className="min-w-0 max-w-3xl space-y-3">
          {project.category && (
            <p className="text-[11px] font-medium uppercase tracking-wider text-emerald-400">{project.category}</p>
          )}
          <h1 className="font-outfit break-words text-3xl font-bold tracking-tight text-white sm:text-5xl">
            {project.title}
          </h1>
          <p className="whitespace-pre-line break-words text-sm leading-relaxed text-zinc-400 sm:text-base">
            {project.description}
          </p>
        </div>
        <ProjectLinks project={project} />
      </header>

      {images.length > 0 && (
        <ProjectGallery title={project.title} images={images} coverPosition={project.image_position} />
      )}

      <CaseStudy project={project} />
    </article>
  )
}

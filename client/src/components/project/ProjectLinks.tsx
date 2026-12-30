import { ArrowUpRight, Github } from "lucide-react"

import { linkOf } from "@/lib/projects"
import type { Project } from "@/types/api"

export function ProjectLinks({ project }: { project: Project }) {
  const github = linkOf(project.github)
  const live = linkOf(project.live)
  if (!github && !live) return null

  return (
    <div className="flex shrink-0 items-center gap-2 pt-0.5 sm:pt-1">
      {github && (
        <a
          href={github}
          target="_blank"
          rel="noopener noreferrer"
          title="Source code"
          aria-label="Source code"
          className="flex size-9 items-center justify-center rounded-full bg-white/[0.06] text-zinc-300 transition-all hover:bg-white/[0.14] hover:text-white active:scale-95 sm:size-10"
        >
          <Github className="size-4" />
        </a>
      )}
      {live && (
        <a
          href={live}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold uppercase tracking-wider text-zinc-950 shadow-lg transition-all hover:scale-[1.02] hover:bg-zinc-200 active:scale-95 sm:px-5 sm:py-2.5"
        >
          Live Demo <ArrowUpRight className="size-3.5" />
        </a>
      )}
    </div>
  )
}

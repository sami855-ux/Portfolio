import { useEffect } from "react"
import { Link, useParams } from "react-router-dom"
import { ArrowLeft, ArrowRight } from "lucide-react"

import { Footer } from "@/components/Footer"
import Header from "@/components/Header"
import { ProjectDetail } from "@/components/project/ProjectDetail"
import { Skeleton } from "@/components/ui/skeleton"
import { usePageTitle } from "@/hooks/usePageTitle"
import { useProjectsQuery } from "@/hooks/usePortfolioQueries"
import { projectPath } from "@/lib/projects"

export default function ProjectPage() {
  const { slug } = useParams<{ slug: string }>()
  const { data: projects = [], isLoading } = useProjectsQuery()
  const index = projects.findIndex((project) => project.slug === slug || project.id === slug)
  const project = projects[index]
  const next = projects.length > 1 ? projects[(index + 1) % projects.length] : undefined

  usePageTitle(project?.title ?? "Projects")

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" })
  }, [slug])

  return (
    <>
      <Header />
      <main className="mx-auto min-h-screen w-full max-w-5xl px-4 pb-12 pt-28 text-white sm:px-6 sm:pt-36 lg:px-8">
        <Link
          to="/projects"
          className="mb-8 inline-flex items-center gap-2 text-sm text-zinc-400 transition-colors hover:text-white"
        >
          <ArrowLeft className="size-4" /> All projects
        </Link>

        {isLoading ? (
          <div role="status" aria-label="Loading" className="space-y-6">
            <Skeleton className="h-10 w-2/3 bg-white/10" />
            <Skeleton className="h-5 w-full max-w-2xl bg-white/10" />
            <Skeleton className="aspect-[16/10] w-full rounded-2xl bg-white/10" />
          </div>
        ) : project ? (
          <>
            <ProjectDetail key={project.id} project={project} />
            {next && (
              <Link
                to={projectPath(next)}
                className="group mt-16 flex items-center justify-between gap-6 border-t border-white/[0.08] pt-8"
              >
                <span className="min-w-0">
                  <span className="block text-xs text-zinc-500">Next project</span>
                  <span className="font-outfit mt-1 block truncate text-xl font-semibold transition-colors group-hover:text-emerald-300 sm:text-2xl">
                    {next.title}
                  </span>
                </span>
                <ArrowRight className="size-5 shrink-0 text-zinc-500 transition-transform group-hover:translate-x-1 group-hover:text-white" />
              </Link>
            )}
          </>
        ) : (
          <div className="py-20 text-center">
            <h1 className="font-outfit text-2xl font-semibold">Project not found</h1>
            <p className="mt-2 text-sm text-zinc-400">The link may have changed, or this project is no longer public.</p>
          </div>
        )}
      </main>
      <Footer />
    </>
  )
}

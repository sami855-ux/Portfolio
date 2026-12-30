import { useState, useMemo, useEffect } from "react"
import { Link } from "react-router-dom"
import { motion } from "framer-motion"
import { ArrowRight, Search, Sparkles } from "lucide-react"
import Header from "@/components/Header"
import { Footer } from "@/components/Footer"
import { CaseStudy } from "@/components/project/CaseStudy"
import { ProjectGallery } from "@/components/project/ProjectGallery"
import { ProjectLinks } from "@/components/project/ProjectLinks"
import { Skeleton } from "@/components/ui/skeleton"
import { usePageTitle } from "@/hooks/usePageTitle"
import { useProjectsQuery } from "@/hooks/usePortfolioQueries"
import { projectPath } from "@/lib/projects"
import type { Project } from "@/types/api"
import { parseProjectImages } from "./Projects"

const NO_PROJECTS: Project[] = []

export function MainProjects() {
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("All")
  const { data: allProjects = NO_PROJECTS, isLoading, isError, refetch } = useProjectsQuery()

  usePageTitle("Projects")

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [])

  // Extract unique categories for iOS segmented switcher
  const categories = useMemo(() => {
    const set = new Set<string>()
    allProjects.forEach((p) => {
      (p.tags ?? []).forEach((t) => set.add(t))
    })
    return ["All", ...Array.from(set).slice(0, 5)]
  }, [allProjects])

  // Filter projects by search query and category
  const filteredProjects = useMemo(() => {
    return allProjects.filter((p) => {
      const matchesSearch =
        searchQuery.trim() === "" ||
        p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.tags ?? []).some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()))

      const matchesCategory =
        selectedCategory === "All" || (p.tags ?? []).includes(selectedCategory)

      return matchesSearch && matchesCategory
    })
  }, [allProjects, searchQuery, selectedCategory])

  return (
    <>
      <Header />
      <div className="min-h-screen text-white py-20 sm:py-32 px-4 sm:px-6 lg:px-8 bg-transparent relative overflow-x-clip w-full">
        {/* Apple iOS ambient blurred aura */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[90vw] max-w-[650px] h-[350px] bg-emerald-500/[0.04] rounded-full blur-[140px] pointer-events-none -z-10" />

        <div className="max-w-5xl mx-auto pt-6 sm:pt-12 w-full min-w-0">
          {/* iOS Large Title Header */}
          <div className="mb-10 sm:mb-14 space-y-3">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono font-semibold tracking-wider uppercase text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full">
                App Store &amp; Engineering Archive
              </span>
            </div>
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white font-outfit break-words">
              Projects.
            </h1>
            <p className="text-sm sm:text-base text-zinc-400 font-normal max-w-xl leading-relaxed">
              Engineered web applications, cross-platform mobile products, and scalable cloud solutions built with modern technology stacks.
            </p>
          </div>

          {/* iOS Search Bar & Segmented Pill Switcher */}
          <div className="mb-10 sm:mb-12 space-y-4">
            {/* iOS Spotlight Search Bar */}
            <div className="relative w-full max-w-md">
              <Search className="absolute z-10 left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search projects, technologies..."
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white/[0.05] hover:bg-white/[0.07] focus:bg-white/[0.08] text-white text-xs sm:text-sm placeholder:text-zinc-500 border-0 focus:ring-1 focus:ring-emerald-400/50 transition-all outline-none backdrop-blur-md"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-zinc-500 hover:text-white"
                >
                  Clear
                </button>
              )}
            </div>

            {/* iOS Segmented Control (No Scroll, Responsive Wrap) */}
            {categories.length > 2 && (
              <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-full bg-transparent border-0 max-w-full">
                {categories.map((cat) => {
                  const isActive = selectedCategory === cat
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`relative px-3 sm:px-4 py-1.5 rounded-full text-xs font-medium transition-all duration-300 cursor-pointer ${
                        isActive ? "text-zinc-950 font-semibold" : "text-zinc-400 hover:text-white"
                      }`}
                    >
                      {isActive && (
                        <motion.div
                          layoutId="activeProjectCategory"
                          className="absolute inset-0 rounded-full bg-white shadow-md shadow-white/10"
                          transition={{ type: "spring", stiffness: 400, damping: 30 }}
                        />
                      )}
                      <span className="relative z-10">{cat}</span>
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {isError && (
            <div className="mb-8 p-4 rounded-2xl bg-amber-500/10 text-amber-300 text-sm flex items-center justify-between">
              <span>Notice: Displaying cached portfolio projects catalog.</span>
              <button
                onClick={() => refetch()}
                className="px-3.5 py-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 text-xs rounded-full transition-all cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {/* Apple Editorial Project Showcase (Card-Free with Hairline Dividers) */}
          {isLoading ? (
            <div className="divide-y divide-white/[0.08] border-t border-white/[0.08]">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="py-12 sm:py-16 space-y-5">
                  <div className="flex justify-between items-center">
                    <Skeleton className="h-8 w-1/3 bg-white/10 rounded-xl" />
                    <Skeleton className="h-8 w-24 bg-white/10 rounded-full" />
                  </div>
                  <Skeleton className="h-44 sm:h-56 max-w-xl w-full rounded-2xl bg-white/10" />
                  <Skeleton className="h-4 w-2/3 bg-white/10 rounded-lg" />
                </div>
              ))}
            </div>
          ) : filteredProjects.length === 0 ? (
            <div className="text-center py-20 p-8 rounded-3xl bg-white/[0.02]">
              <Sparkles className="w-8 h-8 text-zinc-500 mx-auto mb-3" />
              <h3 className="text-lg font-semibold text-white">No projects found</h3>
              <p className="text-xs text-zinc-400 mt-1">Try adjusting your search query or category filter.</p>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.08] border-t border-white/[0.08]">
              {filteredProjects.map((project, index) => (
                <motion.article
                  key={project.id}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-60px" }}
                  transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                  className="py-12 sm:py-20 first:pt-6 space-y-6 sm:space-y-8 w-full min-w-0"
                >
                  <div className="space-y-3 w-full min-w-0">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4">
                      <div className="space-y-1.5 min-w-0 max-w-2xl">
                        <span className="text-[11px] font-mono font-medium text-emerald-400 tracking-wider uppercase">
                          Case Study #{String(index + 1).padStart(2, "0")}
                        </span>
                        <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white tracking-tight font-outfit break-words">
                          <Link to={projectPath(project)} className="transition-colors hover:text-emerald-300">
                            {project.title}
                          </Link>
                        </h2>
                      </div>
                      <ProjectLinks project={project} />
                    </div>

                    <p className="text-sm sm:text-base text-zinc-400 leading-relaxed font-normal max-w-3xl break-words">
                      {project.description}
                    </p>
                    <Link
                      to={projectPath(project)}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-400 transition-colors hover:text-emerald-300"
                    >
                      Open project page <ArrowRight className="size-4" />
                    </Link>
                  </div>

                  <div className="max-w-xl">
                    <ProjectGallery
                      title={project.title}
                      images={parseProjectImages(project)}
                      coverPosition={project.image_position}
                      stageClassName="sm:h-[260px] md:h-[280px]"
                    />
                  </div>

                  <CaseStudy project={project} />
                </motion.article>
              ))}
            </div>
          )}
        </div>
      </div>

      <Footer />
    </>
  )
}

export default MainProjects

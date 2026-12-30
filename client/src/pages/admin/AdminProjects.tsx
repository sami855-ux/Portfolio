import { useState } from "react"
import { Link } from "react-router-dom"
import { useQueryClient } from "@tanstack/react-query"
import { ArrowUpRight, FolderGit2, Github, Image as ImageIcon, Images, Plus, Search, Star, Trash2 } from "lucide-react"

import { ConfirmDelete, EmptyState, IconButton, PageHeader, PageLoader, Segmented } from "@/components/admin/kit"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { QUERY_KEYS, useProjectsQuery } from "@/hooks/usePortfolioQueries"
import { deleteRecord } from "@/lib/adminRecords"
import { CENTER_POSITION, getProjectImages } from "@/lib/projectImages"
import type { Project } from "@/types/api"

const linkOf = (url?: string) => (url && url !== "#" ? url : undefined)

const categoryOf = (project: Project) => project.category?.trim() || "Full Stack"

const iconLink =
  "relative z-10 inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"

export default function AdminProjects() {
  const queryClient = useQueryClient()
  const { data: projects = [], isLoading } = useProjectsQuery()
  const [search, setSearch] = useState("")
  const [category, setCategory] = useState("All")
  const [deleting, setDeleting] = useState<Project | null>(null)

  if (isLoading) return <PageLoader />

  const categories = Array.from(new Set(projects.map(categoryOf)))
  const query = search.trim().toLowerCase()
  const visible = projects.filter(
    (project) =>
      (category === "All" || categoryOf(project) === category) &&
      [project.title, project.description, ...(project.tags ?? [])].some((text) => text.toLowerCase().includes(query))
  )

  const remove = async () => {
    await deleteRecord("projects", deleting?.id, projects)
    queryClient.setQueryData<Project[]>(QUERY_KEYS.projects, (current) =>
      current?.filter((project) => project.id !== deleting?.id)
    )
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.projects })
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Projects"
        description="Everything in your portfolio, newest first."
        actions={
          <Button asChild>
            <Link to="/admin/projects/new">
              <Plus /> New project
            </Link>
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search projects"
            aria-label="Search projects"
            className="pl-9"
          />
        </div>
        {categories.length > 1 && (
          <Segmented
            label="Filter by category"
            value={category}
            onChange={setCategory}
            options={["All", ...categories].map((name) => ({
              value: name,
              label: name,
              count: name === "All" ? projects.length : projects.filter((project) => categoryOf(project) === name).length,
            }))}
          />
        )}
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={FolderGit2}
          title={projects.length === 0 ? "No projects yet" : "No projects match"}
          description={projects.length === 0 ? "Add your first project to get started." : "Try another search or category."}
        />
      ) : (
        <ul className="divide-y border-y">
          {visible.map((project) => {
            const images = getProjectImages(project)
            const editPath = `/admin/projects/edit/${project.id}`
            const github = linkOf(project.github)
            const live = linkOf(project.live)
            const tags = project.tags ?? []

            return (
              <li key={project.id} className="group relative flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:gap-5">
                <div className="flex aspect-video w-full shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted text-muted-foreground sm:w-44">
                  {images[0] ? (
                    <img
                      src={images[0]}
                      alt=""
                      loading="lazy"
                      style={{ objectPosition: project.image_position || CENTER_POSITION }}
                      className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <ImageIcon className="size-6" />
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <h2 className="truncate text-sm font-semibold">
                      <Link to={editPath} className="after:absolute after:inset-0">
                        {project.title}
                      </Link>
                    </h2>
                    {project.featured && (
                      <Star aria-label="Featured" className="size-3.5 shrink-0 fill-amber-400 text-amber-400" />
                    )}
                  </div>
                  <p className="line-clamp-2 text-[13px] leading-relaxed text-muted-foreground">{project.description}</p>
                  {tags.length > 0 && <p className="truncate text-xs text-muted-foreground">{tags.join(", ")}</p>}
                </div>

                <div className="flex shrink-0 items-center gap-0.5">
                  <Link
                    to={`${editPath}?tab=media`}
                    className="relative z-10 mr-auto inline-flex h-8 items-center gap-2 rounded-md text-[13px] text-muted-foreground transition-colors hover:text-foreground sm:mr-2 sm:px-2"
                  >
                    <Images className="size-4" />
                    {images.length === 0 ? "Add photos" : images.length === 1 ? "1 photo" : `Order ${images.length} photos`}
                  </Link>
                  {github && (
                    <a href={github} target="_blank" rel="noreferrer" title="Source code" aria-label="Source code" className={iconLink}>
                      <Github className="size-4" />
                    </a>
                  )}
                  {live && (
                    <a href={live} target="_blank" rel="noreferrer" title="Live site" aria-label="Live site" className={iconLink}>
                      <ArrowUpRight className="size-4" />
                    </a>
                  )}
                  <IconButton
                    label={`Delete ${project.title}`}
                    icon={Trash2}
                    danger
                    onClick={() => setDeleting(project)}
                    className="relative z-10"
                  />
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <ConfirmDelete
        noun="project"
        name={deleting?.title}
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
      />
    </div>
  )
}

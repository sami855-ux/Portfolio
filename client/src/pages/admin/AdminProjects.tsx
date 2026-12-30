import { useState } from "react"
import { Link } from "react-router-dom"
import { arrayMove } from "@dnd-kit/sortable"
import { useQueryClient } from "@tanstack/react-query"
import { ArrowUpRight, Eye, FolderGit2, Github, Image as ImageIcon, Images, Plus, Search, Star, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { CopyLink } from "@/components/admin/CopyLink"
import { ConfirmDelete, EmptyState, IconButton, PageHeader, PageLoader, Segmented, StatusDot } from "@/components/admin/kit"
import { DragGrip, SortableGrid } from "@/components/admin/SortableGrid"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { QUERY_KEYS, useAdminProjectsQuery } from "@/hooks/usePortfolioQueries"
import { deleteRecord, errorMessage, saveProjectOrder } from "@/lib/adminRecords"
import { CENTER_POSITION, getProjectImages } from "@/lib/projectImages"
import { HOME_PROJECT_LIMIT, linkOf, projectPath, projectUrl } from "@/lib/projects"
import { cn } from "@/lib/utils"
import type { Project } from "@/types/api"

const categoryOf = (project: Project) => project.category?.trim() || "Full Stack"

const iconLink =
  "inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"

export default function AdminProjects() {
  const queryClient = useQueryClient()
  const { data: projects = [], isLoading } = useAdminProjectsQuery()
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

  const sortable = visible.length === projects.length

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminProjects }),
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.projects }),
    ])

  const reorder = async (from: number, to: number) => {
    const next = arrayMove(projects, from, to)
    queryClient.setQueryData(QUERY_KEYS.adminProjects, next)
    try {
      await saveProjectOrder(next)
      toast.success("Order saved")
    } catch (error) {
      toast.error(errorMessage(error, "Could not save the order"))
    }
    await refresh()
  }

  const remove = async () => {
    await deleteRecord("projects", deleting?.id, projects)
    queryClient.setQueryData<Project[]>(QUERY_KEYS.adminProjects, (current) =>
      current?.filter((project) => project.id !== deleting?.id)
    )
    await refresh()
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Projects"
        description={`Drag to set the order on your site. The first ${HOME_PROJECT_LIMIT} featured projects show on the home page.`}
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
        <>
          {sortable ? (
            <SortableGrid
              items={projects}
              layout="list"
              getId={(project) => project.id ?? project.title}
              getLabel={(project) => project.title}
              onMove={reorder}
              className="-mx-3 divide-y border-y"
            >
              {(project, _index, handle) => (
                <ProjectRow
                  project={project}
                  grip={<DragGrip handle={handle} className="relative z-10 -ml-1.5" />}
                  onDelete={() => setDeleting(project)}
                />
              )}
            </SortableGrid>
          ) : (
            <>
              <p className="text-xs text-muted-foreground">Clear the search and filter to change the order.</p>
              <ul className="-mx-3 divide-y border-y">
                {visible.map((project) => (
                  <li key={project.id}>
                    <ProjectRow project={project} onDelete={() => setDeleting(project)} />
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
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

interface ProjectRowProps {
  project: Project
  grip?: React.ReactNode
  onDelete: () => void
}

function ProjectRow({ project, grip, onDelete }: ProjectRowProps) {
  const images = getProjectImages(project)
  const editPath = `/admin/projects/edit/${project.id}`
  const published = project.is_published !== false
  const github = linkOf(project.github)
  const live = linkOf(project.live)
  const tags = project.tags ?? []

  return (
    <article className="group relative flex items-start gap-3 px-3 py-5 sm:items-center">
      {grip}
      <div className="flex min-w-0 flex-1 flex-col gap-4 sm:flex-row sm:items-center sm:gap-5">
        <div className="flex aspect-video w-full shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted text-muted-foreground sm:w-40">
          {images[0] ? (
            <img
              src={images[0]}
              alt=""
              loading="lazy"
              draggable={false}
              style={{ objectPosition: project.image_position || CENTER_POSITION }}
              className={cn(
                "size-full object-cover transition-transform duration-500 group-hover:scale-105",
                !published && "opacity-50"
              )}
            />
          ) : (
            <ImageIcon className="size-6" />
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex items-center gap-2">
            <h2 className="truncate text-sm font-semibold">
              <Link to={editPath} draggable={false} className="after:absolute after:inset-0">
                {project.title}
              </Link>
            </h2>
            {project.featured && (
              <Star aria-label="Featured" className="size-3.5 shrink-0 fill-amber-400 text-amber-400" />
            )}
            {!published && <StatusDot active={false} label="Draft" />}
          </div>
          <p className="line-clamp-2 text-[13px] leading-relaxed text-muted-foreground">{project.description}</p>
          {tags.length > 0 && <p className="truncate text-xs text-muted-foreground">{tags.join(", ")}</p>}
        </div>

        <div className="relative z-10 flex shrink-0 items-center gap-0.5">
          <Link
            to={`${editPath}?tab=media`}
            className="mr-auto inline-flex h-8 items-center gap-2 rounded-md text-[13px] text-muted-foreground transition-colors hover:text-foreground sm:mr-1 sm:px-2"
          >
            <Images className="size-4" />
            {images.length === 0 ? "Add photos" : images.length === 1 ? "1 photo" : `Order ${images.length} photos`}
          </Link>
          {published ? (
            <>
              <a href={projectPath(project)} target="_blank" rel="noreferrer" title="Open page" aria-label="Open page" className={iconLink}>
                <Eye className="size-4" />
              </a>
              <CopyLink iconOnly url={projectUrl(project)} label={`Copy link to ${project.title}`} />
            </>
          ) : (
            <Link to={`${editPath}?preview=1`} title="Preview draft" aria-label="Preview draft" className={iconLink}>
              <Eye className="size-4" />
            </Link>
          )}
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
          <IconButton label={`Delete ${project.title}`} icon={Trash2} danger onClick={onDelete} />
        </div>
      </div>
    </article>
  )
}

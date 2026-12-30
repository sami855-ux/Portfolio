import { useEffect, useRef, useState } from "react"
import { useNavigate, useParams, useSearchParams } from "react-router-dom"
import { useQueryClient } from "@tanstack/react-query"
import { ArrowRight, X } from "lucide-react"
import { toast } from "sonner"

import { Field, NativeSelect, PageLoader, Panel, SaveButton, SwitchRow } from "@/components/admin/kit"
import { BulletListEditor } from "@/components/admin/project/BulletListEditor"
import { CoverPosition } from "@/components/admin/project/CoverPosition"
import { PhotoOrganizer } from "@/components/admin/project/PhotoOrganizer"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { QUERY_KEYS, useProjectsQuery } from "@/hooks/usePortfolioQueries"
import { errorMessage, saveRecord } from "@/lib/adminRecords"
import { CENTER_POSITION, clearBrowserImages, getProjectImages } from "@/lib/projectImages"
import { cn } from "@/lib/utils"
import type { Project } from "@/types/api"

const CATEGORIES = ["Full Stack", "Frontend", "Backend", "Mobile", "AI / ML", "Cloud / DevOps", "Open Source"]

const SUGGESTED_TAGS = [
  "React",
  "Golang",
  "Next.js",
  "TypeScript",
  "Node.js",
  "Tailwind CSS",
  "PostgreSQL",
  "MongoDB",
  "Docker",
  "Supabase",
  "NestJS",
  "Python",
  "FastAPI",
  "GraphQL",
  "Redis",
  "Vue.js",
  "React Native",
  "Laravel",
]

const TABS = [
  { id: "general", label: "Details" },
  { id: "media", label: "Photos" },
  { id: "casestudy", label: "Case study" },
  { id: "architecture", label: "Architecture" },
] as const

type TabId = (typeof TABS)[number]["id"]

const EMPTY_PROJECT: Project = {
  title: "",
  description: "",
  tags: [],
  github: "",
  live: "",
  image: "",
  images: [],
  image_position: CENTER_POSITION,
  category: "Full Stack",
  featured: true,
  features: [],
  challenges: [],
  solutions: [],
  architecture: "",
  results: "",
}

const toList = (value: unknown): string[] => {
  if (Array.isArray(value)) return value.map(String)
  if (typeof value === "string") return value.split("\n").map((line) => line.trim()).filter(Boolean)
  return []
}

const trimList = (value?: string[]) => (value ?? []).map((item) => item.trim()).filter(Boolean)

const toDraft = (project: Project): Project => {
  const images = getProjectImages(project)
  return {
    ...EMPTY_PROJECT,
    ...project,
    images,
    image: images[0] ?? "",
    image_position: project.image_position || CENTER_POSITION,
    tags: toList(project.tags),
    features: toList(project.features),
    challenges: toList(project.challenges),
    solutions: toList(project.solutions),
  }
}

const toPayload = (draft: Project): Partial<Project> => ({
  title: draft.title.trim(),
  description: draft.description.trim(),
  category: draft.category,
  featured: draft.featured,
  tags: draft.tags,
  github: draft.github?.trim() ?? "",
  live: draft.live?.trim() ?? "",
  image: draft.images?.[0] ?? "",
  images: draft.images ?? [],
  image_position: draft.image_position,
  features: trimList(draft.features),
  challenges: trimList(draft.challenges),
  solutions: trimList(draft.solutions),
  architecture: draft.architecture?.trim() ?? "",
  results: draft.results?.trim() ?? "",
})

const isSame = (a: Project, b: Project) => JSON.stringify(toPayload(a)) === JSON.stringify(toPayload(b))

export default function AdminProjectForm() {
  const { id } = useParams<{ id?: string }>()
  const navigate = useNavigate()
  const { data: projects } = useProjectsQuery()
  const source = id ? projects?.find((project) => project.id === id) : EMPTY_PROJECT
  const missing = Boolean(id && projects && !source)

  useEffect(() => {
    if (!missing) return
    toast.error("Project not found")
    navigate("/admin/projects", { replace: true })
  }, [missing, navigate])

  if (!source) return <PageLoader />
  return <ProjectEditor key={id ?? "new"} source={source} projects={projects ?? []} />
}

function ProjectEditor({ source, projects }: { source: Project; projects: Project[] }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [searchParams, setSearchParams] = useSearchParams()
  const [initial] = useState(() => toDraft(source))
  const [draft, setDraft] = useState(initial)
  const [saving, setSaving] = useState(false)
  const [tagInput, setTagInput] = useState("")
  const positions = useRef<Record<string, string>>({
    [initial.image ?? ""]: initial.image_position ?? CENTER_POSITION,
  })

  const isEditing = Boolean(source.id)
  const dirty = !isSame(draft, initial)
  const images = draft.images ?? []
  const coverPosition = draft.image_position ?? CENTER_POSITION
  const requestedTab = searchParams.get("tab")
  const tab: TabId = TABS.find((item) => item.id === requestedTab)?.id ?? "general"
  const nextTab = TABS[TABS.findIndex((item) => item.id === tab) + 1]
  const nodes = trimList((draft.architecture ?? "").split(/->|→/))

  const counts: Partial<Record<TabId, number>> = {
    media: images.length,
    casestudy: [draft.features, draft.challenges, draft.solutions].flatMap(trimList).length,
  }

  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty])

  const update = (changes: Partial<Project>) => setDraft((current) => ({ ...current, ...changes }))

  const openTab = (next: TabId) => setSearchParams({ tab: next }, { replace: true })

  const updateImages = (change: (images: string[]) => string[]) =>
    setDraft((current) => {
      const next = change(current.images ?? [])
      const cover = next[0] ?? ""
      return {
        ...current,
        images: next,
        image: cover,
        image_position: positions.current[cover] ?? CENTER_POSITION,
      }
    })

  const updateCoverPosition = (position: string) => {
    positions.current[images[0]] = position
    update({ image_position: position })
  }

  const toggleTag = (tag: string) =>
    setDraft((current) => ({
      ...current,
      tags: current.tags.includes(tag) ? current.tags.filter((item) => item !== tag) : [...current.tags, tag],
    }))

  const addTag = () => {
    const tag = tagInput.trim()
    if (tag && !draft.tags.includes(tag)) toggleTag(tag)
    setTagInput("")
  }

  const save = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!draft.title.trim() || !draft.description.trim()) {
      openTab("general")
      toast.error("Add a title and a description first")
      return
    }

    setSaving(true)
    try {
      const saved = await saveRecord<Project>("projects", source.id, toPayload(draft), projects)
      if (saved.id) clearBrowserImages(saved.id)
      queryClient.setQueryData<Project[]>(QUERY_KEYS.projects, (current = []) =>
        current.some((project) => project.id === saved.id)
          ? current.map((project) => (project.id === saved.id ? saved : project))
          : [saved, ...current]
      )
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.projects })
      toast.success(isEditing ? "Changes saved" : "Project published")
      navigate("/admin/projects")
    } catch (error) {
      toast.error(errorMessage(error, "Could not save this project"))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={save} noValidate className="space-y-8">
      <div className="sticky -top-6 z-20 -mx-4 -mt-6 border-b bg-background px-4 pt-5 sm:-mx-6 sm:px-6 lg:-top-8 lg:-mx-8 lg:-mt-8 lg:px-8 lg:pt-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="min-w-0 truncate text-xl font-semibold tracking-tight">
            {draft.title.trim() || (isEditing ? "Untitled project" : "New project")}
          </h1>
          <div className="flex shrink-0 items-center gap-2">
            {dirty && (
              <span className="mr-auto inline-flex items-center gap-2 text-xs text-muted-foreground sm:mr-2">
                <span className="size-1.5 rounded-full bg-amber-400" /> Unsaved changes
              </span>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => navigate("/admin/projects")}
              className="cursor-pointer"
            >
              Cancel
            </Button>
            <SaveButton size="sm" saving={saving} disabled={isEditing && !dirty}>
              {isEditing ? "Save changes" : "Publish project"}
            </SaveButton>
          </div>
        </div>

        <div role="tablist" aria-label="Project sections" className="mt-4 flex gap-5 overflow-x-auto">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => openTab(item.id)}
              className={cn(
                "-mb-px inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 border-b-2 border-transparent text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground",
                tab === item.id && "border-emerald-400 text-foreground"
              )}
            >
              {item.label}
              {Boolean(counts[item.id]) && (
                <span className="rounded bg-secondary px-1.5 text-xs tabular-nums leading-5 text-muted-foreground">
                  {counts[item.id]}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div key={tab} className="space-y-8">
        {tab === "general" && (
          <>
            <Panel title="Overview">
              <Field label="Title" required>
                <Input
                  value={draft.title}
                  maxLength={160}
                  onChange={(event) => update({ title: event.target.value })}
                  placeholder="Learning Management System"
                />
              </Field>
              <Field label="Description" required hint="Shown on the project card and at the top of the case study.">
                <Textarea
                  rows={4}
                  value={draft.description}
                  onChange={(event) => update({ description: event.target.value })}
                  placeholder="What it does, who it is for and the problem it solves"
                />
              </Field>
              <div className="grid gap-5 sm:grid-cols-2 sm:items-end">
                <Field label="Category">
                  <NativeSelect value={draft.category} onChange={(event) => update({ category: event.target.value })}>
                    {Array.from(new Set([...CATEGORIES, draft.category ?? ""])).filter(Boolean).map((category) => (
                      <option key={category}>{category}</option>
                    ))}
                  </NativeSelect>
                </Field>
                <SwitchRow
                  label="Featured"
                  description="Mark this as one of your best projects"
                  checked={Boolean(draft.featured)}
                  onCheckedChange={(featured) => update({ featured })}
                />
              </div>
            </Panel>

            <Panel title="Links" bodyClassName="grid gap-5 space-y-0 sm:grid-cols-2">
              <Field label="Live site">
                <Input
                  value={draft.live}
                  onChange={(event) => update({ live: event.target.value })}
                  placeholder="https://example.com"
                />
              </Field>
              <Field label="GitHub repository">
                <Input
                  value={draft.github}
                  onChange={(event) => update({ github: event.target.value })}
                  placeholder="https://github.com/user/repo"
                />
              </Field>
            </Panel>

            <Panel title="Tech stack" description="The first few tags appear on the project card.">
              {draft.tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {draft.tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex h-7 items-center gap-1 rounded-md border bg-secondary pl-2.5 pr-1 text-[13px]"
                    >
                      {tag}
                      <button
                        type="button"
                        aria-label={`Remove ${tag}`}
                        onClick={() => toggleTag(tag)}
                        className="inline-flex size-5 cursor-pointer items-center justify-center rounded text-muted-foreground hover:text-red-400"
                      >
                        <X className="size-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <div className="flex gap-2">
                <Input
                  value={tagInput}
                  aria-label="Add a technology"
                  onChange={(event) => setTagInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key !== "Enter") return
                    event.preventDefault()
                    addTag()
                  }}
                  placeholder="Add a technology"
                />
                <Button type="button" variant="outline" onClick={addTag} disabled={!tagInput.trim()} className="cursor-pointer">
                  Add
                </Button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTED_TAGS.filter((tag) => !draft.tags.includes(tag)).map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className="h-7 cursor-pointer rounded-md border border-dashed px-2.5 text-xs text-muted-foreground transition-colors hover:border-white/25 hover:text-foreground"
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </Panel>
          </>
        )}

        {tab === "media" && (
          <>
            <PhotoOrganizer images={images} coverPosition={coverPosition} onChange={updateImages} />
            {images.length > 0 && (
              <CoverPosition
                image={images[0]}
                title={draft.title}
                position={coverPosition}
                onChange={updateCoverPosition}
              />
            )}
          </>
        )}

        {tab === "casestudy" && (
          <>
            <BulletListEditor
              title="Key features"
              description="What the product can do."
              itemLabel="Feature"
              placeholder="Real-time sync across devices"
              items={draft.features ?? []}
              onChange={(features) => update({ features })}
            />
            <BulletListEditor
              title="Challenges"
              description="The hard problems you ran into."
              itemLabel="Challenge"
              placeholder="Keeping thousands of socket connections stable"
              items={draft.challenges ?? []}
              onChange={(challenges) => update({ challenges })}
            />
            <BulletListEditor
              title="Solutions"
              description="How you solved them."
              itemLabel="Solution"
              placeholder="Moved session state into Redis"
              items={draft.solutions ?? []}
              onChange={(solutions) => update({ solutions })}
            />
          </>
        )}

        {tab === "architecture" && (
          <Panel title="Architecture and results">
            <Field label="System flow" hint="Separate each part with an arrow, like React -> Node.js -> PostgreSQL.">
              <Textarea
                rows={3}
                value={draft.architecture}
                onChange={(event) => update({ architecture: event.target.value })}
                placeholder="React -> Node.js -> PostgreSQL"
              />
            </Field>
            {nodes.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {nodes.map((node, index) => (
                  <span key={`${node}-${index}`} className="inline-flex items-center gap-2 text-[13px]">
                    {index > 0 && <ArrowRight className="size-3.5 text-muted-foreground" />}
                    <span className="rounded-md bg-secondary px-2.5 py-1">{node}</span>
                  </span>
                ))}
              </div>
            )}
            <Field label="Results" hint="A measurable outcome works best.">
              <Input
                value={draft.results}
                onChange={(event) => update({ results: event.target.value })}
                placeholder="10k monthly users with 99.9% uptime"
              />
            </Field>
          </Panel>
        )}

      </div>

      {nextTab && (
        <div className="flex justify-end">
          <Button type="button" variant="ghost" size="sm" onClick={() => openTab(nextTab.id)} className="cursor-pointer">
            Next: {nextTab.label} <ArrowRight />
          </Button>
        </div>
      )}
    </form>
  )
}

import { useState } from "react"
import { arrayMove } from "@dnd-kit/sortable"
import { useQueryClient } from "@tanstack/react-query"
import {
  Briefcase,
  Code,
  GraduationCap,
  Milestone,
  Pencil,
  Plus,
  Rocket,
  Trash2,
  TreePine,
  User,
  Users,
  type LucideIcon,
} from "lucide-react"
import { toast } from "sonner"

import { ConfirmDelete, EmptyState, Field, FormSheet, IconButton, PageHeader, PageLoader } from "@/components/admin/kit"
import { DragGrip, SortableGrid } from "@/components/admin/SortableGrid"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { QUERY_KEYS, useJourneyQuery } from "@/hooks/usePortfolioQueries"
import { deleteRecord, errorMessage, saveOrder, saveRecord } from "@/lib/adminRecords"
import { cn } from "@/lib/utils"
import type { JourneyItem } from "@/types/api"

const ICONS: { name: string; label: string; icon: LucideIcon }[] = [
  { name: "Briefcase", icon: Briefcase, label: "Work" },
  { name: "GraduationCap", icon: GraduationCap, label: "Education" },
  { name: "Code", icon: Code, label: "Tech" },
  { name: "Rocket", icon: Rocket, label: "Launch" },
  { name: "User", icon: User, label: "Personal" },
  { name: "Users", icon: Users, label: "Team" },
  { name: "TreePine", icon: TreePine, label: "Philosophy" },
]

const iconFor = (name?: string) => ICONS.find((item) => item.name === name)?.icon ?? User

export default function AdminJourney() {
  const queryClient = useQueryClient()
  const { data: items = [], isLoading } = useJourneyQuery()
  const [editing, setEditing] = useState<JourneyItem | null>(null)
  const [deleting, setDeleting] = useState<JourneyItem | null>(null)
  const [saving, setSaving] = useState(false)

  const refresh = () => queryClient.invalidateQueries({ queryKey: QUERY_KEYS.journey })
  const update = (changes: Partial<JourneyItem>) => setEditing((current) => current && { ...current, ...changes })

  const reorder = async (from: number, to: number) => {
    const next = arrayMove(items, from, to).map((item, index) => ({
      ...item,
      display_order: index + 1,
      side: index % 2 === 0 ? "right" : "left",
    }))
    queryClient.setQueryData(QUERY_KEYS.journey, next)
    try {
      await saveOrder<JourneyItem>("journey_timeline", items, next, ["display_order", "side"])
      toast.success("Order saved")
    } catch (error) {
      toast.error(errorMessage(error, "Could not save the order"))
    }
    await refresh()
  }

  const save = async () => {
    if (!editing) return
    setSaving(true)
    try {
      await saveRecord<JourneyItem>(
        "journey_timeline",
        editing.id,
        {
          title: editing.title,
          description: editing.description,
          date_range: editing.date_range,
          icon_name: editing.icon_name,
          side: editing.side,
          color: editing.color,
          display_order: editing.display_order || items.length + 1,
        },
        items
      )
      await refresh()
      setEditing(null)
      toast.success("Milestone saved")
    } catch (error) {
      toast.error(errorMessage(error, "Could not save this milestone"))
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    await deleteRecord("journey_timeline", deleting?.id, items)
    await refresh()
  }

  if (isLoading) return <PageLoader />

  return (
    <div className="space-y-6">
      <PageHeader
        title="Journey"
        description="Your career timeline. Drag to change the order."
        actions={
          <Button
            onClick={() =>
              setEditing({ title: "", description: "", date_range: "", icon_name: "Briefcase", side: "left" })
            }
            className="cursor-pointer"
          >
            <Plus /> New milestone
          </Button>
        }
      />

      {items.length === 0 ? (
        <EmptyState icon={Milestone} title="No milestones yet" />
      ) : (
        <SortableGrid
          items={items}
          layout="list"
          getId={(item) => item.id ?? item.title}
          getLabel={(item) => item.title}
          onMove={reorder}
          className="-mx-3 divide-y border-y"
        >
          {(item, index, handle) => {
            const Icon = iconFor(item.icon_name)
            return (
              <article className="flex items-start gap-3 px-3 py-4">
                <DragGrip handle={handle} className="-ml-1.5" />
                <span className="hidden w-5 shrink-0 pt-1.5 text-right text-xs tabular-nums text-muted-foreground sm:block">
                  {index + 1}
                </span>
                <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                  <Icon className="size-4" />
                </span>
                <div className="min-w-0 flex-1 space-y-1 py-1">
                  <div className="flex flex-wrap items-baseline gap-x-3">
                    <h2 className="text-sm font-semibold">{item.title}</h2>
                    {item.date_range && <span className="text-xs text-muted-foreground">{item.date_range}</span>}
                  </div>
                  <p className="line-clamp-2 text-[13px] leading-relaxed text-muted-foreground">{item.description}</p>
                </div>
                <div className="flex shrink-0">
                  <IconButton label={`Edit ${item.title}`} icon={Pencil} onClick={() => setEditing(item)} />
                  <IconButton label={`Delete ${item.title}`} icon={Trash2} danger onClick={() => setDeleting(item)} />
                </div>
              </article>
            )
          }}
        </SortableGrid>
      )}

      <FormSheet
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?.id ? "Edit milestone" : "New milestone"}
        submitLabel="Save milestone"
        saving={saving}
        onSubmit={save}
      >
        {editing && (
          <>
            <Field label="Title" required>
              <Input
                required
                value={editing.title}
                onChange={(event) => update({ title: event.target.value })}
                placeholder="Full stack developer"
              />
            </Field>
            <Field label="Dates">
              <Input
                value={editing.date_range ?? ""}
                onChange={(event) => update({ date_range: event.target.value })}
                placeholder="2023 to present"
              />
            </Field>
            <Field label="Icon" group>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {ICONS.map(({ name, label, icon: Icon }) => (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={editing.icon_name === name}
                    onClick={() => update({ icon_name: name })}
                    className={cn(
                      "flex cursor-pointer flex-col items-center gap-1.5 rounded-md py-2.5 text-xs text-muted-foreground transition-colors hover:text-foreground",
                      editing.icon_name === name && "bg-accent text-foreground"
                    )}
                  >
                    <Icon className="size-4" />
                    {label}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Description" required>
              <Textarea
                required
                rows={6}
                value={editing.description}
                onChange={(event) => update({ description: event.target.value })}
              />
            </Field>
          </>
        )}
      </FormSheet>

      <ConfirmDelete
        noun="milestone"
        name={deleting?.title}
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
      />
    </div>
  )
}

import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { Cpu, Pencil, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"

import {
  ConfirmDelete,
  EmptyState,
  Field,
  FormSheet,
  IconButton,
  NativeSelect,
  PageHeader,
  PageLoader,
  Panel,
  Segmented,
} from "@/components/admin/kit"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { QUERY_KEYS, useSkillsQuery } from "@/hooks/usePortfolioQueries"
import { deleteRecord, errorMessage, saveRecord } from "@/lib/adminRecords"
import { SKILL_ICON_SUGGESTIONS, detectIconName, renderSkillIcon } from "@/lib/skillIcons"
import { cn } from "@/lib/utils"
import type { Skill } from "@/types/api"

const CATEGORIES = ["Frontend", "Backend", "Database", "Mobile", "Tools"]
const GENERIC_ICONS = ["SiReact", "SiCode"]

const resolveIcon = (skill: Skill) =>
  skill.icon_name && !GENERIC_ICONS.includes(skill.icon_name) ? skill.icon_name : detectIconName(skill.name)

export default function AdminSkills() {
  const queryClient = useQueryClient()
  const { data: skills = [], isLoading } = useSkillsQuery()
  const [category, setCategory] = useState("All")
  const [editing, setEditing] = useState<Skill | null>(null)
  const [deleting, setDeleting] = useState<Skill | null>(null)
  const [saving, setSaving] = useState(false)

  const groups = Array.from(new Set([...CATEGORIES, ...skills.map((skill) => skill.category)]))
    .filter((name) => category === "All" || name === category)
    .map((name) => ({ name, skills: skills.filter((skill) => skill.category === name) }))
    .filter((group) => group.skills.length > 0)
  const refresh = () => queryClient.invalidateQueries({ queryKey: QUERY_KEYS.skills })
  const update = (changes: Partial<Skill>) => setEditing((current) => current && { ...current, ...changes })

  const rename = (name: string) => {
    const detected = detectIconName(name)
    update({ name, icon_name: detected !== "SiCode" ? detected : editing?.icon_name || detected })
  }

  const save = async () => {
    if (!editing) return
    setSaving(true)
    try {
      await saveRecord<Skill>(
        "skills",
        editing.id,
        {
          name: editing.name.trim(),
          category: editing.category,
          icon_name: resolveIcon(editing),
          proficiency: editing.proficiency || 90,
          display_order: editing.display_order ?? skills.length + 1,
        },
        skills
      )
      await refresh()
      setEditing(null)
      toast.success("Skill saved")
    } catch (error) {
      toast.error(errorMessage(error, "Could not save this skill"))
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    await deleteRecord("skills", deleting?.id, skills)
    await refresh()
  }

  if (isLoading) return <PageLoader />

  return (
    <div className="space-y-6">
      <PageHeader
        title="Skills"
        description="The tools and languages listed on your site."
        actions={
          <Button
            onClick={() => setEditing({ name: "", category: category === "All" ? "Frontend" : category, icon_name: "" })}
            className="cursor-pointer"
          >
            <Plus /> New skill
          </Button>
        }
      />

      <Segmented
        label="Filter by category"
        value={category}
        onChange={setCategory}
        options={["All", ...CATEGORIES].map((name) => ({
          value: name,
          label: name,
          count: name === "All" ? skills.length : skills.filter((skill) => skill.category === name).length,
        }))}
      />

      {groups.length === 0 ? (
        <EmptyState icon={Cpu} title="No skills here yet" />
      ) : (
        <div className="space-y-8">
          {groups.map((group) => (
            <Panel key={group.name} title={group.name}>
              <ul className="grid gap-x-8 gap-y-1 sm:grid-cols-2 xl:grid-cols-3">
                {group.skills.map((skill) => (
                  <li key={skill.id} className="flex items-center gap-3 py-1">
                    <span className="flex size-6 shrink-0 items-center justify-center">
                      {renderSkillIcon(skill.icon_name, skill.name, 18)}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{skill.name}</span>
                    <span className="flex shrink-0">
                      <IconButton label={`Edit ${skill.name}`} icon={Pencil} onClick={() => setEditing(skill)} />
                      <IconButton label={`Delete ${skill.name}`} icon={Trash2} danger onClick={() => setDeleting(skill)} />
                    </span>
                  </li>
                ))}
              </ul>
            </Panel>
          ))}
        </div>
      )}

      <FormSheet
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?.id ? "Edit skill" : "New skill"}
        submitLabel="Save skill"
        saving={saving}
        onSubmit={save}
      >
        {editing && (
          <>
            <Field label="Name" required>
              <Input required value={editing.name} onChange={(event) => rename(event.target.value)} placeholder="Docker" />
            </Field>
            <Field label="Category">
              <NativeSelect value={editing.category} onChange={(event) => update({ category: event.target.value })}>
                {CATEGORIES.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Icon" hint="Picked from the name. Choose another below or type a Simple Icons key.">
              <div className="flex items-center gap-2">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted">
                  {renderSkillIcon(editing.icon_name, editing.name, 18)}
                </span>
                <Input
                  value={editing.icon_name}
                  onChange={(event) => update({ icon_name: event.target.value })}
                  placeholder="SiDocker"
                />
              </div>
            </Field>
            <div className="grid max-h-56 grid-cols-2 gap-1.5 overflow-y-auto sm:grid-cols-3">
              {SKILL_ICON_SUGGESTIONS.map((preset) => (
                <button
                  key={preset.icon_name}
                  type="button"
                  aria-pressed={editing.icon_name === preset.icon_name}
                  onClick={() => update({ icon_name: preset.icon_name })}
                  className={cn(
                    "flex h-8 cursor-pointer items-center gap-2 rounded-md px-2 text-xs text-muted-foreground transition-colors hover:text-foreground",
                    editing.icon_name === preset.icon_name && "bg-accent text-foreground"
                  )}
                >
                  {renderSkillIcon(preset.icon_name, preset.label, 14)}
                  <span className="truncate">{preset.label}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </FormSheet>

      <ConfirmDelete
        noun="skill"
        name={deleting?.name}
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
      />
    </div>
  )
}

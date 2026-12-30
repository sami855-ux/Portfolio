import { useState } from "react"
import { arrayMove } from "@dnd-kit/sortable"
import { useQueryClient } from "@tanstack/react-query"
import { CreditCard, Globe, Layers, Pencil, Plus, Server, Smartphone, Trash2, type LucideIcon } from "lucide-react"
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
  StatusDot,
  SwitchRow,
} from "@/components/admin/kit"
import { DragGrip, SortableGrid } from "@/components/admin/SortableGrid"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { QUERY_KEYS, useAdminServicesQuery } from "@/hooks/usePortfolioQueries"
import { deleteRecord, errorMessage, saveOrder, saveRecord } from "@/lib/adminRecords"
import type { Service } from "@/types/api"

const CONTACT_URL = "https://sam-nu-fawn.vercel.app/contact"

const ICONS: { value: string; label: string; icon: LucideIcon; aliases: string[] }[] = [
  { value: "Globe", label: "Web", icon: Globe, aliases: ["globe"] },
  { value: "Smartphone", label: "Mobile", icon: Smartphone, aliases: ["smartphone", "mobile"] },
  { value: "Server", label: "Backend", icon: Server, aliases: ["server", "backend"] },
  { value: "CreditCard", label: "Payments", icon: CreditCard, aliases: ["creditcard", "payment"] },
]

const iconFor = (name = "") => ICONS.find((item) => item.aliases.includes(name.toLowerCase())) ?? ICONS[0]

export default function AdminServices() {
  const queryClient = useQueryClient()
  const { data: services = [], isLoading } = useAdminServicesQuery()
  const [editing, setEditing] = useState<Service | null>(null)
  const [deleting, setDeleting] = useState<Service | null>(null)
  const [saving, setSaving] = useState(false)

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminServices }),
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.services }),
    ])

  const update = (changes: Partial<Service>) => setEditing((current) => current && { ...current, ...changes })

  const create = () =>
    setEditing({
      title: "",
      description: "",
      icon_name: "Globe",
      stack: "",
      contact_url: CONTACT_URL,
      display_order: services.length + 1,
      is_active: true,
    })

  const reorder = async (from: number, to: number) => {
    const next = arrayMove(services, from, to).map((item, index) => ({ ...item, display_order: index + 1 }))
    queryClient.setQueryData(QUERY_KEYS.adminServices, next)
    try {
      await saveOrder("services", services, next)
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
      await saveRecord<Service>(
        "services",
        editing.id,
        {
          title: editing.title.trim(),
          description: editing.description.trim(),
          icon_name: editing.icon_name || "Globe",
          stack: editing.stack || "",
          contact_url: editing.contact_url || CONTACT_URL,
          display_order: editing.display_order ?? services.length + 1,
          is_active: editing.is_active ?? true,
        },
        services
      )
      await refresh()
      setEditing(null)
      toast.success("Service saved")
    } catch (error) {
      toast.error(errorMessage(error, "Could not save this service"))
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    await deleteRecord("services", deleting?.id, services)
    await refresh()
  }

  if (isLoading) return <PageLoader />

  return (
    <div className="space-y-6">
      <PageHeader
        title="Services"
        description="What you offer on the home page. Drag to change the order."
        actions={
          <Button onClick={create} className="cursor-pointer">
            <Plus /> New service
          </Button>
        }
      />

      {services.length === 0 ? (
        <EmptyState icon={Layers} title="No services yet" />
      ) : (
        <SortableGrid
          items={services}
          layout="list"
          getId={(service) => service.id ?? service.title}
          getLabel={(service) => service.title}
          onMove={reorder}
          className="-mx-3 divide-y border-y"
        >
          {(service, _index, handle) => {
            const Icon = iconFor(service.icon_name).icon
            return (
              <article className="flex items-start gap-3 px-3 py-4">
                <DragGrip handle={handle} className="-ml-1.5" />
                <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                  <Icon className="size-4" />
                </span>
                <div className="min-w-0 flex-1 space-y-1 py-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <h2 className="text-sm font-semibold">{service.title}</h2>
                    <StatusDot
                      active={service.is_active !== false}
                      label={service.is_active !== false ? "Visible" : "Hidden"}
                    />
                  </div>
                  <p className="text-[13px] leading-relaxed text-muted-foreground">{service.description}</p>
                  {service.stack && <p className="text-xs text-muted-foreground">{service.stack}</p>}
                </div>
                <div className="flex shrink-0">
                  <IconButton label={`Edit ${service.title}`} icon={Pencil} onClick={() => setEditing(service)} />
                  <IconButton label={`Delete ${service.title}`} icon={Trash2} danger onClick={() => setDeleting(service)} />
                </div>
              </article>
            )
          }}
        </SortableGrid>
      )}

      <FormSheet
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?.id ? "Edit service" : "New service"}
        submitLabel="Save service"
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
                placeholder="Web app development"
              />
            </Field>
            <Field label="Description" required>
              <Textarea
                required
                rows={4}
                value={editing.description}
                onChange={(event) => update({ description: event.target.value })}
              />
            </Field>
            <Field label="Icon">
              <NativeSelect
                value={iconFor(editing.icon_name).value}
                onChange={(event) => update({ icon_name: event.target.value })}
              >
                {ICONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Tech stack">
              <Input
                value={editing.stack ?? ""}
                onChange={(event) => update({ stack: event.target.value })}
                placeholder="React • Next.js • TypeScript"
              />
            </Field>
            <Field label="Contact link">
              <Input value={editing.contact_url ?? ""} onChange={(event) => update({ contact_url: event.target.value })} />
            </Field>
            <SwitchRow
              label="Visible"
              description="Show this service on the home page"
              checked={editing.is_active ?? true}
              onCheckedChange={(is_active) => update({ is_active })}
            />
          </>
        )}
      </FormSheet>

      <ConfirmDelete
        noun="service"
        name={deleting?.title}
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
      />
    </div>
  )
}

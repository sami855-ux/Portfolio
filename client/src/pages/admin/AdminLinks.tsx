import { useState } from "react"
import { arrayMove } from "@dnd-kit/sortable"
import { useQueryClient } from "@tanstack/react-query"
import { Pencil, Plus, Share2, Trash2 } from "lucide-react"
import type { IconType } from "react-icons"
import {
  FaDiscord,
  FaEnvelope,
  FaGithub,
  FaGlobe,
  FaInstagram,
  FaLinkedin,
  FaTelegram,
  FaTwitter,
  FaYoutube,
} from "react-icons/fa"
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
  Segmented,
  StatusDot,
  SwitchRow,
} from "@/components/admin/kit"
import { DragGrip, SortableGrid } from "@/components/admin/SortableGrid"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { QUERY_KEYS, useAdminContactLinksQuery, useAdminFloatingCardsQuery } from "@/hooks/usePortfolioQueries"
import { deleteRecord, errorMessage, saveOrder, saveRecord } from "@/lib/adminRecords"
import { CARD_SPOTS, spotOf } from "@/lib/floatingCards"
import { cn } from "@/lib/utils"
import type { ContactLink, FloatingCard } from "@/types/api"

type View = "links" | "cards"

const PLATFORMS: { name: string; key: string; icon: IconType }[] = [
  { name: "GitHub", key: "github", icon: FaGithub },
  { name: "LinkedIn", key: "linkedin", icon: FaLinkedin },
  { name: "Twitter", key: "twitter", icon: FaTwitter },
  { name: "Telegram", key: "telegram", icon: FaTelegram },
  { name: "Email", key: "email", icon: FaEnvelope },
  { name: "Instagram", key: "instagram", icon: FaInstagram },
  { name: "YouTube", key: "youtube", icon: FaYoutube },
  { name: "Discord", key: "discord", icon: FaDiscord },
  { name: "Website", key: "globe", icon: FaGlobe },
]

const iconFor = (link: ContactLink) => {
  const key = (link.icon_name || link.name).toLowerCase()
  return PLATFORMS.find((platform) => key.includes(platform.key))?.icon ?? FaGlobe
}

export default function AdminLinks() {
  const queryClient = useQueryClient()
  const { data: links = [], isLoading: linksLoading } = useAdminContactLinksQuery()
  const { data: cards = [], isLoading: cardsLoading } = useAdminFloatingCardsQuery()
  const [view, setView] = useState<View>("links")
  const [editingLink, setEditingLink] = useState<ContactLink | null>(null)
  const [editingCard, setEditingCard] = useState<FloatingCard | null>(null)
  const [deleting, setDeleting] = useState<{ view: View; id?: string; name: string } | null>(null)
  const [saving, setSaving] = useState(false)

  const refresh = (target: View) =>
    Promise.all(
      (target === "links"
        ? [QUERY_KEYS.adminContactLinks, QUERY_KEYS.contactLinks]
        : [QUERY_KEYS.adminFloatingCards, QUERY_KEYS.floatingCards]
      ).map((queryKey) => queryClient.invalidateQueries({ queryKey }))
    )

  const run = async (target: View, action: () => Promise<unknown>, success: string) => {
    setSaving(true)
    try {
      await action()
      setEditingLink(null)
      setEditingCard(null)
      toast.success(success)
    } catch (error) {
      toast.error(errorMessage(error, "Could not save your changes"))
    } finally {
      await refresh(target)
      setSaving(false)
    }
  }

  const reorderLinks = (from: number, to: number) => {
    const next = arrayMove(links, from, to).map((item, index) => ({ ...item, display_order: index + 1 }))
    queryClient.setQueryData(QUERY_KEYS.adminContactLinks, next)
    return run("links", () => saveOrder("contact_links", links, next), "Order saved")
  }

  const reorderCards = (from: number, to: number) => {
    const next = arrayMove(cards, from, to).map((item, index) => ({ ...item, display_order: index + 1 }))
    queryClient.setQueryData(QUERY_KEYS.adminFloatingCards, next)
    return run("cards", () => saveOrder("floating_cards", cards, next), "Order saved")
  }

  const saveLink = () =>
    editingLink &&
    run(
      "links",
      () =>
        saveRecord<ContactLink>(
          "contact_links",
          editingLink.id,
          {
            name: editingLink.name.trim(),
            url: editingLink.url.trim(),
            icon_name: editingLink.icon_name || "globe",
            is_active: editingLink.is_active ?? true,
            display_order: editingLink.display_order ?? links.length + 1,
          },
          links
        ),
      "Link saved"
    )

  const saveCard = () =>
    editingCard &&
    run(
      "cards",
      () =>
        saveRecord<FloatingCard>(
          "floating_cards",
          editingCard.id,
          {
            name: editingCard.name.trim(),
            title: editingCard.title.trim(),
            position: spotOf(editingCard, cards.findIndex((card) => card.id === editingCard.id)),
            is_active: editingCard.is_active ?? true,
            display_order: editingCard.display_order ?? cards.length + 1,
          },
          cards
        ),
      "Card saved"
    )

  const remove = async () => {
    if (!deleting) return
    if (deleting.view === "links") await deleteRecord("contact_links", deleting.id, links)
    else await deleteRecord("floating_cards", deleting.id, cards)
    await refresh(deleting.view)
  }

  const updateLink = (changes: Partial<ContactLink>) => setEditingLink((current) => current && { ...current, ...changes })
  const updateCard = (changes: Partial<FloatingCard>) =>
    setEditingCard((current) => current && { ...current, ...changes })

  const create = () =>
    view === "links"
      ? setEditingLink({ name: "", url: "", icon_name: "github", is_active: true })
      : setEditingCard({ name: "", title: "", position: CARD_SPOTS[cards.length % CARD_SPOTS.length].value, is_active: true })

  if (linksLoading || cardsLoading) return <PageLoader />

  return (
    <div className="space-y-6">
      <PageHeader
        title="Social links"
        description="Where people can find you, and the floating cards around the photo on your home page. Drag to change the order."
        actions={
          <Button onClick={create} className="cursor-pointer">
            <Plus /> {view === "links" ? "New link" : "New card"}
          </Button>
        }
      />

      <Segmented
        label="Choose what to edit"
        value={view}
        onChange={setView}
        options={[
          { value: "links", label: "Links", count: links.length },
          { value: "cards", label: "Floating cards", count: cards.length },
        ]}
      />

      {view === "links" &&
        (links.length === 0 ? (
          <EmptyState icon={Share2} title="No links yet" />
        ) : (
          <SortableGrid
            items={links}
            layout="list"
            getId={(link) => link.id ?? link.name}
            getLabel={(link) => link.name}
            onMove={reorderLinks}
            className="-mx-3 divide-y border-y"
          >
            {(link, _index, handle) => {
              const Icon = iconFor(link)
              return (
                <article className="flex items-center gap-3 px-3 py-3">
                  <DragGrip handle={handle} className="-ml-1.5" />
                  <Icon className="size-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0 flex-1 sm:flex sm:items-baseline sm:gap-4">
                    <h2 className="truncate text-[13px] font-medium sm:w-28 sm:shrink-0">{link.name}</h2>
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noreferrer"
                      className="block truncate text-[13px] text-muted-foreground hover:text-foreground"
                    >
                      {link.url}
                    </a>
                  </div>
                  <StatusDot active={link.is_active !== false} label={link.is_active !== false ? "Visible" : "Hidden"} />
                  <div className="flex shrink-0">
                    <IconButton label={`Edit ${link.name}`} icon={Pencil} onClick={() => setEditingLink(link)} />
                    <IconButton
                      label={`Delete ${link.name}`}
                      icon={Trash2}
                      danger
                      onClick={() => setDeleting({ view: "links", id: link.id, name: link.name })}
                    />
                  </div>
                </article>
              )
            }}
          </SortableGrid>
        ))}

      {view === "cards" &&
        (cards.length === 0 ? (
          <EmptyState icon={Share2} title="No floating cards yet" />
        ) : (
          <SortableGrid
            items={cards}
            layout="list"
            getId={(card) => card.id ?? card.name}
            getLabel={(card) => card.name}
            onMove={reorderCards}
            className="-mx-3 divide-y border-y"
          >
            {(card, _index, handle) => (
              <article className="flex items-center gap-3 px-3 py-3">
                <DragGrip handle={handle} className="-ml-1.5" />
                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-[13px] font-medium">{card.name}</h2>
                  <p className="truncate text-xs text-muted-foreground">{card.title}</p>
                </div>
                <StatusDot active={card.is_active !== false} label={card.is_active !== false ? "Visible" : "Hidden"} />
                <div className="flex shrink-0">
                  <IconButton label={`Edit ${card.name}`} icon={Pencil} onClick={() => setEditingCard(card)} />
                  <IconButton
                    label={`Delete ${card.name}`}
                    icon={Trash2}
                    danger
                    onClick={() => setDeleting({ view: "cards", id: card.id, name: card.name })}
                  />
                </div>
              </article>
            )}
          </SortableGrid>
        ))}

      <FormSheet
        open={Boolean(editingLink)}
        onClose={() => setEditingLink(null)}
        title={editingLink?.id ? "Edit link" : "New link"}
        submitLabel="Save link"
        saving={saving}
        onSubmit={() => void saveLink()}
      >
        {editingLink && (
          <>
            <Field label="Platform" group>
              <div className="grid grid-cols-3 gap-2">
                {PLATFORMS.map(({ name, key, icon: Icon }) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={editingLink.icon_name === key}
                    onClick={() => updateLink({ name, icon_name: key })}
                    className={cn(
                      "flex cursor-pointer flex-col items-center gap-1.5 rounded-md py-2.5 text-xs text-muted-foreground transition-colors hover:text-foreground",
                      editingLink.icon_name === key && "bg-accent text-foreground"
                    )}
                  >
                    <Icon className="size-4" />
                    {name}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Name" required>
              <Input required value={editingLink.name} onChange={(event) => updateLink({ name: event.target.value })} />
            </Field>
            <Field label="URL" required>
              <Input
                required
                value={editingLink.url}
                onChange={(event) => updateLink({ url: event.target.value })}
                placeholder="https://github.com/username"
              />
            </Field>
            <Field label="Icon key" hint="Only needed for a platform that is not listed above.">
              <Input value={editingLink.icon_name} onChange={(event) => updateLink({ icon_name: event.target.value })} />
            </Field>
            <SwitchRow
              label="Visible"
              description="Show this link on your site"
              checked={editingLink.is_active !== false}
              onCheckedChange={(is_active) => updateLink({ is_active })}
            />
          </>
        )}
      </FormSheet>

      <FormSheet
        open={Boolean(editingCard)}
        onClose={() => setEditingCard(null)}
        title={editingCard?.id ? "Edit floating card" : "New floating card"}
        submitLabel="Save card"
        saving={saving}
        onSubmit={() => void saveCard()}
      >
        {editingCard && (
          <>
            <Field label="Title" required>
              <Input required value={editingCard.name} onChange={(event) => updateCard({ name: event.target.value })} />
            </Field>
            <Field label="Subtitle" required>
              <Input required value={editingCard.title} onChange={(event) => updateCard({ title: event.target.value })} />
            </Field>
            <Field label="Position" hint="On phones, the cards sit in a row under your photo.">
              <NativeSelect
                value={spotOf(editingCard, cards.findIndex((card) => card.id === editingCard.id))}
                onChange={(event) => updateCard({ position: event.target.value })}
              >
                {CARD_SPOTS.map((spot) => (
                  <option key={spot.value} value={spot.value}>
                    {spot.label}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <SwitchRow
              label="Visible"
              description="Show this card on your site"
              checked={editingCard.is_active !== false}
              onCheckedChange={(is_active) => updateCard({ is_active })}
            />
          </>
        )}
      </FormSheet>

      <ConfirmDelete
        noun={deleting?.view === "cards" ? "card" : "link"}
        name={deleting?.name}
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
      />
    </div>
  )
}

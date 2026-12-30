import { useEffect, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { useQueryClient } from "@tanstack/react-query"
import { BellRing, Inbox, MailOpen, Reply, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { AlertsSheet } from "@/components/admin/AlertsSheet"
import { ConfirmDelete, EmptyState, ErrorBanner, IconButton, PageHeader, PageLoader, Segmented } from "@/components/admin/kit"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { QUERY_KEYS, useMessagesQuery } from "@/hooks/usePortfolioQueries"
import { deleteRecord, errorMessage, saveRecord } from "@/lib/adminRecords"
import { cn } from "@/lib/utils"
import type { Message } from "@/types/api"

const formatDate = (value?: string) =>
  value
    ? new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })
    : ""

const replyLink = (message: Message) =>
  `mailto:${message.email}?subject=${encodeURIComponent(`Re: ${message.subject || "Portfolio inquiry"}`)}`

export default function AdminMessages() {
  const queryClient = useQueryClient()
  const { data: messages = [], isLoading, error } = useMessagesQuery()
  const [searchParams, setSearchParams] = useSearchParams()
  const [filter, setFilter] = useState<"all" | "unread">("all")
  const [deleting, setDeleting] = useState<Message | null>(null)
  const [alertsOpen, setAlertsOpen] = useState(false)
  const openId = searchParams.get("open")
  const selected = messages.find((message) => message.id === openId)
  const unread = messages.filter((message) => !message.is_read)
  const visible = filter === "unread" ? unread : messages

  const setRead = async (message: Message, isRead: boolean) => {
    const apply = (value: boolean) =>
      queryClient.setQueryData<Message[]>(QUERY_KEYS.messages, (current) =>
        current?.map((item) => (item.id === message.id ? { ...item, is_read: value } : item))
      )
    apply(isRead)
    try {
      await saveRecord<Message>("messages", message.id, { is_read: isRead })
    } catch (err) {
      apply(!isRead)
      toast.error(errorMessage(err, "Could not update this message"))
    }
  }

  useEffect(() => {
    if (openId && selected && !selected.is_read) setRead(selected, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openId, Boolean(selected)])

  const open = (message: Message) => setSearchParams({ open: message.id ?? "" })
  const close = () => setSearchParams({}, { replace: true })

  const remove = async () => {
    await deleteRecord("messages", deleting?.id)
    queryClient.setQueryData<Message[]>(QUERY_KEYS.messages, (current) =>
      current?.filter((message) => message.id !== deleting?.id)
    )
    if (deleting?.id === openId) close()
  }

  if (isLoading) return <PageLoader />

  return (
    <div className="space-y-6">
      <PageHeader
        title="Messages"
        description="Sent through the contact form on your site."
        actions={
          <>
            <Segmented
              label="Filter messages"
              value={filter}
              onChange={setFilter}
              options={[
                { value: "all", label: "All", count: messages.length },
                { value: "unread", label: "Unread", count: unread.length },
              ]}
            />
            <Button variant="outline" size="sm" onClick={() => setAlertsOpen(true)} className="cursor-pointer">
              <BellRing /> Alerts
            </Button>
          </>
        }
      />

      {error && <ErrorBanner message={`Could not load messages. ${error.message}`} />}

      {visible.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={filter === "unread" ? "You are all caught up" : "No messages yet"}
          description={filter === "unread" ? undefined : "Contact form messages will show up here."}
        />
      ) : (
        <ul className="divide-y border-y">
          {visible.map((message) => (
            <li key={message.id} className="flex items-center gap-2 transition-colors hover:bg-accent/40">
              <button
                type="button"
                onClick={() => open(message)}
                className="flex min-w-0 flex-1 cursor-pointer items-center gap-4 py-3.5 pl-1 text-left"
              >
                <span className={cn("size-1.5 shrink-0 rounded-full", !message.is_read && "bg-emerald-400")} />
                <span className="min-w-0 flex-1 sm:flex sm:items-baseline sm:gap-4">
                  <span className={cn("block truncate text-[13px] sm:w-44 sm:shrink-0", !message.is_read && "font-semibold")}>
                    {message.name}
                  </span>
                  <span className="block truncate text-[13px] text-muted-foreground">
                    {message.subject && <span className="mr-2 text-foreground">{message.subject}</span>}
                    {message.message}
                  </span>
                </span>
                <span className="hidden shrink-0 text-xs tabular-nums text-muted-foreground sm:block">
                  {formatDate(message.created_at)}
                </span>
              </button>
              <IconButton
                label={`Delete message from ${message.name}`}
                icon={Trash2}
                danger
                onClick={() => setDeleting(message)}
              />
            </li>
          ))}
        </ul>
      )}

      <Sheet open={Boolean(selected)} onOpenChange={(next) => !next && close()}>
        {selected && (
          <SheetContent>
            <SheetHeader>
              <SheetTitle>{selected.subject || "Portfolio inquiry"}</SheetTitle>
              <SheetDescription>{formatDate(selected.created_at)}</SheetDescription>
            </SheetHeader>
            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{selected.name}</p>
                  <a
                    href={`mailto:${selected.email}`}
                    className="block truncate text-[13px] text-muted-foreground hover:text-foreground"
                  >
                    {selected.email}
                  </a>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setRead(selected, false)
                    close()
                  }}
                  className="cursor-pointer"
                >
                  <MailOpen /> Mark unread
                </Button>
              </div>
              <p className="whitespace-pre-wrap text-sm leading-relaxed">{selected.message}</p>
            </div>
            <SheetFooter>
              <Button variant="ghost" onClick={() => setDeleting(selected)} className="cursor-pointer text-red-400">
                <Trash2 /> Delete
              </Button>
              <Button asChild>
                <a href={replyLink(selected)}>
                  <Reply /> Reply by email
                </a>
              </Button>
            </SheetFooter>
          </SheetContent>
        )}
      </Sheet>

      <AlertsSheet open={alertsOpen} onClose={() => setAlertsOpen(false)} />

      <ConfirmDelete
        noun="message"
        name={deleting ? `Message from ${deleting.name}` : undefined}
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
      />
    </div>
  )
}

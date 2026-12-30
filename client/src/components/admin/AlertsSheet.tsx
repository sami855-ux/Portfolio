import { useState } from "react"
import { Loader2, Send } from "lucide-react"
import { toast } from "sonner"

import { ErrorBanner, StatusDot } from "@/components/admin/kit"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { useAlertStatusQuery } from "@/hooks/usePortfolioQueries"
import { errorMessage } from "@/lib/adminRecords"
import { sendTestAlert } from "@/lib/api"
import type { AlertChannel } from "@/types/api"

const CHANNELS: Record<AlertChannel, { name: string; steps: string[] }> = {
  telegram: {
    name: "Telegram",
    steps: [
      "Open @BotFather in Telegram, send /newbot and copy the token it gives you.",
      "Add it to your server settings as TELEGRAM_BOT_TOKEN and redeploy.",
      "Send your new bot any message, then open this panel again to see your chat ID.",
      "Add that number as TELEGRAM_CHAT_ID and redeploy.",
    ],
  },
  email: {
    name: "Email",
    steps: [
      "Create a free account at resend.com with the address that should get the alerts.",
      "Create an API key and add it to your server settings as RESEND_API_KEY.",
      "Add your address as ALERT_EMAIL and redeploy.",
    ],
  },
}

export function AlertsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data: status, error, isLoading } = useAlertStatusQuery(open)
  const [testing, setTesting] = useState(false)
  const anyReady = status?.channels.some((channel) => channel.missing.length === 0)

  const test = async () => {
    setTesting(true)
    try {
      for (const result of await sendTestAlert()) {
        const { name } = CHANNELS[result.channel]
        if (result.ok) toast.success(`Test sent to ${name}`)
        else toast.error(`${name}: ${result.error}`)
      }
    } catch (err) {
      toast.error(errorMessage(err, "Could not send a test"))
    } finally {
      setTesting(false)
    }
  }

  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
      <SheetContent className="sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Message alerts</SheetTitle>
          <SheetDescription>Get a message the moment someone writes to you.</SheetDescription>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto px-6">
          {isLoading && <Loader2 aria-label="Loading" className="mx-auto my-10 size-5 animate-spin text-muted-foreground" />}
          {error && (
            <div className="py-5">
              <ErrorBanner message={`Could not load alerts. ${error.message}`} />
            </div>
          )}
          <div className="divide-y">
            {status?.channels.map(({ channel, missing }) => {
              const { name, steps } = CHANNELS[channel]
              const ready = missing.length === 0
              const chat = channel === "telegram" ? status.found_chat : undefined
              return (
                <section key={channel} className="space-y-4 py-6">
                  <div className="flex items-center justify-between gap-4">
                    <h3 className="text-sm font-semibold">{name}</h3>
                    <StatusDot active={ready} label={ready ? "On" : "Not set up"} />
                  </div>
                  {!ready && (
                    <>
                      <ol className="space-y-2.5 text-[13px] leading-relaxed text-muted-foreground">
                        {steps.map((step, index) => (
                          <li key={step} className="flex gap-3">
                            <span className="tabular-nums text-foreground">{index + 1}</span>
                            <span className="min-w-0 break-words">{step}</span>
                          </li>
                        ))}
                      </ol>
                      {chat && (
                        <p className="border-l-2 border-emerald-400 pl-3 text-[13px] leading-relaxed">
                          Found a chat with {chat.name}. If that is you, set TELEGRAM_CHAT_ID to{" "}
                          <code className="select-all font-semibold text-emerald-400">{chat.id}</code>
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground">Still missing: {missing.join(", ")}</p>
                    </>
                  )}
                </section>
              )
            })}
          </div>
        </div>
        <SheetFooter>
          <Button onClick={test} disabled={!anyReady || testing} className="cursor-pointer">
            {testing ? <Loader2 className="animate-spin" /> : <Send />} Send a test
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

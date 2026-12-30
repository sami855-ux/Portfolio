import { config } from "../config.js"
import { logger } from "../utils/logger.js"

type Channel = "telegram" | "email"

interface AlertMessage {
  id?: string
  name: string
  email: string
  subject: string
  message: string
}

interface AlertResult {
  channel: Channel
  ok: boolean
  error?: string
}

const TIMEOUT_MS = 5_000
const TELEGRAM_LIMIT = 4_000

const missing: Record<Channel, () => string[]> = {
  telegram: () => (["TELEGRAM_BOT_TOKEN", "TELEGRAM_CHAT_ID"] as const).filter((key) => !config[key]),
  email: () => (["RESEND_API_KEY", "ALERT_EMAIL"] as const).filter((key) => !config[key]),
}

const telegram = (method: string, body: unknown) => post(`https://api.telegram.org/bot${config.TELEGRAM_BOT_TOKEN}/${method}`, body)

async function post(url: string, body: unknown, headers: Record<string, string> = {}): Promise<any> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  const payload: any = await response.json().catch(() => null)
  if (!response.ok) throw new Error(payload?.description || payload?.message || `Request failed (${response.status})`)
  return payload
}

const inboxLink = (message: AlertMessage) =>
  `${config.CLIENT_URL.replace(/\/+$/, "")}/admin/messages${message.id ? `?open=${message.id}` : ""}`

const sender = ({ name, email }: AlertMessage) => (email ? `${name} (${email})` : name)

const senders: Record<Channel, (message: AlertMessage) => Promise<unknown>> = {
  telegram: (message) => {
    const text = `${message.subject}\nFrom ${sender(message)}\n\n${message.message}`
    return telegram("sendMessage", {
      chat_id: config.TELEGRAM_CHAT_ID,
      text: `${text.slice(0, TELEGRAM_LIMIT - 200)}\n\n${inboxLink(message)}`,
      link_preview_options: { is_disabled: true },
    })
  },
  email: (message) =>
    post(
      "https://api.resend.com/emails",
      {
        from: config.ALERT_FROM,
        to: [config.ALERT_EMAIL],
        reply_to: message.email || undefined,
        subject: `${message.name}: ${message.subject}`.replace(/\s+/g, " "),
        text: `From ${sender(message)}\n\n${message.message}\n\nOpen in your admin: ${inboxLink(message)}`,
      },
      { Authorization: `Bearer ${config.RESEND_API_KEY}` }
    ),
}

export async function sendAlerts(message: AlertMessage): Promise<AlertResult[]> {
  const channels = (Object.keys(senders) as Channel[]).filter((channel) => missing[channel]().length === 0)
  return Promise.all(
    channels.map(async (channel) => {
      try {
        await senders[channel](message)
        return { channel, ok: true }
      } catch (error) {
        const reason = error instanceof Error ? error.message : "Could not send"
        logger.warn("Message alert failed", { channel, reason })
        return { channel, ok: false, error: reason }
      }
    })
  )
}

async function findChat(): Promise<{ id: string; name: string } | undefined> {
  if (!config.TELEGRAM_BOT_TOKEN || config.TELEGRAM_CHAT_ID) return undefined
  try {
    const updates = await telegram("getUpdates", {})
    const chat = updates?.result?.at(-1)?.message?.chat
    return chat ? { id: String(chat.id), name: chat.first_name || chat.title || chat.username || "" } : undefined
  } catch {
    return undefined
  }
}

export const alertStatus = async () => ({
  channels: (Object.keys(senders) as Channel[]).map((channel) => ({ channel, missing: missing[channel]() })),
  found_chat: await findChat(),
})

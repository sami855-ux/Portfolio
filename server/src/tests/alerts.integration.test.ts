import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import request from "supertest"
import { app } from "../app.js"
import { config } from "../config.js"
import { db } from "../db.js"
import { TEST_ADMIN_EMAIL, TEST_ADMIN_PASSWORD } from "./setup.js"

const KEYS = ["TELEGRAM_BOT_TOKEN", "TELEGRAM_CHAT_ID", "RESEND_API_KEY", "ALERT_EMAIL"] as const
const visitor = { name: "Alert Tester", email: "visitor@example.com", subject: "Hello", message: "I would like to work with you." }

const configure = (values: Partial<Record<(typeof KEYS)[number], string>>) =>
  Object.assign(config, Object.fromEntries(KEYS.map((key) => [key, values[key] ?? ""])))

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

describe("Message alerts", () => {
  let token = ""

  beforeAll(async () => {
    const res = await request(app).post("/api/auth/login").send({ email: TEST_ADMIN_EMAIL, password: TEST_ADMIN_PASSWORD })
    token = res.body.data.token
    configure({})
  })

  afterEach(async () => {
    vi.unstubAllGlobals()
    configure({})
    await db.message.deleteMany({ where: { name: visitor.name } })
  })

  it("sends a new message to Telegram and email", async () => {
    configure({ TELEGRAM_BOT_TOKEN: "bot", TELEGRAM_CHAT_ID: "42", RESEND_API_KEY: "key", ALERT_EMAIL: "me@example.com" })
    const calls: { url: string; body: any }[] = []
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
      calls.push({ url, body: JSON.parse(String(init.body)) })
      return json({ ok: true })
    })

    const res = await request(app).post("/api/public/messages").send(visitor)
    expect(res.status).toBe(201)
    expect(res.body.data).toEqual({ success: true, emailed: true })

    const saved = await db.message.findFirstOrThrow({ where: { name: visitor.name } })
    const telegram = calls.find((call) => call.url.includes("api.telegram.org"))
    const email = calls.find((call) => call.url.includes("api.resend.com"))
    expect(telegram?.body.chat_id).toBe("42")
    expect(telegram?.body.text).toContain(visitor.message)
    expect(telegram?.body.text).toContain(`/admin/messages?open=${saved.id}`)
    expect(email?.body).toMatchObject({ to: ["me@example.com"], reply_to: visitor.email })
  })

  it("still saves the message when an alert fails", async () => {
    configure({ RESEND_API_KEY: "key", ALERT_EMAIL: "me@example.com" })
    vi.stubGlobal("fetch", async () => json({ message: "Invalid key" }, 401))

    const res = await request(app).post("/api/public/messages").send(visitor)
    expect(res.body.data).toEqual({ success: true, emailed: false })
    expect(await db.message.count({ where: { name: visitor.name } })).toBe(1)
  })

  it("shows what is missing without exposing any value", async () => {
    configure({ TELEGRAM_BOT_TOKEN: "secret-bot" })
    vi.stubGlobal("fetch", async () => json({ result: [{ message: { chat: { id: 99, first_name: "Sami" } } }] }))

    const res = await request(app).get("/api/admin/alerts").set("Authorization", `Bearer ${token}`)
    expect(res.body.data).toEqual({
      channels: [
        { channel: "telegram", missing: ["TELEGRAM_CHAT_ID"] },
        { channel: "email", missing: ["RESEND_API_KEY", "ALERT_EMAIL"] },
      ],
      found_chat: { id: "99", name: "Sami" },
    })
    expect(JSON.stringify(res.body)).not.toContain("secret-bot")
    expect((await request(app).get("/api/admin/alerts")).status).toBe(401)
  })

  it("reports why a test alert failed", async () => {
    configure({ TELEGRAM_BOT_TOKEN: "bot", TELEGRAM_CHAT_ID: "42" })
    vi.stubGlobal("fetch", async () => json({ description: "Bad Request: chat not found" }, 400))

    const res = await request(app).post("/api/admin/alerts/test").set("Authorization", `Bearer ${token}`)
    expect(res.body.data).toEqual([{ channel: "telegram", ok: false, error: "Bad Request: chat not found" }])
  })
})

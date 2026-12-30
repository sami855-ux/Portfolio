import { Router } from "express"
import { z } from "zod"
import type { PrismaClient } from "@prisma/client"
import { db } from "../db.js"
import { requireAdmin } from "../middleware/auth.js"
import { schemas } from "../validation.js"
import { keysToCamel, keysToSnake } from "../utils/records.js"
import { prepareNewProjects, prepareProjectChanges } from "../services/projects.js"
import { alertStatus, sendAlerts } from "../services/alerts.js"

export const adminRouter = Router()
adminRouter.use(requireAdmin)

type Resource = keyof typeof schemas
const delegates: Record<Resource, keyof PrismaClient> = {
  projects: "project", skills: "skill", journey_timeline: "journeyItem", contact_links: "contactLink",
  floating_cards: "floatingCard", messages: "message", profile_settings: "profileSettings",
  services: "service",
}
const resourceNames = new Set(Object.keys(delegates))

function getDelegate(resource: string): any {
  if (!resourceNames.has(resource)) return null
  return (db as any)[delegates[resource as Resource]]
}

const orderSchema = z.object({ ids: z.array(z.string().uuid()).min(1).max(500) })

adminRouter.get("/alerts", async (_req, res) => res.json({ data: await alertStatus() }))

adminRouter.post("/alerts/test", async (_req, res) => {
  const results = await sendAlerts({
    name: "Portfolio admin",
    email: "",
    subject: "Test alert",
    message: "Alerts are working. New messages from your contact form will arrive here.",
  })
  return res.json({ data: results })
})

adminRouter.get("/:resource", async (req, res) => {
  const delegate = getDelegate(req.params.resource)
  if (!delegate) return res.status(404).json({ error: { message: "Unknown resource" } })
  const where = req.query.field && req.query.value ? { [String(req.query.field).replace(/_([a-z])/g, (_, c) => c.toUpperCase())]: String(req.query.value) === "true" ? true : String(req.query.value) === "false" ? false : req.query.value } : undefined
  const orderBy = req.params.resource === "messages"
    ? { createdAt: "desc" }
    : req.params.resource === "profile_settings"
      ? { createdAt: "asc" }
      : [{ displayOrder: "asc" }, { createdAt: "desc" }]
  const rows = await delegate.findMany({ where, orderBy })
  return res.json({ data: keysToSnake(rows), count: rows.length })
})

adminRouter.post("/:resource", async (req, res) => {
  const resource = req.params.resource as Resource
  const delegate = getDelegate(resource)
  if (!delegate) return res.status(404).json({ error: { message: "Unknown resource" } })
  const values = Array.isArray(req.body) ? req.body : [req.body]
  const parsedValues = values.map((value) => schemas[resource].safeParse(value))
  const invalid = parsedValues.find((result) => !result.success)
  if (invalid && !invalid.success) return res.status(400).json({ error: { message: invalid.error.issues[0]?.message ?? "Invalid data" } })
  const items = parsedValues.map((result) => keysToCamel(result.data) as any)
  const rows = resource === "projects" ? await prepareNewProjects(items) : items
  const created = await db.$transaction(rows.map((data) => delegate.create({ data })))
  return res.status(201).json({ data: keysToSnake(created) })
})

adminRouter.put("/projects/order", async (req, res) => {
  const parsed = orderSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: { message: "Invalid order" } })
  await db.$transaction(
    parsed.data.ids.map((id, index) => db.project.updateMany({ where: { id }, data: { displayOrder: index + 1 } }))
  )
  return res.json({ data: { success: true } })
})

adminRouter.patch("/:resource/:id", async (req, res) => {
  const resource = req.params.resource as Resource
  const delegate = getDelegate(resource)
  if (!delegate) return res.status(404).json({ error: { message: "Unknown resource" } })
  const parsed = schemas[resource].partial().safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: { message: parsed.error.issues[0]?.message ?? "Invalid data" } })
  const changes = keysToCamel(parsed.data)
  const data = resource === "projects" ? await prepareProjectChanges(req.params.id, changes) : changes
  const updated = await delegate.update({ where: { id: req.params.id }, data })
  return res.json({ data: keysToSnake(updated) })
})

adminRouter.delete("/:resource/:id", async (req, res) => {
  const delegate = getDelegate(req.params.resource)
  if (!delegate) return res.status(404).json({ error: { message: "Unknown resource" } })
  await delegate.delete({ where: { id: req.params.id } })
  return res.status(204).send()
})

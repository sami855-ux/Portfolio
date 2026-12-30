import { afterAll, beforeAll, describe, expect, it } from "vitest"
import request from "supertest"
import { app } from "../app.js"
import { db } from "../db.js"
import { TEST_ADMIN_EMAIL, TEST_ADMIN_PASSWORD } from "./setup.js"

describe("Project pages, drafts and order", () => {
  let token = ""
  const created: string[] = []

  const admin = (method: "get" | "post" | "patch" | "put", path: string) =>
    request(app)[method](`/api/admin/${path}`).set("Authorization", `Bearer ${token}`)

  const create = async (values: object) => {
    const res = await admin("post", "projects").send({ description: "Test project", ...values })
    if (res.status === 201) created.push(res.body.data[0].id)
    return res
  }

  const publicProjects = async () => (await request(app).get("/api/public/projects")).body.data

  beforeAll(async () => {
    const res = await request(app).post("/api/auth/login").send({ email: TEST_ADMIN_EMAIL, password: TEST_ADMIN_PASSWORD })
    token = res.body.data.token
    await db.project.deleteMany()
  })

  afterAll(async () => {
    await db.project.deleteMany({ where: { id: { in: created } } })
  })

  it("tells an empty portfolio apart from one with only drafts", async () => {
    const listing = async () => (await request(app).get("/api/public/projects")).body
    expect(await listing()).toEqual({ data: [], empty: true })
    const draft = await create({ title: "Hidden work", is_published: false })
    expect(draft.body.data[0].is_published).toBe(false)
    expect(await listing()).toEqual({ data: [], empty: false })
    const all = await admin("get", "projects")
    expect(all.body.data.map((project: any) => project.title)).toEqual(["Hidden work"])
  })

  it("publishes a draft", async () => {
    await admin("patch", `projects/${created[0]}`).send({ is_published: true })
    expect((await publicProjects()).map((project: any) => project.title)).toEqual(["Hidden work"])
  })

  it("builds a link name from the title and keeps it unique", async () => {
    const first = await create({ title: "Relay: AI Désk!" })
    const second = await create({ title: "Relay AI Desk", slug: "" })
    const untranslatable = await create({ title: "ቡና" })
    expect(first.body.data[0].slug).toBe("relay-ai-desk")
    expect(second.body.data[0].slug).toBe("relay-ai-desk-2")
    expect(untranslatable.body.data[0].slug).toBe("project")
  })

  it("rejects a taken or badly formed link name and leaves other edits alone", async () => {
    const taken = await admin("patch", `projects/${created[0]}`).send({ slug: "relay-ai-desk" })
    expect(taken.status).toBe(409)
    expect((await create({ title: "Copy", slug: "relay-ai-desk" })).status).toBe(409)
    expect((await admin("patch", `projects/${created[0]}`).send({ slug: "Not OK" })).status).toBe(400)

    const own = await admin("patch", `projects/${created[1]}`).send({ slug: "relay-ai-desk", title: "Renamed" })
    expect(own.status).toBe(200)
    const titleOnly = await admin("patch", `projects/${created[1]}`).send({ title: "Renamed again" })
    expect(titleOnly.body.data.slug).toBe("relay-ai-desk")
  })

  it("puts new projects first and saves a dragged order", async () => {
    const before = (await publicProjects()).map((project: any) => project.id)
    expect(before).toEqual([...created].reverse())

    const next = [before[2], before[0], before[3], before[1]]
    const saved = await admin("put", "projects/order").send({ ids: next })
    expect(saved.status).toBe(200)
    expect((await publicProjects()).map((project: any) => project.id)).toEqual(next)

    const newest = await create({ title: "Newest" })
    expect((await publicProjects())[0].id).toBe(newest.body.data[0].id)
  })

  it("only accepts a valid order from an admin", async () => {
    expect((await admin("put", "projects/order").send({ ids: ["nope"] })).status).toBe(400)
    expect((await request(app).put("/api/admin/projects/order").send({ ids: created })).status).toBe(401)
  })
})

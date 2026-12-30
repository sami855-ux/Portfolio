import { db } from "../db.js"
import { slugify } from "../utils/slug.js"

export class SlugTakenError extends Error {
  constructor() {
    super("Another project already uses this link name")
  }
}

const slugsStartingWith = async (base: string, ownId?: string) => {
  const rows = await db.project.findMany({
    where: { slug: { startsWith: base }, NOT: ownId ? { id: ownId } : undefined },
    select: { slug: true },
  })
  return rows.map((row) => row.slug)
}

async function resolveSlug(slug: string | undefined, title: string, ownId?: string, reserved: string[] = []) {
  const base = slug || slugify(title) || "project"
  const used = new Set([...(await slugsStartingWith(base, ownId)), ...reserved])
  if (slug && used.has(slug)) throw new SlugTakenError()

  let candidate = base
  for (let count = 2; used.has(candidate); count++) candidate = `${base}-${count}`
  return candidate
}

export async function prepareNewProjects(rows: any[]) {
  const { _min } = await db.project.aggregate({ _min: { displayOrder: true } })
  const start = _min.displayOrder === null ? 1 : _min.displayOrder - rows.length
  const slugs: string[] = []
  for (const row of rows) slugs.push(await resolveSlug(row.slug, row.title, undefined, slugs))
  return rows.map((row, index) => ({ ...row, slug: slugs[index], displayOrder: row.displayOrder ?? start + index }))
}

export async function prepareProjectChanges(id: string, changes: any) {
  if (changes.slug === undefined) return changes
  const title = changes.title ?? (await db.project.findUnique({ where: { id }, select: { title: true } }))?.title ?? ""
  return { ...changes, slug: await resolveSlug(changes.slug, title, id) }
}

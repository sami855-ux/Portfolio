import { apiClient } from "@/lib/api"
import type { Project } from "@/types/api"

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

type Resource =
  | "projects"
  | "skills"
  | "journey_timeline"
  | "contact_links"
  | "floating_cards"
  | "messages"
  | "services"

export const isPersisted = (id?: string): id is string => Boolean(id && UUID.test(id))

export const errorMessage = (error: unknown, fallback = "Something went wrong") =>
  error instanceof Error && error.message ? error.message : fallback

const showsDefaults = (items: { id?: string }[]) => items.length > 0 && items.every((item) => !isPersisted(item.id))

async function storeDefaults<T extends { id?: string }>(resource: Resource, items: Partial<T>[]): Promise<T[]> {
  if (items.length === 0) return []
  const existing = await apiClient.from<T[]>(resource).select("*")
  if (existing.error) throw new Error(existing.error.message)
  if (existing.data?.length) throw new Error("This page is out of date. Refresh it and try again.")
  const { data, error } = await apiClient.from<T[]>(resource).insert(items)
  if (error) throw new Error(error.message)
  return Array.isArray(data) ? data : []
}

export async function saveRecord<T extends { id?: string }>(
  resource: Resource,
  id: string | undefined,
  payload: Partial<T>,
  siblings: T[] = []
): Promise<T> {
  if (showsDefaults(siblings)) {
    const position = siblings.findIndex((item) => item.id === id)
    const items: Partial<T>[] = siblings.map((item, index) => (index === position ? { ...item, ...payload } : item))
    const stored = await storeDefaults<T>(resource, position < 0 ? [...items, payload] : items)
    const saved = stored.at(position)
    if (!saved) throw new Error("The server returned an empty response")
    return saved
  }

  const query = apiClient.from<T>(resource)
  const { data, error } = isPersisted(id)
    ? await query.update(payload).eq("id", id)
    : await query.insert([payload]).select().single()
  if (error) throw new Error(error.message)
  if (!data) throw new Error("The server returned an empty response")
  return data
}

export async function deleteRecord<T extends { id?: string }>(
  resource: Resource,
  id: string | undefined,
  siblings: T[] = []
) {
  if (showsDefaults(siblings)) {
    await storeDefaults<T>(resource, siblings.filter((item) => item.id !== id))
    return
  }
  if (!isPersisted(id)) return
  const { error } = await apiClient.from(resource).delete().eq("id", id)
  if (error) throw new Error(error.message)
}

export async function saveOrder<T extends { id?: string; display_order?: number }>(
  resource: Resource,
  previous: T[],
  next: T[],
  fields: (keyof T)[] = ["display_order"]
) {
  if (showsDefaults(next)) {
    await storeDefaults<T>(resource, next)
    return
  }
  const before = new Map(previous.map((item) => [item.id, item]))
  const changed = next.filter((item) => {
    const old = before.get(item.id)
    return !old || fields.some((field) => old[field] !== item[field])
  })
  await Promise.all(
    changed.map((item) =>
      saveRecord<T>(
        resource,
        item.id,
        Object.fromEntries(fields.map((field) => [field, item[field]])) as Partial<T>
      )
    )
  )
}

export async function saveProjectOrder(projects: Project[]) {
  if (showsDefaults(projects)) {
    await storeDefaults<Project>("projects", projects)
    return
  }
  await apiClient.saveProjectOrder(projects.map((project) => project.id).filter(isPersisted))
}

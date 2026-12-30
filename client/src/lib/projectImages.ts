import type { Project } from "@/types/api"

export const MAX_PROJECT_IMAGES = 30
export const CENTER_POSITION = "50% 50%"

const imagesKey = (id: string) => `portfolio_project_images_${id}`
const coverKey = (id: string) => `portfolio_project_cover_pos_${id}`

const parseImageList = (value: unknown): string[] => {
  if (Array.isArray(value)) return value.filter(Boolean)
  if (typeof value !== "string" || !value.trim()) return []
  try {
    const parsed = JSON.parse(value)
    if (Array.isArray(parsed)) return parsed.filter(Boolean)
  } catch {
    return value.split(",").map((item) => item.trim()).filter(Boolean)
  }
  return [value.trim()]
}

const readBrowserImages = (id?: string): string[] => {
  if (!id) return []
  try {
    return parseImageList(localStorage.getItem(imagesKey(id)))
  } catch {
    return []
  }
}

export const getProjectImages = (project: Project): string[] => {
  const saved = parseImageList(project.images)
  const images = saved.length > 0 ? saved : readBrowserImages(project.id)
  return Array.from(new Set([project.image ?? "", ...images])).filter(Boolean)
}

export const clearBrowserImages = (id: string) => {
  try {
    localStorage.removeItem(imagesKey(id))
    localStorage.removeItem(coverKey(id))
  } catch {
    return
  }
}

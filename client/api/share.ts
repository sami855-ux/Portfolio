import type { IncomingMessage, ServerResponse } from "node:http"

interface Profile {
  full_name?: string
  hero_title?: string
  hero_description?: string
  avatar_url?: string
  site_title?: string
  site_description?: string
  share_image?: string
}

interface Project {
  id: string
  slug?: string | null
  title: string
  description: string
  image?: string
  images?: string[]
}

const FALLBACK: Profile = {
  full_name: "Samuel Tale",
  hero_title: "Full Stack Web and Mobile Developer",
  hero_description: "Turning ideas into sleek, fast, and responsive websites for web and mobile.",
}

const ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }

const escape = (text: string) => text.replace(/[&<>"']/g, (character) => ENTITIES[character])

const shorten = (text: string, limit: number) => {
  const line = text.replace(/\s+/g, " ").trim()
  return line.length > limit ? `${line.slice(0, limit - 1).trimEnd()}…` : line
}

const shareImage = (url: string) =>
  url.startsWith("https://res.cloudinary.com/")
    ? url.replace("/image/upload/", "/image/upload/c_fill,g_auto,w_1200,h_630,f_jpg,q_auto/")
    : url

async function load<T>(path: string): Promise<T | null> {
  const api = process.env.VITE_API_URL?.replace(/\/$/, "")
  if (!api?.startsWith("http")) return null
  try {
    const response = await fetch(`${api}/public/${path}`, { signal: AbortSignal.timeout(6000) })
    if (!response.ok) return null
    return ((await response.json()) as { data: T }).data
  } catch {
    return null
  }
}

export default async function handler(request: IncomingMessage, response: ServerResponse) {
  const host = String(request.headers["x-forwarded-host"] ?? request.headers.host)
  const path = new URL(request.url ?? "/", "https://site.invalid").pathname.replace(/(.)\/$/, "$1")
  const slug = path.match(/^\/projects\/([^/]+)$/)?.[1]

  const [savedProfile, projects] = await Promise.all([
    load<Profile>("profile"),
    slug ? load<Project[]>("projects") : null,
  ])
  const profile = savedProfile ?? FALLBACK
  const name = profile.full_name || "Portfolio"
  const project = projects?.find((item) => item.slug === slug || item.id === slug)
  const page = project?.title ?? { "/projects": "Projects", "/contact": "Contact" }[path]

  const title = page ? `${page} | ${name}` : profile.site_title || `${name} | ${profile.hero_title}`
  const description = shorten(project?.description || profile.site_description || profile.hero_description || "", 200)
  const cover = project?.image || project?.images?.[0]
  const image = cover || profile.share_image || profile.avatar_url
  const url = `https://${host}${path}`

  const tags = [
    ["og:type", project ? "article" : "website"],
    ["og:site_name", name],
    ["og:title", title],
    ["og:description", description],
    ["og:url", url],
    ...(image?.startsWith("https://") ? [["og:image", shareImage(image)]] : []),
    ["twitter:card", image ? "summary_large_image" : "summary"],
  ]

  response.setHeader("Content-Type", "text/html; charset=utf-8")
  response.setHeader("Cache-Control", "no-store")
  response.end(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>${escape(title)}</title>
<meta name="description" content="${escape(description)}">
<link rel="canonical" href="${escape(url)}">
${tags.map(([property, content]) => `<meta property="${property}" content="${escape(content)}">`).join("\n")}
</head>
<body>
<h1>${escape(title)}</h1>
<p>${escape(description)}</p>
</body>
</html>`)
}

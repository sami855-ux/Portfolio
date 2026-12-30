const BULLET_PREFIX =
  /^(\s*(\d+[.):-]\s+|\(\d+\)\s*|\[\d+\]\s*|[-*+•⁃‣▪▫◦⦿→➢✔✓]\s*|\[[ xX]?\]\s*))+/

const stripQuotes = (line: string) => {
  const quoted = line.length >= 2 && /^(".*"|'.*')$/.test(line)
  return quoted ? line.slice(1, -1).trim() : line
}

export function parseBulletPoints(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#") && !line.startsWith("//"))
    .map((line) => stripQuotes(line.replace(BULLET_PREFIX, "").trim()))
    .filter(Boolean)
}

export const cleanBullets = (items: string[] = []) =>
  items.map((item) => item.replace(BULLET_PREFIX, "").trim()).filter(Boolean)

export const looksLikeList = (text: string) =>
  text.trim().includes("\n") || BULLET_PREFIX.test(text.trim())

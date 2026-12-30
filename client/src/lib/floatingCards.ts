import type { FloatingCard } from "@/types/api"

export const CARD_SPOTS = [
  { value: "top-left", label: "Top left" },
  { value: "top-right", label: "Top right" },
  { value: "bottom-left", label: "Bottom left" },
  { value: "bottom-right", label: "Bottom right" },
  { value: "middle-left", label: "Middle left" },
  { value: "middle-right", label: "Middle right" },
] as const

export type CardSpot = (typeof CARD_SPOTS)[number]["value"]

export const spotOf = (card: FloatingCard, index: number): CardSpot =>
  (CARD_SPOTS.find((spot) => spot.value === card.position) ?? CARD_SPOTS[Math.max(index, 0) % CARD_SPOTS.length]).value

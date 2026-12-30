import { motion } from "framer-motion"

import { spotOf, type CardSpot } from "@/lib/floatingCards"
import { cn } from "@/lib/utils"
import type { FloatingCard } from "@/types/api"

const PLACEMENT: Record<CardSpot, string> = {
  "top-left": "right-full top-2 mr-2 items-end",
  "middle-left": "right-full top-1/2 mr-10 -translate-y-1/2 items-end",
  "bottom-left": "right-full bottom-2 mr-2 items-end",
  "top-right": "left-full top-2 ml-2 items-start",
  "middle-right": "left-full top-1/2 ml-10 -translate-y-1/2 items-start",
  "bottom-right": "left-full bottom-2 ml-2 items-start",
}

function Card({ card }: { card: FloatingCard }) {
  return (
    <div className="max-w-60 rounded-2xl bg-white/[0.06] px-4 py-2.5 text-left shadow-xl ring-1 ring-white/10 backdrop-blur-xl">
      <p className="truncate text-[13px] font-semibold text-white">{card.name}</p>
      <p className="truncate text-xs text-zinc-400">{card.title}</p>
    </div>
  )
}

export function CardsAroundPhoto({ cards }: { cards: FloatingCard[] }) {
  const groups = new Map<CardSpot, FloatingCard[]>()
  cards.forEach((card, index) => {
    const spot = spotOf(card, index)
    groups.set(spot, [...(groups.get(spot) ?? []), card])
  })

  return Array.from(groups, ([spot, items], index) => (
    <div key={spot} className={cn("absolute z-10 hidden w-max flex-col gap-2 lg:flex", PLACEMENT[spot])}>
      {items.map((card) => (
        <motion.div
          key={card.id ?? card.name}
          animate={{ y: [0, -7, 0] }}
          transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: index * 0.7 }}
        >
          <Card card={card} />
        </motion.div>
      ))}
    </div>
  ))
}

export function CardRow({ cards, className }: { cards: FloatingCard[]; className?: string }) {
  if (cards.length === 0) return null
  return (
    <div className={cn("mb-8 flex flex-wrap items-center justify-center gap-2", className)}>
      {cards.map((card) => (
        <Card key={card.id ?? card.name} card={card} />
      ))}
    </div>
  )
}

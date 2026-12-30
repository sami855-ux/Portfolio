import { useRef } from "react"
import { Move } from "lucide-react"

import { Panel, Segmented } from "@/components/admin/kit"

const PRESETS = [
  { value: "50% 0%", label: "Top" },
  { value: "50% 50%", label: "Center" },
  { value: "50% 100%", label: "Bottom" },
]

const clamp = (value: number) => Math.max(0, Math.min(100, Math.round(value)))

const parsePosition = (position: string) => {
  const [x, y] = position.split(/\s+/).map(parseFloat)
  return { x: Number.isFinite(x) ? x : 50, y: Number.isFinite(y) ? y : 50 }
}

interface CoverPositionProps {
  image: string
  title: string
  position: string
  onChange: (position: string) => void
}

export function CoverPosition({ image, title, position, onChange }: CoverPositionProps) {
  const drag = useRef<{ startX: number; startY: number; x: number; y: number } | null>(null)
  const { x, y } = parsePosition(position)

  const update = (nextX: number, nextY: number) => onChange(`${clamp(nextX)}% ${clamp(nextY)}%`)

  const start = (event: React.PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { startX: event.clientX, startY: event.clientY, x, y }
  }

  const pan = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return
    const { width, height } = event.currentTarget.getBoundingClientRect()
    update(
      drag.current.x - ((event.clientX - drag.current.startX) / width) * 100,
      drag.current.y - ((event.clientY - drag.current.startY) / height) * 100
    )
  }

  const stop = () => {
    drag.current = null
  }

  const nudge = (event: React.KeyboardEvent) => {
    const steps: Record<string, [number, number]> = {
      ArrowLeft: [-5, 0],
      ArrowRight: [5, 0],
      ArrowUp: [0, -5],
      ArrowDown: [0, 5],
    }
    const step = steps[event.key]
    if (!step) return
    event.preventDefault()
    update(x + step[0], y + step[1])
  }

  return (
    <Panel
      title="Cover crop"
      description="Drag the image to choose which part shows on your project cards."
      actions={<Segmented label="Cover crop presets" value={position} onChange={onChange} options={PRESETS} />}
    >
      <div
        role="group"
        tabIndex={0}
        aria-label={`Cover crop, ${x}% across and ${y}% down. Use the arrow keys to adjust.`}
        onPointerDown={start}
        onPointerMove={pan}
        onPointerUp={stop}
        onPointerCancel={stop}
        onKeyDown={nudge}
        className="group relative aspect-[16/10] w-full max-w-xl cursor-grab touch-none select-none overflow-hidden rounded-lg bg-black active:cursor-grabbing"
      >
        <img
          src={image}
          alt={`${title || "Project"} cover`}
          draggable={false}
          style={{ objectPosition: `${x}% ${y}%` }}
          className="pointer-events-none size-full object-cover"
        />
        <span className="pointer-events-none absolute bottom-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-2 rounded-md bg-black/75 px-2.5 py-1 text-xs tabular-nums text-white">
          <Move className="size-3.5" />
          {x}%, {y}%
        </span>
      </div>
    </Panel>
  )
}

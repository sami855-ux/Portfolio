import { useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { ChevronLeft, ChevronRight, Layers, Maximize2 } from "lucide-react"

import { SleekLightbox } from "@/components/SleekLightbox"
import { CENTER_POSITION } from "@/lib/projectImages"
import { cn } from "@/lib/utils"

interface ProjectGalleryProps {
  title: string
  images: string[]
  coverPosition?: string
  stageClassName?: string
}

const arrow =
  "absolute top-1/2 z-20 flex size-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white opacity-0 shadow-lg transition-opacity duration-200 hover:bg-black/90 focus-visible:opacity-100 group-hover/img:opacity-100"

export function ProjectGallery({ title, images, coverPosition, stageClassName }: ProjectGalleryProps) {
  const [index, setIndex] = useState(0)
  const [expanded, setExpanded] = useState(false)
  const active = images[index] ? index : 0
  const several = images.length > 1
  const step = (by: number) => setIndex((active + by + images.length) % images.length)

  return (
    <div className="w-full min-w-0 space-y-3">
      <div
        className={cn(
          "group/img relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-black/50 shadow-xl ring-1 ring-white/[0.08]",
          stageClassName
        )}
      >
        <button
          type="button"
          onClick={() => setExpanded(true)}
          aria-label={`Expand photos of ${title}`}
          className="absolute inset-0 cursor-pointer"
        >
          <AnimatePresence mode="wait">
            <motion.img
              key={images[active]}
              src={images[active]}
              alt={title}
              loading="lazy"
              decoding="async"
              initial={{ opacity: 0.8 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
              style={{ objectPosition: active === 0 ? coverPosition || CENTER_POSITION : CENTER_POSITION }}
              className="size-full object-cover transition-transform duration-700 ease-out group-hover/img:scale-105"
            />
          </AnimatePresence>
          <span className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 backdrop-blur-[1px] transition-opacity duration-300 group-hover/img:opacity-100">
            <span className="flex items-center gap-1.5 rounded-full bg-black/60 px-3.5 py-1.5 text-xs font-medium text-white shadow-lg">
              <Maximize2 className="size-3.5 text-emerald-400" /> Expand
            </span>
          </span>
        </button>

        {several && (
          <>
            <span className="pointer-events-none absolute right-3 top-3 z-10 flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-0.5 text-[11px] font-medium text-white shadow-lg backdrop-blur-md">
              <Layers className="size-3 text-emerald-400" />
              {active + 1}/{images.length}
            </span>
            <button type="button" aria-label="Previous photo" onClick={() => step(-1)} className={cn(arrow, "left-2.5")}>
              <ChevronLeft className="size-4" />
            </button>
            <button type="button" aria-label="Next photo" onClick={() => step(1)} className={cn(arrow, "right-2.5")}>
              <ChevronRight className="size-4" />
            </button>
          </>
        )}
      </div>

      {several && (
        <div className="flex max-w-full flex-wrap items-center gap-2 pt-1">
          {images.map((image, position) => (
            <button
              key={image}
              type="button"
              aria-label={`Show photo ${position + 1}`}
              aria-pressed={position === active}
              onClick={() => setIndex(position)}
              className={cn(
                "h-10 w-16 shrink-0 cursor-pointer overflow-hidden rounded-lg transition-all duration-300",
                position === active ? "scale-105 ring-2 ring-emerald-400" : "opacity-40 hover:opacity-100"
              )}
            >
              <img src={image} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
            </button>
          ))}
        </div>
      )}

      <SleekLightbox
        isOpen={expanded}
        onClose={() => setExpanded(false)}
        images={images}
        activeIdx={active}
        onIndexChange={setIndex}
        title={title}
      />
    </div>
  )
}

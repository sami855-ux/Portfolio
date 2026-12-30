import * as React from "react"
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  defaultDropAnimationSideEffects,
  useSensor,
  useSensors,
  type DropAnimation,
} from "@dnd-kit/core"
import {
  SortableContext,
  arrayMove,
  defaultAnimateLayoutChanges,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
  type AnimateLayoutChanges,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { motion, useReducedMotion } from "framer-motion"
import { GripVertical } from "lucide-react"

import { cn } from "@/lib/utils"

type Layout = "grid" | "list"

interface DragHandle {
  ref: (element: HTMLElement | null) => void
  props: React.HTMLAttributes<HTMLElement>
}

interface SortableGridProps<T> {
  items: T[]
  layout: Layout
  getId: (item: T) => string
  getLabel: (item: T, index: number) => string
  onMove: (from: number, to: number) => void
  className?: string
  children: (item: T, index: number, handle: DragHandle) => React.ReactNode
}

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)"
const LIFT: Record<Layout, number> = { grid: 1.05, list: 1.015 }
const STATIC_HANDLE: DragHandle = { ref: () => undefined, props: {} }

const animateLayoutChanges: AnimateLayoutChanges = (args) => defaultAnimateLayoutChanges({ ...args, wasDragging: true })

const settle: DropAnimation = {
  duration: 320,
  easing: EASE,
  keyframes: ({ active, dragOverlay, transform: { initial, final } }) => [
    { transform: CSS.Transform.toString(initial) },
    {
      transform: CSS.Transform.toString({
        x: final.x - (dragOverlay.rect.width - active.rect.width) / 2,
        y: final.y - (dragOverlay.rect.height - active.rect.height) / 2,
        scaleX: active.rect.width / dragOverlay.rect.width,
        scaleY: active.rect.height / dragOverlay.rect.height,
      }),
    },
  ],
  sideEffects: defaultDropAnimationSideEffects({ styles: { active: { opacity: "0" } } }),
}

export function SortableGrid<T>({
  items,
  layout,
  getId,
  getLabel,
  onMove,
  className,
  children,
}: SortableGridProps<T>) {
  const reducedMotion = useReducedMotion()
  const [activeId, setActiveId] = React.useState<string | null>(null)
  const [overId, setOverId] = React.useState<string | null>(null)
  const [moved, setMoved] = React.useState<{ source: T[]; items: T[] } | null>(null)
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const ordered = moved?.source === items ? moved.items : items
  const ids = ordered.map(getId)
  const active = ordered.find((item) => getId(item) === activeId)
  const scale = reducedMotion ? 1 : LIFT[layout]

  const reset = () => {
    setActiveId(null)
    setOverId(null)
  }

  const drop = (from: number, to: number) => {
    reset()
    if (from < 0 || to < 0 || from === to) return
    setMoved({ source: items, items: arrayMove(ordered, from, to) })
    onMove(from, to)
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={({ active }) => setActiveId(String(active.id))}
      onDragOver={({ over }) => setOverId(over ? String(over.id) : null)}
      onDragCancel={reset}
      onDragEnd={({ active, over }) => drop(ids.indexOf(String(active.id)), over ? ids.indexOf(String(over.id)) : -1)}
    >
      <SortableContext items={ids} strategy={layout === "grid" ? rectSortingStrategy : verticalListSortingStrategy}>
        <ul className={className}>
          {ordered.map((item, index) => (
            <SortableItem key={ids[index]} id={ids[index]} label={getLabel(item, index)}>
              {(handle, position) => children(item, position, handle)}
            </SortableItem>
          ))}
        </ul>
      </SortableContext>

      <DragOverlay dropAnimation={reducedMotion ? null : settle} zIndex={60}>
        {active && activeId && (
          <motion.div
            initial={{ scale: 1, boxShadow: "0 0 0 rgb(0 0 0 / 0)" }}
            animate={{ scale, boxShadow: "0 24px 48px -12px rgb(0 0 0 / 0.8)" }}
            transition={{ type: "spring", stiffness: 420, damping: 28 }}
            className={cn("cursor-grabbing rounded-lg", layout === "list" && "bg-popover")}
          >
            {children(active, ids.indexOf(overId ?? activeId), STATIC_HANDLE)}
          </motion.div>
        )}
      </DragOverlay>
    </DndContext>
  )
}

interface SortableItemProps {
  id: string
  label: string
  children: (handle: DragHandle, position: number) => React.ReactNode
}

function SortableItem({ id, label, children }: SortableItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
    index,
    newIndex,
  } = useSortable({ id, animateLayoutChanges, transition: { duration: 320, easing: EASE } })

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className="relative min-w-0"
    >
      <div className={cn(isDragging && "opacity-0")}>
        {children(
          {
            ref: setActivatorNodeRef,
            props: { ...attributes, ...listeners, "aria-label": `Drag to move ${label}` },
          },
          newIndex < 0 ? index : newIndex
        )}
      </div>
      {isDragging && (
        <span
          aria-hidden
          data-drop-slot
          className="absolute inset-0 rounded-lg bg-emerald-400/5 outline-1 -outline-offset-1 outline-dashed outline-emerald-400/50"
        />
      )}
    </li>
  )
}

export function DragGrip({ handle, className }: { handle: DragHandle; className?: string }) {
  return (
    <button
      type="button"
      ref={handle.ref}
      {...handle.props}
      title="Drag to reorder"
      className={cn(
        "inline-flex h-8 w-6 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground/60 transition-colors hover:text-foreground active:cursor-grabbing",
        className
      )}
    >
      <GripVertical className="size-4" />
    </button>
  )
}

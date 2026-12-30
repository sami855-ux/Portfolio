import { useRef, useState } from "react"
import { arrayMove } from "@dnd-kit/sortable"
import { ImagePlus, Loader2, Trash2, Upload } from "lucide-react"
import { toast } from "sonner"

import { EmptyState, IconButton, Panel } from "@/components/admin/kit"
import { SortableGrid } from "@/components/admin/SortableGrid"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { uploadImages } from "@/lib/api"
import { MAX_PROJECT_IMAGES } from "@/lib/projectImages"
import { cn } from "@/lib/utils"

const UPLOAD_BATCH = 20

interface PhotoOrganizerProps {
  images: string[]
  coverPosition: string
  onChange: (update: (images: string[]) => string[]) => void
}

export function PhotoOrganizer({ images, coverPosition, onChange }: PhotoOrganizerProps) {
  const fileInput = useRef<HTMLInputElement>(null)
  const [url, setUrl] = useState("")
  const [uploading, setUploading] = useState(false)
  const room = MAX_PROJECT_IMAGES - images.length

  const append = (added: string[]) =>
    onChange((current) => Array.from(new Set([...current, ...added])).slice(0, MAX_PROJECT_IMAGES))

  const remove = (image: string) => onChange((current) => current.filter((item) => item !== image))

  const addUrl = () => {
    const value = url.trim()
    if (!value) return
    if (images.includes(value)) {
      toast.error("That photo is already in this project")
      return
    }
    append([value])
    setUrl("")
  }

  const upload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? [])
    event.target.value = ""
    if (selected.length === 0) return

    const files = selected.slice(0, Math.min(room, UPLOAD_BATCH))
    if (files.length < selected.length) {
      toast.info(`Uploading the first ${files.length} of ${selected.length} photos`)
    }

    setUploading(true)
    const result = await uploadImages(files, "portfolio-images", "projects")
    setUploading(false)

    if (!result.success) {
      toast.error(result.error || "Upload failed")
      return
    }
    append(result.urls)
    if (result.urls.length < files.length) {
      toast.error(`${files.length - result.urls.length} of ${files.length} photos failed to upload`)
    } else {
      toast.success(`${result.urls.length} ${result.urls.length === 1 ? "photo" : "photos"} added at the end`)
    }
  }

  return (
    <Panel
      stacked
      title="Photos"
      description="Drag photos into the order you want. The first one is the cover."
      actions={
        <>
          <span className="mr-1 text-xs tabular-nums text-muted-foreground">
            {images.length} of {MAX_PROJECT_IMAGES}
          </span>
          <input
            ref={fileInput}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            multiple
            onChange={upload}
            className="hidden"
            aria-label="Upload photos"
          />
          <Button
            type="button"
            size="sm"
            disabled={uploading || room <= 0}
            onClick={() => fileInput.current?.click()}
            className="cursor-pointer"
          >
            {uploading ? <Loader2 className="animate-spin" /> : <Upload />}
            {uploading ? "Uploading" : "Upload photos"}
          </Button>
        </>
      }
    >
      {images.length === 0 ? (
        <EmptyState
          icon={ImagePlus}
          title="No photos yet"
          description="Upload several at once or paste an image URL below. JPEG, PNG, WebP or AVIF, up to 8 MB each."
        />
      ) : (
        <SortableGrid
          items={images}
          layout="grid"
          getId={(image) => image}
          getLabel={(_, index) => `photo ${index + 1}`}
          onMove={(from, to) => onChange((current) => arrayMove(current, from, to))}
          className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4"
        >
          {(image, index, handle) => {
            const isCover = index === 0
            return (
              <div className="group relative">
                <div
                  ref={handle.ref}
                  {...handle.props}
                  className="aspect-[16/10] cursor-grab touch-manipulation select-none overflow-hidden rounded-lg bg-muted active:cursor-grabbing"
                >
                  <img
                    src={image}
                    alt={`Photo ${index + 1}`}
                    draggable={false}
                    style={{ objectPosition: isCover ? coverPosition : "50% 50%" }}
                    className="pointer-events-none size-full object-cover"
                  />
                </div>
                <span
                  className={cn(
                    "pointer-events-none absolute left-2 top-2 inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-black/75 px-2 text-xs font-semibold tabular-nums text-white transition-colors duration-200",
                    isCover && "bg-emerald-400 text-zinc-950"
                  )}
                >
                  {isCover ? "1 · Cover" : index + 1}
                </span>
                <IconButton
                  label={`Remove photo ${index + 1}`}
                  icon={Trash2}
                  onClick={() => remove(image)}
                  className="absolute right-2 top-2 bg-black/75 text-white hover:bg-red-500 hover:text-white focus-visible:opacity-100 group-hover:opacity-100 pointer-fine:opacity-0"
                />
              </div>
            )
          }}
        </SortableGrid>
      )}

      <div className="flex max-w-xl gap-2">
        <Input
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return
            event.preventDefault()
            addUrl()
          }}
          placeholder="Or paste an image URL"
          aria-label="Image URL"
        />
        <Button
          type="button"
          variant="outline"
          onClick={addUrl}
          disabled={!url.trim() || room <= 0}
          className="cursor-pointer"
        >
          Add
        </Button>
      </div>
    </Panel>
  )
}

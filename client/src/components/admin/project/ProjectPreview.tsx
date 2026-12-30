import { createPortal } from "react-dom"
import { ArrowLeft } from "lucide-react"

import { Footer } from "@/components/Footer"
import Header from "@/components/Header"
import { ProjectDetail } from "@/components/project/ProjectDetail"
import { Button } from "@/components/ui/button"
import type { Project } from "@/types/api"

interface ProjectPreviewProps {
  project: Project
  note: string
  onClose: () => void
}

export function ProjectPreview({ project, note, onClose }: ProjectPreviewProps) {
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Project preview" className="fixed inset-0 z-50 flex flex-col bg-[#141414]">
      <div className="admin flex h-14 shrink-0 items-center justify-between gap-4 border-b px-4 sm:px-6">
        <p className="min-w-0 truncate text-[13px] text-muted-foreground">
          <span className="font-medium text-foreground">Preview</span>
          <span className="ml-3">{note}</span>
        </p>
        <Button autoFocus type="button" variant="outline" size="sm" onClick={onClose} className="cursor-pointer">
          <ArrowLeft /> Back to editing
        </Button>
      </div>
      <div className="relative min-h-0 flex-1 [transform:translateZ(0)]">
        <div inert>
          <Header />
        </div>
        <div className="h-full overflow-y-auto overscroll-contain text-white">
          <main className="mx-auto w-full max-w-5xl px-4 pb-12 pt-28 sm:px-6 sm:pt-36 lg:px-8">
            <ProjectDetail project={project} />
          </main>
          <div inert>
            <Footer />
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}

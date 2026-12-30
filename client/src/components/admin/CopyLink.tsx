import { useState } from "react"
import { Check, Link2 } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface CopyLinkProps {
  url: string
  label: string
  iconOnly?: boolean
  className?: string
}

export function CopyLink({ url, label, iconOnly, className }: CopyLinkProps) {
  const [copied, setCopied] = useState(false)
  const Icon = copied ? Check : Link2

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      toast.success("Link copied")
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error(`Could not copy. The link is ${url}`)
    }
  }

  return (
    <Button
      type="button"
      variant={iconOnly ? "ghost" : "outline"}
      size={iconOnly ? "icon" : "default"}
      title={label}
      aria-label={label}
      onClick={copy}
      className={cn("cursor-pointer", iconOnly && "size-8 text-muted-foreground", className)}
    >
      <Icon className={cn(copied && "text-emerald-400")} />
      {!iconOnly && "Copy link"}
    </Button>
  )
}

import { Link } from "react-router-dom"
import { ArrowLeft } from "lucide-react"

import { ErrorBanner } from "@/components/admin/kit"

interface AuthCardProps {
  title: string
  description: string
  error: string
  backTo: string
  backLabel: string
  children: React.ReactNode
}

export function AuthCard({ title, description, error, backTo, backLabel, children }: AuthCardProps) {
  return (
    <div className="admin flex min-h-dvh items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-6">
        <Link
          to={backTo}
          className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" /> {backLabel}
        </Link>
        <div className="space-y-6">
          <div className="space-y-1">
            <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
            <p className="text-[13px] text-muted-foreground">{description}</p>
          </div>
          {error && <ErrorBanner message={error} />}
          {children}
        </div>
      </div>
    </div>
  )
}

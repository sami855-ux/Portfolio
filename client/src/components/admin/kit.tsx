import * as React from "react"
import { Loader2, X, AlertCircle, type LucideIcon } from "lucide-react"
import { toast } from "sonner"

import { AlertDialog } from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet"
import { Switch } from "@/components/ui/switch"
import { errorMessage } from "@/lib/adminRecords"
import { cn } from "@/lib/utils"

interface PageHeaderProps {
  title: string
  description?: string
  actions?: React.ReactNode
}

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0 space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

interface PanelProps {
  title: string
  description?: React.ReactNode
  actions?: React.ReactNode
  stacked?: boolean
  className?: string
  bodyClassName?: string
  children: React.ReactNode
}

export function Panel({ title, description, actions, stacked, className, bodyClassName, children }: PanelProps) {
  return (
    <section
      className={cn(
        "grid grid-cols-1 gap-x-12 gap-y-5 border-t pt-8 first:border-t-0 first:pt-0",
        !stacked && "lg:grid-cols-[14rem_minmax(0,1fr)]",
        className
      )}
    >
      <div
        className={cn(
          "flex flex-col items-start gap-3",
          stacked && "sm:flex-row sm:items-center sm:justify-between"
        )}
      >
        <div className="min-w-0 space-y-1">
          <h2 className="text-sm font-semibold">{title}</h2>
          {description && <p className="text-[13px] leading-relaxed text-muted-foreground">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
      <div className={cn("min-w-0 space-y-5", bodyClassName)}>{children}</div>
    </section>
  )
}

interface FieldProps {
  label: string
  hint?: React.ReactNode
  required?: boolean
  group?: boolean
  className?: string
  children: React.ReactNode
}

export function Field({ label, hint, required, group, className, children }: FieldProps) {
  const Wrapper = group ? "div" : "label"
  return (
    <Wrapper className={cn("block space-y-2", className)}>
      <span className="block text-[13px] font-medium">
        {label}
        {required && <span className="ml-0.5 text-emerald-400">*</span>}
      </span>
      {children}
      {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
    </Wrapper>
  )
}

export function NativeSelect({ className, ...props }: React.ComponentProps<"select">) {
  return (
    <select
      className={cn(
        "h-9 w-full cursor-pointer rounded-md border border-input bg-input/30 px-2.5 text-sm outline-none",
        className
      )}
      {...props}
    />
  )
}

interface SwitchRowProps {
  label: string
  description: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
}

export function SwitchRow({ label, description, checked, onCheckedChange }: SwitchRowProps) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 py-1">
      <span className="space-y-0.5">
        <span className="block text-[13px] font-medium">{label}</span>
        <span className="block text-xs text-muted-foreground">{description}</span>
      </span>
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
    </label>
  )
}

interface IconButtonProps extends React.ComponentProps<"button"> {
  label: string
  icon: LucideIcon
  danger?: boolean
}

export function IconButton({ label, icon: Icon, danger, className, ...props }: IconButtonProps) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      className={cn(
        "inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:pointer-events-none disabled:opacity-30",
        danger && "hover:bg-red-500/10 hover:text-red-400",
        className
      )}
      {...props}
    >
      <Icon className="size-4" />
    </button>
  )
}

export function StatusDot({ active, label }: { active: boolean; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
      <span className={cn("size-1.5 rounded-full", active ? "bg-emerald-400" : "bg-zinc-600")} />
      {label}
    </span>
  )
}

interface SegmentedProps<T extends string> {
  label: string
  value: T
  onChange: (value: T) => void
  options: { value: T; label: string; count?: number }[]
  className?: string
}

export function Segmented<T extends string>({ label, value, onChange, options, className }: SegmentedProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn("inline-flex max-w-full flex-wrap gap-1", className)}
    >
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md px-3 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground",
              active && "bg-accent text-foreground"
            )}
          >
            {option.label}
            {option.count !== undefined && (
              <span className="text-xs tabular-nums text-muted-foreground">{option.count}</span>
            )}
          </button>
        )
      })}
    </div>
  )
}

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description?: string
  action?: React.ReactNode
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-1 px-6 py-16 text-center">
      <Icon className="mb-2 size-6 text-muted-foreground" />
      <p className="text-sm font-medium">{title}</p>
      {description && <p className="max-w-sm text-[13px] text-muted-foreground">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function PageLoader() {
  return (
    <div className="flex h-64 items-center justify-center" role="status" aria-label="Loading">
      <Loader2 className="size-5 animate-spin text-muted-foreground" />
    </div>
  )
}

export function ErrorBanner({ message, onDismiss }: { message: string; onDismiss?: () => void }) {
  return (
    <div
      role="alert"
      className="flex items-center gap-3 rounded-lg border border-red-500/25 bg-red-500/10 px-4 py-3 text-[13px] text-red-300"
    >
      <AlertCircle className="size-4 shrink-0" />
      <span className="flex-1">{message}</span>
      {onDismiss && <IconButton label="Dismiss" icon={X} onClick={onDismiss} className="size-6 text-red-300" />}
    </div>
  )
}

interface SaveButtonProps extends React.ComponentProps<typeof Button> {
  saving: boolean
}

export function SaveButton({ saving, disabled, children, ...props }: SaveButtonProps) {
  return (
    <Button type="submit" disabled={saving || disabled} className="cursor-pointer" {...props}>
      {saving && <Loader2 className="animate-spin" />}
      {saving ? "Saving" : children}
    </Button>
  )
}

interface FormSheetProps {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  submitLabel: string
  saving: boolean
  onSubmit: () => void
  children: React.ReactNode
}

export function FormSheet({
  open,
  onClose,
  title,
  description,
  submitLabel,
  saving,
  onSubmit,
  children,
}: FormSheetProps) {
  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
      <SheetContent className="sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
          {description && <SheetDescription>{description}</SheetDescription>}
        </SheetHeader>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            onSubmit()
          }}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">{children}</div>
          <div className="flex justify-end gap-2 border-t px-6 py-4">
            <Button type="button" variant="outline" onClick={onClose} className="cursor-pointer">
              Cancel
            </Button>
            <SaveButton saving={saving}>{submitLabel}</SaveButton>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  )
}

interface ConfirmDeleteProps {
  noun: string
  name?: string
  open: boolean
  onClose: () => void
  onConfirm: () => Promise<void>
}

export function ConfirmDelete({ noun, name, open, onClose, onConfirm }: ConfirmDeleteProps) {
  const [deleting, setDeleting] = React.useState(false)
  const [error, setError] = React.useState("")

  const close = () => {
    setError("")
    onClose()
  }

  const confirm = async () => {
    setDeleting(true)
    setError("")
    try {
      await onConfirm()
      toast.success(`${noun.charAt(0).toUpperCase()}${noun.slice(1)} deleted`)
      onClose()
    } catch (err) {
      setError(errorMessage(err, `Could not delete this ${noun}`))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => !next && close()}
      variant="danger"
      title={`Delete ${noun}?`}
      description={`${name ? `"${name}"` : `This ${noun}`} will be removed permanently.`}
      confirmText="Delete"
      onConfirm={confirm}
      isLoading={deleting}
      isError={Boolean(error)}
      errorTitle="Could not delete"
      errorMessage={error}
    />
  )
}

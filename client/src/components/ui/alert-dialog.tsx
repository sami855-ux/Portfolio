import * as React from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  Info,
  Loader2,
  X,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

export type AlertDialogVariant = "danger" | "warning" | "info" | "success" | "default"

export interface AlertDialogProps {
  /** Controls open state of the dialog */
  open: boolean
  /** Callback fired when the open state changes */
  onOpenChange?: (open: boolean) => void
  /** Title of the alert dialog */
  title?: React.ReactNode
  /** Description or subtitle text */
  description?: React.ReactNode
  /** Custom icon override */
  icon?: React.ReactNode
  /** Dialog variant theme (danger, warning, info, success, default) */
  variant?: AlertDialogVariant
  /** Primary action button label */
  confirmText?: string
  /** Secondary cancel button label */
  cancelText?: string
  /** Callback triggered when confirming action */
  onConfirm?: () => void | Promise<void>
  /** Callback triggered when canceling or closing */
  onCancel?: () => void
  /** Loading state indicator */
  isLoading?: boolean
  /** Custom text to display during loading state */
  loadingText?: string
  /** Error state indicator */
  isError?: boolean
  /** Error heading text */
  errorTitle?: string
  /** Detailed error message to display */
  errorMessage?: React.ReactNode
  /** Show/hide cancel button */
  showCancelButton?: boolean
  /** Show/hide confirm button */
  showConfirmButton?: boolean
  /** Show/hide top close button */
  showCloseButton?: boolean
  /** Enable closing when backdrop/overlay is clicked */
  closeOnOverlayClick?: boolean
  /** Custom footer node to override default buttons */
  customFooter?: React.ReactNode
  /** Custom children element rendered inside the dialog body */
  children?: React.ReactNode
  /** Additional container class names */
  className?: string
  /** Additional backdrop overlay class names */
  overlayClassName?: string
  /** Additional card content class names */
  contentClassName?: string
  /** Props forwarded to confirm button */
  confirmButtonProps?: React.ComponentProps<typeof Button>
  /** Props forwarded to cancel button */
  cancelButtonProps?: React.ComponentProps<typeof Button>
}

export function AlertDialog({
  open,
  onOpenChange,
  title = "Are you sure?",
  description,
  icon,
  variant = "default",
  confirmText = "Confirm",
  cancelText = "Cancel",
  onConfirm,
  onCancel,
  isLoading = false,
  loadingText = "Working",
  isError = false,
  errorTitle = "Action Failed",
  errorMessage,
  showCancelButton = true,
  showConfirmButton = true,
  showCloseButton = true,
  closeOnOverlayClick = true,
  customFooter,
  children,
  className,
  overlayClassName,
  contentClassName,
  confirmButtonProps,
  cancelButtonProps,
}: AlertDialogProps) {
  const handleClose = React.useCallback(() => {
    if (isLoading) return
    onCancel?.()
    onOpenChange?.(false)
  }, [isLoading, onCancel, onOpenChange])

  const handleConfirm = React.useCallback(async () => {
    if (isLoading) return
    try {
      await onConfirm?.()
    } catch {
      // Error handling managed via isError or external state
    }
  }, [isLoading, onConfirm])

  // Handle escape key press
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) {
        handleClose()
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [open, handleClose])

  const variantStyles = {
    danger: {
      iconBg: "bg-red-500/10 text-red-400",
      icon: <AlertTriangle className="size-5" />,
      confirmBtn: "bg-red-600 text-white hover:bg-red-500",
    },
    warning: {
      iconBg: "bg-amber-500/10 text-amber-400",
      icon: <AlertTriangle className="size-5" />,
      confirmBtn: "",
    },
    success: {
      iconBg: "bg-emerald-500/10 text-emerald-400",
      icon: <CheckCircle2 className="size-5" />,
      confirmBtn: "",
    },
    info: {
      iconBg: "bg-secondary text-foreground",
      icon: <Info className="size-5" />,
      confirmBtn: "",
    },
    default: {
      iconBg: "bg-secondary text-foreground",
      icon: <AlertCircle className="size-5" />,
      confirmBtn: "",
    },
  }

  const currentVariant = variantStyles[variant] || variantStyles.default

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="alert-dialog-wrapper"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: "easeInOut" }}
          onClick={() => closeOnOverlayClick && handleClose()}
          className={cn(
            "fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-[2px]",
            className,
            overlayClassName
          )}
        >
          {/* Modal Dialog Content */}
          <motion.div
            key="alert-dialog-modal"
            role="alertdialog"
            aria-modal="true"
            initial={{ opacity: 0, scale: 0.97, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className={cn(
              "relative z-10 w-full max-w-md space-y-5 overflow-hidden rounded-xl border bg-popover p-6 text-popover-foreground shadow-2xl",
              contentClassName
            )}
          >
            {/* Top Close Button */}
            {showCloseButton && !isLoading && (
              <button
                type="button"
                onClick={handleClose}
                className="absolute top-4 right-4 inline-flex size-8 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            )}

            {/* Header with Icon */}
            <div className="flex items-start gap-4">
              <div
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-lg",
                  currentVariant.iconBg
                )}
              >
                {icon || currentVariant.icon}
              </div>

              <div className="space-y-1 pr-6 flex-1 min-w-0">
                {title && <h3 className="text-base font-semibold leading-snug">{title}</h3>}
                {description && (
                  <p className="text-[13px] leading-relaxed text-muted-foreground">{description}</p>
                )}
              </div>
            </div>

            {/* Body Children */}
            {children && <div className="text-[13px] text-muted-foreground">{children}</div>}

            {/* Error Banner State */}
            {isError && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-1 rounded-lg border border-red-500/25 bg-red-500/10 p-3 text-[13px] text-red-300"
              >
                <div className="flex items-center gap-1.5 font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {errorTitle}
                </div>
                {errorMessage && <div className="text-xs leading-relaxed opacity-90">{errorMessage}</div>}
              </motion.div>
            )}

            {/* Action Footer */}
            {customFooter ? (
              customFooter
            ) : (
              <div className="flex items-center justify-end gap-2">
                {showCancelButton && (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isLoading}
                    onClick={handleClose}
                    className="cursor-pointer"
                    {...cancelButtonProps}
                  >
                    {cancelText}
                  </Button>
                )}

                {showConfirmButton && (
                  <Button
                    type="button"
                    disabled={isLoading}
                    onClick={handleConfirm}
                    className={cn(
                      "cursor-pointer",
                      currentVariant.confirmBtn,
                      confirmButtonProps?.className
                    )}
                    {...confirmButtonProps}
                  >
                    {isLoading && <Loader2 className="animate-spin" />}
                    {isLoading ? loadingText : confirmText}
                  </Button>
                )}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

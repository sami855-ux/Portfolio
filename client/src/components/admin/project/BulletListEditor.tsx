import { useRef, useState } from "react"
import { Plus, X } from "lucide-react"

import { IconButton, Panel, Segmented } from "@/components/admin/kit"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { looksLikeList, parseBulletPoints } from "@/lib/bulletPoints"

interface BulletListEditorProps {
  title: string
  description: string
  itemLabel: string
  placeholder: string
  items: string[]
  onChange: (items: string[]) => void
}

export function BulletListEditor({
  title,
  description,
  itemLabel,
  placeholder,
  items,
  onChange,
}: BulletListEditorProps) {
  const list = useRef<HTMLOListElement>(null)
  const [mode, setMode] = useState<"list" | "text">("list")
  const [text, setText] = useState("")
  const rows = items.length > 0 ? items : [""]

  const focusRow = (index: number, atEnd = false) => {
    requestAnimationFrame(() => {
      const input = list.current?.querySelectorAll("input")[index]
      const caret = atEnd ? (input?.value.length ?? 0) : 0
      input?.focus()
      input?.setSelectionRange(caret, caret)
    })
  }

  const changeMode = (next: "list" | "text") => {
    if (next === "text") setText(items.filter(Boolean).join("\n"))
    setMode(next)
  }

  const replace = (index: number, ...values: string[]) =>
    onChange([...rows.slice(0, index), ...values, ...rows.slice(index + 1)])

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    const { value, selectionStart } = event.currentTarget
    if (event.key === "Enter") {
      event.preventDefault()
      const caret = selectionStart ?? value.length
      replace(index, value.slice(0, caret), value.slice(caret))
      focusRow(index + 1)
    }
    if (event.key === "Backspace" && !value && rows.length > 1) {
      event.preventDefault()
      replace(index)
      focusRow(Math.max(0, index - 1), true)
    }
  }

  const handlePaste = (event: React.ClipboardEvent<HTMLInputElement>, index: number) => {
    const pasted = event.clipboardData.getData("text")
    if (!looksLikeList(pasted)) return
    const parsed = parseBulletPoints(pasted)
    if (parsed.length === 0) return
    event.preventDefault()
    replace(index, ...(rows[index].trim() ? [rows[index], ...parsed] : parsed))
  }

  return (
    <Panel
      title={title}
      description={description}
      actions={
        <Segmented
          label={`${title} editing mode`}
          value={mode}
          onChange={changeMode}
          options={[
            { value: "list", label: "List" },
            { value: "text", label: "Paste text" },
          ]}
        />
      }
    >
      {mode === "text" ? (
        <div className="space-y-2">
          <Textarea
            rows={6}
            value={text}
            aria-label={title}
            placeholder={`${placeholder}\nOne per line. Bullets and numbers are removed for you.`}
            onChange={(event) => {
              setText(event.target.value)
              onChange(parseBulletPoints(event.target.value))
            }}
          />
          <p className="text-xs text-muted-foreground">
            {items.filter(Boolean).length} {items.filter(Boolean).length === 1 ? "item" : "items"}, one per line
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <ol ref={list} className="space-y-2">
            {rows.map((item, index) => (
              <li key={index} className="flex items-center gap-2">
                <span className="w-5 shrink-0 text-right text-xs tabular-nums text-muted-foreground">{index + 1}</span>
                <Input
                  value={item}
                  aria-label={`${itemLabel} ${index + 1}`}
                  placeholder={index === 0 ? placeholder : undefined}
                  onChange={(event) => replace(index, event.target.value)}
                  onKeyDown={(event) => handleKeyDown(event, index)}
                  onPaste={(event) => handlePaste(event, index)}
                />
                <IconButton label={`Remove ${itemLabel.toLowerCase()} ${index + 1}`} icon={X} danger onClick={() => replace(index)} />
              </li>
            ))}
          </ol>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              onChange([...rows, ""])
              focusRow(rows.length)
            }}
            className="ml-7 cursor-pointer text-muted-foreground"
          >
            <Plus /> Add {itemLabel.toLowerCase()}
          </Button>
        </div>
      )}
    </Panel>
  )
}

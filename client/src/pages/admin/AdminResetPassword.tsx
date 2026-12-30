import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { toast } from "sonner"

import { AuthCard } from "@/components/admin/AuthCard"
import { Field, SaveButton } from "@/components/admin/kit"
import { Input } from "@/components/ui/input"
import { apiClient } from "@/lib/api"

const MIN_LENGTH = 10

export default function AdminResetPassword() {
  const navigate = useNavigate()
  const [currentPassword, setCurrentPassword] = useState("")
  const [password, setPassword] = useState("")
  const [confirmation, setConfirmation] = useState("")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  const save = async (event: React.FormEvent) => {
    event.preventDefault()
    if (password !== confirmation) {
      setError("The new passwords do not match.")
      return
    }
    if (password.length < MIN_LENGTH) {
      setError(`Use at least ${MIN_LENGTH} characters.`)
      return
    }

    setSaving(true)
    setError("")
    const result = await apiClient.auth.updateUser({ password, currentPassword })
    setSaving(false)
    if (result.error) {
      setError(result.error.message)
      return
    }
    toast.success("Password updated")
    navigate("/admin")
  }

  return (
    <AuthCard
      title="Change password"
      description={`Use at least ${MIN_LENGTH} characters.`}
      error={error}
      backTo="/admin"
      backLabel="Back to admin"
    >
      <form onSubmit={save} className="space-y-5">
        <Field label="Current password">
          <Input
            type="password"
            autoComplete="current-password"
            required
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
          />
        </Field>
        <Field label="New password">
          <Input
            type="password"
            autoComplete="new-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </Field>
        <Field label="Confirm new password">
          <Input
            type="password"
            autoComplete="new-password"
            required
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
          />
        </Field>
        <SaveButton saving={saving} className="w-full cursor-pointer">
          Update password
        </SaveButton>
      </form>
    </AuthCard>
  )
}

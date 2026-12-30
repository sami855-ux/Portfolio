import { useState } from "react"
import { useNavigate } from "react-router-dom"

import { AuthCard } from "@/components/admin/AuthCard"
import { Field } from "@/components/admin/kit"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { apiClient } from "@/lib/api"

export default function AdminLogin() {
  const navigate = useNavigate()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const signIn = async (event: React.FormEvent) => {
    event.preventDefault()
    setLoading(true)
    setError("")
    const result = await apiClient.auth.signInWithPassword({ email, password })
    setLoading(false)
    if (result.error) {
      setError(result.error.message)
      return
    }
    navigate("/admin")
  }

  return (
    <AuthCard title="Sign in" description="Manage your portfolio." error={error} backTo="/" backLabel="Back to site">
      <form onSubmit={signIn} className="space-y-5">
        <Field label="Email">
          <Input
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </Field>
        <Field label="Password">
          <Input
            type="password"
            autoComplete="current-password"
            required
            minLength={6}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </Field>
        <Button type="submit" disabled={loading} className="w-full cursor-pointer">
          {loading ? "Signing in" : "Sign in"}
        </Button>
      </form>
    </AuthCard>
  )
}

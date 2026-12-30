import { useEffect, useState } from "react"
import { Navigate, Outlet } from "react-router-dom"
import { apiClient, isApiConfigured } from "@/lib/api"
import { PageLoader } from "@/components/admin/kit"

export const ProtectedAdminRoute = () => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null)

  useEffect(() => {
    if (!isApiConfigured) {
      setIsAuthenticated(false)
      return
    }

    apiClient.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        setIsAuthenticated(true)
      } else {
        setIsAuthenticated(false)
      }
    })
  }, [])

  if (isAuthenticated === null) {
    return (
      <div className="admin flex min-h-dvh items-center justify-center">
        <PageLoader />
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace />
  }

  return <Outlet />
}

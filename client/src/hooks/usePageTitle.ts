import { useEffect } from "react"

import { useProfileSettingsQuery } from "@/hooks/usePortfolioQueries"

export function usePageTitle(page?: string) {
  const { data: profile } = useProfileSettingsQuery()
  const name = profile?.full_name
  const siteTitle = profile?.site_title || (name && `${name} | ${profile?.hero_title}`)
  const title = page && name ? `${page} | ${name}` : siteTitle

  useEffect(() => {
    if (title) document.title = title
  }, [title])
}

import { useEffect, useState } from "react"
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom"
import { motion, AnimatePresence } from "framer-motion"
import {
  LayoutDashboard,
  FolderGit2,
  Cpu,
  Milestone,
  Share2,
  Mail,
  UserRound,
  LogOut,
  RefreshCw,
  ArrowUpRight,
  ChevronRight,
  PanelLeft,
  Layers,
  Menu,
  type LucideIcon,
} from "lucide-react"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { AlertDialog } from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { IconButton } from "@/components/admin/kit"
import { apiClient } from "@/lib/api"
import { cn } from "@/lib/utils"
import {
  useAdminContactLinksQuery,
  useAdminServicesQuery,
  useJourneyQuery,
  useMessagesQuery,
  useProfileSettingsQuery,
  useAdminProjectsQuery,
  useSkillsQuery,
} from "@/hooks/usePortfolioQueries"

interface NavItem {
  label: string
  path: string
  icon: LucideIcon
  count?: number
  highlight?: boolean
}

interface NavGroup {
  label?: string
  items: NavItem[]
}

const initialsOf = (name?: string) =>
  (name || "Admin")
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("")

function useNavGroups(): NavGroup[] {
  const { data: projects } = useAdminProjectsQuery()
  const { data: skills } = useSkillsQuery()
  const { data: journey } = useJourneyQuery()
  const { data: services } = useAdminServicesQuery()
  const { data: links } = useAdminContactLinksQuery()
  const { data: messages } = useMessagesQuery()
  const unread = messages?.filter((message) => !message.is_read).length ?? 0

  return [
    {
      items: [
        { label: "Overview", path: "/admin", icon: LayoutDashboard },
        { label: "Messages", path: "/admin/messages", icon: Mail, count: unread, highlight: true },
      ],
    },
    {
      label: "Content",
      items: [
        { label: "Projects", path: "/admin/projects", icon: FolderGit2, count: projects?.length },
        { label: "Services", path: "/admin/services", icon: Layers, count: services?.length },
        { label: "Skills", path: "/admin/skills", icon: Cpu, count: skills?.length },
        { label: "Journey", path: "/admin/journey", icon: Milestone, count: journey?.length },
      ],
    },
    {
      label: "Site",
      items: [
        { label: "Profile", path: "/admin/profile", icon: UserRound },
        { label: "Social links", path: "/admin/links", icon: Share2, count: links?.length },
      ],
    },
  ]
}

function Avatar({ className }: { className?: string }) {
  const { data: profile } = useProfileSettingsQuery()
  if (profile?.avatar_url) {
    return <img src={profile.avatar_url} alt="" className={cn("size-8 shrink-0 rounded-lg object-cover", className)} />
  }
  return (
    <span
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-xs font-semibold",
        className
      )}
    >
      {initialsOf(profile?.full_name)}
    </span>
  )
}

interface SidebarProps {
  groups: NavGroup[]
  collapsed?: boolean
  onSignOut: () => void
}

function Sidebar({ groups, collapsed = false, onSignOut }: SidebarProps) {
  const { data: profile } = useProfileSettingsQuery()
  const rowClass = cn(
    "flex h-9 w-full cursor-pointer items-center gap-3 rounded-md px-2.5 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground",
    collapsed && "justify-center px-0"
  )

  return (
    <div className="flex h-full flex-col">
      <div className={cn("flex h-14 shrink-0 items-center gap-3 border-b px-4", collapsed && "justify-center px-0")}>
        <Avatar />
        {!collapsed && (
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[13px] font-semibold">{profile?.full_name || "Portfolio"}</p>
            <p className="text-xs text-muted-foreground">Portfolio admin</p>
          </div>
        )}
      </div>

      <nav aria-label="Admin" className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {groups.map((group, index) => (
          <div key={group.label ?? index} className="space-y-0.5">
            {group.label && !collapsed && (
              <p className="px-2.5 pb-1 text-xs font-medium text-muted-foreground/70">{group.label}</p>
            )}
            {group.items.map(({ label, path, icon: Icon, count, highlight }) => (
              <NavLink
                key={path}
                to={path}
                end={path === "/admin"}
                title={collapsed ? label : undefined}
                aria-label={label}
                className={({ isActive }) => cn(rowClass, isActive && "bg-accent text-foreground")}
              >
                {({ isActive }) => (
                  <>
                    <Icon className={cn("size-4 shrink-0", isActive && "text-emerald-400")} />
                    {!collapsed && <span className="flex-1 truncate">{label}</span>}
                    {!collapsed && Boolean(count) && (
                      <span
                        className={cn(
                          "text-xs tabular-nums",
                          highlight &&
                            "min-w-5 rounded-full bg-emerald-400 px-1.5 text-center font-semibold leading-5 text-zinc-950"
                        )}
                      >
                        {count}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t p-3">
        <button type="button" onClick={onSignOut} aria-label="Sign out" className={rowClass}>
          <LogOut className="size-4 shrink-0" />
          {!collapsed && "Sign out"}
        </button>
      </div>
    </div>
  )
}

export default function AdminLayout() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const queryClient = useQueryClient()
  const groups = useNavGroups()
  const [collapsed, setCollapsed] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [signOutOpen, setSignOutOpen] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  const current = groups
    .flatMap((group) => group.items)
    .filter((item) => pathname === item.path || pathname.startsWith(`${item.path}/`))
    .sort((a, b) => b.path.length - a.path.length)[0]
  const isProjectForm = /^\/admin\/projects\/(new|edit)/.test(pathname)

  useEffect(() => setMenuOpen(false), [pathname])

  const refresh = async () => {
    setRefreshing(true)
    await queryClient.invalidateQueries()
    setRefreshing(false)
    toast.success("Data refreshed")
  }

  const signOut = async () => {
    await apiClient.auth.signOut()
    queryClient.removeQueries({ queryKey: ["messages"] })
    navigate("/admin/login")
  }

  const askSignOut = () => {
    setMenuOpen(false)
    setSignOutOpen(true)
  }

  return (
    <div className="admin flex h-dvh overflow-hidden">
      <aside
        className={cn(
          "hidden shrink-0 border-r bg-sidebar transition-[width] duration-200 lg:block",
          collapsed ? "w-16" : "w-60"
        )}
      >
        <Sidebar groups={groups} collapsed={collapsed} onSignOut={askSignOut} />
      </aside>

      <AnimatePresence>
        {menuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMenuOpen(false)}
              className="absolute inset-0 bg-black/60"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-y-0 left-0 w-64 border-r bg-sidebar"
            >
              <Sidebar groups={groups} onSignOut={askSignOut} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b px-4 lg:px-6">
          <div className="flex min-w-0 items-center gap-2 text-[13px]">
            <IconButton label="Open menu" icon={Menu} onClick={() => setMenuOpen(true)} className="lg:hidden" />
            <IconButton
              label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              icon={PanelLeft}
              onClick={() => setCollapsed((value) => !value)}
              className="-ml-2 hidden lg:inline-flex"
            />
            {isProjectForm ? (
              <>
                <Link to="/admin/projects" className="text-muted-foreground hover:text-foreground">
                  Projects
                </Link>
                <ChevronRight className="size-3.5 text-muted-foreground/60" />
                <span className="font-medium">{pathname.endsWith("/new") ? "New" : "Edit"}</span>
              </>
            ) : (
              <span className="font-medium">{current?.label}</span>
            )}
          </div>

          <div className="flex items-center gap-1">
            <IconButton
              label="Refresh data"
              icon={RefreshCw}
              onClick={refresh}
              disabled={refreshing}
              className={cn(refreshing && "[&_svg]:animate-spin")}
            />
            <Button asChild variant="ghost" size="sm">
              <Link to="/" target="_blank">
                View site <ArrowUpRight />
              </Link>
            </Button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            <Outlet />
          </div>
        </main>
      </div>

      <AlertDialog
        open={signOutOpen}
        onOpenChange={setSignOutOpen}
        title="Sign out?"
        description="You will need your password to get back in."
        confirmText="Sign out"
        onConfirm={signOut}
      />
    </div>
  )
}

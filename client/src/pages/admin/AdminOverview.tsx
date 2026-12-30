import { Link } from "react-router-dom"
import { ArrowRight, Image as ImageIcon, Inbox, Plus } from "lucide-react"

import { EmptyState, ErrorBanner, PageHeader, PageLoader, Panel } from "@/components/admin/kit"
import { Button } from "@/components/ui/button"
import {
  useAdminContactLinksQuery,
  useMessagesQuery,
  useProfileSettingsQuery,
  useAdminProjectsQuery,
  useSkillsQuery,
} from "@/hooks/usePortfolioQueries"
import { getProjectImages } from "@/lib/projectImages"

const formatDate = (value?: string) =>
  value ? new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : ""

const viewAll = "inline-flex items-center gap-1 text-[13px] text-muted-foreground transition-colors hover:text-foreground"

export default function AdminOverview() {
  const { data: projects = [], isLoading: projectsLoading } = useAdminProjectsQuery()
  const { data: skills = [] } = useSkillsQuery()
  const { data: links = [] } = useAdminContactLinksQuery()
  const { data: profile } = useProfileSettingsQuery()
  const { data: messages = [], isLoading: messagesLoading, error } = useMessagesQuery()

  if (projectsLoading || messagesLoading) return <PageLoader />

  const unread = messages.filter((message) => !message.is_read).length
  const drafts = projects.filter((project) => project.is_published === false).length
  const stats = [
    {
      label: "Projects",
      value: projects.length,
      detail: `${projects.filter((project) => project.featured).length} featured, ${drafts} ${drafts === 1 ? "draft" : "drafts"}`,
      path: "/admin/projects",
    },
    { label: "Messages", value: messages.length, detail: `${unread} unread`, path: "/admin/messages" },
    {
      label: "Skills",
      value: skills.length,
      detail: `${new Set(skills.map((skill) => skill.category)).size} categories`,
      path: "/admin/skills",
    },
    {
      label: "Social links",
      value: links.length,
      detail: `${links.filter((link) => link.is_active !== false).length} visible`,
      path: "/admin/links",
    },
  ]

  return (
    <div className="space-y-8">
      <PageHeader
        title={profile?.full_name ? `Welcome back, ${profile.full_name.split(" ")[0]}` : "Welcome back"}
        description="Here is what is on your portfolio right now."
        actions={
          <Button asChild>
            <Link to="/admin/projects/new">
              <Plus /> New project
            </Link>
          </Button>
        }
      />

      {error && <ErrorBanner message={`Could not load messages. ${error.message}`} />}

      <div className="grid grid-cols-2 gap-x-6 gap-y-8 border-y py-6 lg:grid-cols-4">
        {stats.map((stat) => (
          <Link key={stat.label} to={stat.path} className="group">
            <p className="text-[13px] text-muted-foreground transition-colors group-hover:text-foreground">{stat.label}</p>
            <p className="mt-2 text-3xl font-semibold tabular-nums tracking-tight">{stat.value}</p>
            <p className="mt-1 text-xs text-muted-foreground">{stat.detail}</p>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 items-start gap-x-12 gap-y-10 lg:grid-cols-5">
        <Panel
          stacked
          title="Recent messages"
          className="border-t-0 pt-0 lg:col-span-3"
          actions={
            <Link to="/admin/messages" className={viewAll}>
              View all <ArrowRight className="size-3.5" />
            </Link>
          }
        >
          {messages.length === 0 ? (
            <EmptyState icon={Inbox} title="No messages yet" description="Contact form messages will show up here." />
          ) : (
            <ul className="divide-y border-t">
              {messages.slice(0, 5).map((message) => (
                <li key={message.id}>
                  <Link
                    to={`/admin/messages?open=${message.id}`}
                    className="block space-y-1 py-3.5 transition-opacity hover:opacity-75"
                  >
                    <span className="flex items-center gap-2 text-[13px]">
                      {!message.is_read && <span className="size-1.5 rounded-full bg-emerald-400" aria-label="Unread" />}
                      <span className="truncate font-medium">{message.name}</span>
                      <span className="ml-auto shrink-0 text-xs text-muted-foreground">
                        {formatDate(message.created_at)}
                      </span>
                    </span>
                    <span className="block truncate text-[13px] text-muted-foreground">
                      {message.subject || message.message}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          stacked
          title="Projects"
          className="border-t-0 pt-0 lg:col-span-2"
          actions={
            <Link to="/admin/projects" className={viewAll}>
              View all <ArrowRight className="size-3.5" />
            </Link>
          }
        >
          <ul className="divide-y border-t">
            {projects.slice(0, 5).map((project) => {
              const images = getProjectImages(project)
              return (
                <li key={project.id}>
                  <Link
                    to={`/admin/projects/edit/${project.id}`}
                    className="flex items-center gap-3 py-3 transition-opacity hover:opacity-75"
                  >
                    <span className="flex h-9 w-14 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted text-muted-foreground">
                      {images[0] ? (
                        <img src={images[0]} alt="" loading="lazy" className="size-full object-cover" />
                      ) : (
                        <ImageIcon className="size-4" />
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-medium">{project.title}</span>
                      <span className="block text-xs text-muted-foreground">
                        {images.length} {images.length === 1 ? "photo" : "photos"}
                      </span>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </Panel>
      </div>
    </div>
  )
}

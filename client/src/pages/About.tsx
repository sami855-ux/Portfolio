import {
  Briefcase,
  GraduationCap,
  Code,
  Rocket,
  User,
  Users,
  TreePine,
} from "lucide-react"
import { motion } from "framer-motion"
import { useJourneyQuery, useProfileSettingsQuery } from "@/hooks/usePortfolioQueries"
import { defaultProfileSettings } from "@/lib/api"
import { Skeleton } from "@/components/ui/skeleton"

const renderIcon = (name?: string) => {
  switch (name) {
    case "GraduationCap":
      return <GraduationCap className="w-4 h-4 text-emerald-400" />
    case "Briefcase":
      return <Briefcase className="w-4 h-4 text-amber-400" />
    case "Code":
      return <Code className="w-4 h-4 text-teal-400" />
    case "Rocket":
      return <Rocket className="w-4 h-4 text-purple-400" />
    case "TreePine":
      return <TreePine className="w-4 h-4 text-rose-400" />
    case "Users":
      return <Users className="w-4 h-4 text-blue-400" />
    default:
      return <User className="w-4 h-4 text-cyan-400" />
  }
}

export function About() {
  const { data: dbItems, isLoading } = useJourneyQuery()
  const { data: profile } = useProfileSettingsQuery()
  const bio = profile?.about_bio || defaultProfileSettings.about_bio

  // Only dated entries are milestones; the bio covers the general introduction.
  const milestones = (dbItems || [])
    .filter((item) => item.date_range?.trim())
    .sort((a, b) => (a.display_order ?? 999) - (b.display_order ?? 999))

  return (
    <section className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
      {/* Background ambient glow */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90vw] max-w-[550px] h-[350px] bg-emerald-500/[0.04] rounded-full blur-[140px] pointer-events-none -z-10" />

      <motion.div
        className="text-center mb-12 sm:mb-14 space-y-4"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      >
        <h2 className="text-3xl sm:text-5xl lg:text-6xl font-semibold text-white tracking-tight font-outfit">
          About{" "}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400">
            Me.
          </span>
        </h2>
        <p className="text-sm sm:text-base text-zinc-400 max-w-2xl mx-auto leading-relaxed">{bio}</p>
      </motion.div>

      {isLoading ? (
        <div className="max-w-3xl mx-auto space-y-10">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="flex gap-4 sm:gap-6">
              <Skeleton className="w-10 h-10 rounded-2xl bg-white/10 shrink-0" />
              <div className="flex-1 space-y-3 pt-2">
                <Skeleton className="h-5 w-40 bg-white/10" />
                <Skeleton className="h-3.5 w-full bg-white/10" />
                <Skeleton className="h-3.5 w-4/5 bg-white/10" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <ol className="max-w-3xl mx-auto">
          {milestones.map((item, index) => (
            <motion.li
              key={item.id || index}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.5, delay: index * 0.06 }}
              className="relative flex gap-4 sm:gap-6 pb-10 last:pb-0 group"
            >
              {/* Connector to the next milestone */}
              <div className="absolute left-5 top-12 bottom-2 w-px bg-white/10 group-last:hidden" />

              <div className="w-10 h-10 rounded-2xl bg-white/[0.05] flex items-center justify-center shrink-0">
                {renderIcon(item.icon_name)}
              </div>

              <div className="flex-1 min-w-0 pt-1.5">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 mb-2">
                  <h3 className="text-base sm:text-lg font-semibold text-white tracking-tight font-outfit">
                    {item.title}
                  </h3>
                  <span className="text-xs text-zinc-400">{item.date_range}</span>
                </div>
                <p className="text-sm text-zinc-400 leading-relaxed">{item.description}</p>
              </div>
            </motion.li>
          ))}
        </ol>
      )}
    </section>
  )
}

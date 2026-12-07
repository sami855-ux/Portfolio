import { Globe, Smartphone, Server, CreditCard, ArrowUpRight } from "lucide-react"
import { Link } from "react-router-dom"
import { motion } from "framer-motion"
import { useServicesQuery } from "@/hooks/usePortfolioQueries"
import { defaultServices } from "@/lib/api"
import type { Service } from "@/types/api"

const getServiceIcon = (iconName?: string) => {
  switch (iconName?.toLowerCase()) {
    case "smartphone":
    case "mobile":
      return <Smartphone className="w-4 h-4" />
    case "server":
    case "database":
    case "backend":
      return <Server className="w-4 h-4" />
    case "creditcard":
    case "credit-card":
    case "payment":
    case "telebirr":
      return <CreditCard className="w-4 h-4" />
    case "globe":
    case "web":
    default:
      return <Globe className="w-4 h-4" />
  }
}

const getTechTags = (stack?: string) => {
  if (!stack) return []
  return stack
    .split(/[•|,]/)
    .map((s) => s.trim())
    .filter(Boolean)
}

export default function Services() {
  const { data: dbServices } = useServicesQuery()
  const services: Service[] = (dbServices && dbServices.length > 0) ? dbServices : defaultServices

  return (
    <section id="services" className="py-14 sm:py-20 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto scroll-mt-16">
      {/* Section Headline - Compact & Refined */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="mb-10 sm:mb-14 max-w-2xl"
      >
        <h2 className="text-2xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-white font-outfit">
          Services &amp;{" "}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400">
            Specializations.
          </span>
        </h2>
        <p className="mt-2.5 text-sm sm:text-base text-zinc-400 font-normal leading-relaxed">
          Technical services, architectural solutions, and localized integrations engineered for high-performance web and mobile platforms.
        </p>
      </motion.div>

      {/* Editorial Showcase with rounded-md & compact spacing */}
      <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
        {services.map((item, i) => {
          const techTags = getTechTags(item.stack)
          const indexNumber = String(i + 1).padStart(2, "0")

          return (
            <motion.div
              key={item.id || i}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.4, delay: i * 0.06 }}
              className="group py-6 sm:py-7 -mx-3 sm:-mx-4 px-3 sm:px-4 rounded-md hover:bg-white/[0.02] transition-colors duration-300"
            >
              <div className="flex items-start gap-3.5 sm:gap-4">
                <span className="font-mono text-xs text-zinc-600 font-medium pt-2 shrink-0 select-none">
                  {indexNumber}
                </span>

                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-md bg-white/[0.04] backdrop-blur-md flex items-center justify-center text-zinc-300 group-hover:text-emerald-400 group-hover:bg-emerald-500/10 transition-all duration-300 shrink-0">
                  {getServiceIcon(item.icon_name)}
                </div>

                <div className="space-y-1.5 flex-1">
                  <h3 className="text-lg sm:text-xl font-semibold text-white tracking-tight group-hover:text-emerald-300 transition-colors duration-300 font-outfit">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-zinc-400 font-normal leading-relaxed max-w-2xl">
                    {item.description}
                  </p>

                  {/* Tech Pills with rounded-md */}
                  {techTags.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-2">
                      {techTags.map((tech) => (
                        <span
                          key={tech}
                          className="px-2.5 py-0.5 rounded-md text-xs font-medium text-zinc-300 bg-white/[0.04] backdrop-blur-sm transition-colors duration-200 group-hover:bg-white/[0.07]"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )
        })}
      </div>

      <div className="mt-8 sm:mt-10">
        <Link
          to="/contact"
          className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full text-xs font-semibold uppercase tracking-wider text-white bg-white/[0.06] hover:bg-white/[0.12] ring-1 ring-white/15 transition-colors"
        >
          <span>Discuss a Project</span>
          <ArrowUpRight className="w-4 h-4" />
        </Link>
      </div>
    </section>
  )
}

import type { ReactNode } from "react"

import { cleanBullets } from "@/lib/bulletPoints"
import { cn } from "@/lib/utils"
import type { Project } from "@/types/api"

const TONES = {
  emerald: { text: "text-emerald-400", dot: "bg-emerald-400" },
  amber: { text: "text-amber-400", dot: "bg-amber-400" },
  cyan: { text: "text-cyan-400", dot: "bg-cyan-400" },
  purple: { text: "text-purple-400", dot: "bg-purple-400" },
  blue: { text: "text-blue-400", dot: "bg-blue-400" },
}

type Tone = keyof typeof TONES

function Section({ title, tone, children }: { title: string; tone: Tone; children: ReactNode }) {
  return (
    <section className="min-w-0 space-y-3">
      <h3
        className={cn(
          "flex items-center gap-2 text-xs font-semibold uppercase tracking-wider",
          tone === "emerald" ? "text-zinc-400" : TONES[tone].text
        )}
      >
        <span className={cn("size-1.5 shrink-0 rounded-full", TONES[tone].dot)} />
        {title}
      </h3>
      {children}
    </section>
  )
}

function Bullets({ items, tone }: { items: string[]; tone: Tone }) {
  return (
    <ul className="space-y-2">
      {items.map((item, index) => (
        <li key={index} className="flex items-start gap-2.5 text-xs leading-relaxed text-zinc-300 sm:text-sm">
          <span className={cn("mt-1 shrink-0 font-bold leading-none", TONES[tone].text)}>•</span>
          <span className="min-w-0 break-words">{item}</span>
        </li>
      ))}
    </ul>
  )
}

export function CaseStudy({ project }: { project: Project }) {
  const features = cleanBullets(project.features)
  const challenges = cleanBullets(project.challenges)
  const solutions = cleanBullets(project.solutions)
  const architecture = project.architecture?.trim()
  const results = project.results?.trim()
  const tags = project.tags ?? []
  const hasDetails = [challenges, solutions, tags].some((list) => list.length > 0) || architecture || results

  if (features.length === 0 && !hasDetails) return null

  return (
    <div className="grid w-full min-w-0 grid-cols-1 gap-6 pt-2 sm:gap-8 lg:grid-cols-12">
      {features.length > 0 && (
        <div className={hasDetails ? "lg:col-span-5" : "lg:col-span-12"}>
          <Section title="Core Deliverables" tone="emerald">
            <Bullets items={features} tone="emerald" />
          </Section>
        </div>
      )}

      {hasDetails && (
        <div className={cn("min-w-0 space-y-5 sm:space-y-6", features.length > 0 ? "lg:col-span-7" : "lg:col-span-12")}>
          {(challenges.length > 0 || solutions.length > 0) && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6">
              {challenges.length > 0 && (
                <Section title="Engineering Challenges" tone="amber">
                  <Bullets items={challenges} tone="amber" />
                </Section>
              )}
              {solutions.length > 0 && (
                <Section title="Architectural Solutions" tone="cyan">
                  <Bullets items={solutions} tone="cyan" />
                </Section>
              )}
            </div>
          )}

          {(architecture || results) && (
            <div className="grid grid-cols-1 gap-4 border-t border-white/[0.06] pt-5 sm:grid-cols-2 sm:gap-6">
              {architecture && (
                <Section title="Architecture" tone="purple">
                  <p className="break-words text-xs leading-relaxed text-zinc-400 sm:text-sm">{architecture}</p>
                </Section>
              )}
              {results && (
                <Section title="Key Results" tone="blue">
                  <p className="break-words text-xs leading-relaxed text-zinc-400 sm:text-sm">{results}</p>
                </Section>
              )}
            </div>
          )}

          {tags.length > 0 && (
            <ul className="flex flex-wrap gap-1.5 pt-1 sm:gap-2">
              {tags.map((tag) => (
                <li
                  key={tag}
                  className="break-words rounded-full border border-white/[0.06] bg-white/[0.04] px-2.5 py-1 text-xs font-medium text-zinc-300 sm:px-3"
                >
                  {tag}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

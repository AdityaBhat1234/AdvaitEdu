import Link from 'next/link'
import type { CourseWithProgress } from '@/lib/types'

const MODULE_ICONS: Record<string, string> = {
  'excel-fundamentals':   '🗂️',
  'formulas-functions':   '🧮',
  'data-formatting':      '🎨',
  'charts-visualization': '📈',
  'data-analysis':        '🔍',
}

const MODULE_ACCENT: Record<string, { bar: string; badge: string; icon: string }> = {
  'excel-fundamentals':   { bar: 'bg-sky-500',    badge: 'bg-sky-50 text-sky-700',    icon: 'bg-sky-100' },
  'formulas-functions':   { bar: 'bg-violet-500', badge: 'bg-violet-50 text-violet-700', icon: 'bg-violet-100' },
  'data-formatting':      { bar: 'bg-rose-500',   badge: 'bg-rose-50 text-rose-700',   icon: 'bg-rose-100' },
  'charts-visualization': { bar: 'bg-amber-500',  badge: 'bg-amber-50 text-amber-700', icon: 'bg-amber-100' },
  'data-analysis':        { bar: 'bg-emerald-500',badge: 'bg-emerald-50 text-emerald-700', icon: 'bg-emerald-100' },
}

const DEFAULT_ACCENT = { bar: 'bg-brand-500', badge: 'bg-brand-50 text-brand-700', icon: 'bg-brand-100' }

interface CourseCardProps {
  course: CourseWithProgress
}

export default function CourseCard({ course }: CourseCardProps) {
  const { progressPercent, completedCount, totalLessons } = course
  const isComplete = progressPercent === 100
  const hasStarted = completedCount > 0
  const accent = MODULE_ACCENT[course.slug] ?? DEFAULT_ACCENT
  const icon = MODULE_ICONS[course.slug] ?? '📗'

  const ctaHref = `/courses/${course.slug}`
  const ctaLabel = isComplete ? 'Review' : hasStarted ? 'Continue' : 'Start'

  return (
    <div className="card flex flex-col gap-5 hover:shadow-md transition-shadow">
      {/* Header row */}
      <div className="flex items-start gap-4">
        <div className={`w-12 h-12 rounded-xl ${accent.icon} flex items-center justify-center text-2xl flex-shrink-0`}>
          {icon}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-semibold text-slate-800 leading-tight">{course.title}</h3>
            {isComplete && (
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${accent.badge}`}>
                Complete
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500 mt-1 line-clamp-2 leading-relaxed">
            {course.description}
          </p>
        </div>
      </div>

      {/* Progress */}
      <div>
        <div className="flex justify-between items-center text-xs text-slate-500 mb-2">
          <span>
            {isComplete
              ? `All ${totalLessons} lessons done`
              : hasStarted
                ? `${completedCount} of ${totalLessons} lessons`
                : `${totalLessons} lessons`}
          </span>
          <span className="font-medium tabular-nums">{progressPercent}%</span>
        </div>
        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-700 ${
              isComplete ? 'bg-emerald-500' : accent.bar
            }`}
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* CTA */}
      <div className="flex items-center justify-between pt-1">
        <span className="text-xs text-slate-400">
          {isComplete ? '🏆 Earned certificate' : hasStarted ? '⚡ In progress' : '🔒 Not started'}
        </span>
        <Link
          href={ctaHref}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors ${
            isComplete
              ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              : 'bg-brand-600 text-white hover:bg-brand-700 shadow-sm'
          }`}
        >
          {ctaLabel}
          <span aria-hidden>→</span>
        </Link>
      </div>
    </div>
  )
}

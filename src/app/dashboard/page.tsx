import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import CourseCard from '@/components/dashboard/CourseCard'
import XPBar from '@/components/dashboard/XPBar'
import type { CourseWithProgress } from '@/lib/types'

export const metadata = { title: 'Dashboard — AdvaitEdu' }

export default async function DashboardPage() {
  const supabase = createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [{ data: profile }, { data: courses }, { data: progress }] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user.id).single(),
    supabase
      .from('courses')
      .select('*, lessons(id)')
      .order('order_index'),
    supabase
      .from('course_progress')
      .select('lesson_id, course_id')
      .eq('user_id', user.id)
      .eq('completed', true),
  ])

  const completedLessonIds = new Set((progress ?? []).map(p => p.lesson_id))

  const coursesWithProgress: CourseWithProgress[] = (courses ?? []).map(course => {
    const lessons = course.lessons ?? []
    const completedCount = lessons.filter((l: { id: string }) => completedLessonIds.has(l.id)).length
    const totalLessons = lessons.length
    return {
      ...course,
      lessons,
      completedCount,
      totalLessons,
      progressPercent: totalLessons ? Math.round((completedCount / totalLessons) * 100) : 0,
    }
  })

  const totalXp = profile?.total_xp ?? 0
  const displayName = profile?.display_name ?? user.email?.split('@')[0] ?? 'Learner'

  const modulesStarted = coursesWithProgress.filter(c => c.completedCount > 0).length
  const modulesComplete = coursesWithProgress.filter(c => c.progressPercent === 100).length
  const totalLessonsComplete = coursesWithProgress.reduce((n, c) => n + c.completedCount, 0)
  const totalLessons = coursesWithProgress.reduce((n, c) => n + c.totalLessons, 0)

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Navbar */}
      <nav className="border-b border-slate-200 bg-white sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <span className="font-bold text-brand-600 text-lg tracking-tight">AdvaitEdu</span>
          <form action="/api/auth/signout" method="post">
            <button className="btn-ghost text-xs text-slate-500">Sign out</button>
          </form>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto px-4 py-10 space-y-10">

        {/* Hero */}
        <section className="rounded-2xl bg-gradient-to-br from-brand-600 to-brand-700 text-white p-6 shadow-sm">
          <h1 className="text-2xl font-bold">Welcome back, {displayName}! 👋</h1>
          <p className="text-brand-100 text-sm mt-1">
            {modulesComplete === coursesWithProgress.length && coursesWithProgress.length > 0
              ? 'You\'ve completed all modules — amazing work!'
              : 'Keep going — your next lesson is waiting.'}
          </p>
          <div className="mt-5 bg-white/10 rounded-xl p-4">
            <XPBar totalXp={totalXp} />
          </div>
        </section>

        {/* Stats strip */}
        <section className="grid grid-cols-3 gap-4">
          {[
            { label: 'Modules started',   value: `${modulesStarted} / ${coursesWithProgress.length}` },
            { label: 'Modules complete',  value: `${modulesComplete} / ${coursesWithProgress.length}` },
            { label: 'Lessons complete',  value: `${totalLessonsComplete} / ${totalLessons}` },
          ].map(stat => (
            <div key={stat.label} className="card text-center py-5">
              <p className="text-2xl font-bold text-slate-800 tabular-nums">{stat.value}</p>
              <p className="text-xs text-slate-500 mt-1">{stat.label}</p>
            </div>
          ))}
        </section>

        {/* Module cards */}
        <section>
          <h2 className="text-lg font-semibold text-slate-800 mb-4">Course Modules</h2>
          {coursesWithProgress.length === 0 ? (
            <div className="card text-center py-12">
              <p className="text-slate-400 text-sm">No modules available yet — check back soon.</p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-2">
              {coursesWithProgress.map(course => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          )}
        </section>

      </main>
    </div>
  )
}

import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'

interface Props {
  params: { courseId: string }
}

export default async function CoursePage({ params }: Props) {
  const supabase = createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: course } = await supabase
    .from('courses')
    .select('*, lessons(*)')
    .eq('slug', params.courseId)
    .single()

  if (!course) notFound()

  const lessons = (course.lessons ?? []).sort(
    (a: { order_index: number }, b: { order_index: number }) => a.order_index - b.order_index
  )

  const { data: progress } = await supabase
    .from('course_progress')
    .select('lesson_id')
    .eq('user_id', user.id)
    .eq('completed', true)

  const completedIds = new Set((progress ?? []).map(p => p.lesson_id))
  const firstIncomplete = lessons.find((l: { id: string }) => !completedIds.has(l.id))

  return (
    <div className="min-h-screen">
      <nav className="border-b border-slate-200 bg-white sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center gap-2 text-sm">
          <Link href="/dashboard" className="text-slate-500 hover:text-brand-600">Dashboard</Link>
          <span className="text-slate-300">/</span>
          <span className="text-slate-800 font-medium">{course.title}</span>
        </div>
      </nav>

      <main className="max-w-3xl mx-auto px-4 py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">{course.title}</h1>
          <p className="text-slate-500 mt-2">{course.description}</p>
          <div className="mt-4 flex items-center gap-4 text-sm text-slate-500">
            <span>{lessons.length} lessons</span>
            <span>{completedIds.size} completed</span>
          </div>
          {firstIncomplete && (
            <Link
              href={`/courses/${course.slug}/lessons/${firstIncomplete.slug}`}
              className="btn-primary mt-4 inline-flex"
            >
              {completedIds.size === 0 ? 'Start course' : 'Continue learning'} →
            </Link>
          )}
        </div>

        <div className="space-y-2">
          {lessons.map((lesson: { id: string; slug: string; title: string; xp_reward: number }, idx: number) => {
            const isComplete = completedIds.has(lesson.id)
            return (
              <Link
                key={lesson.id}
                href={`/courses/${course.slug}/lessons/${lesson.slug}`}
                className="card flex items-center gap-4 hover:shadow-md transition-shadow"
              >
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold flex-shrink-0 ${
                  isComplete ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-500'
                }`}>
                  {isComplete ? '✓' : idx + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`font-medium text-sm ${isComplete ? 'text-slate-500' : 'text-slate-800'}`}>
                    {lesson.title}
                  </p>
                </div>
                <span className="text-xs text-amber-600 font-medium flex-shrink-0">+{lesson.xp_reward} XP</span>
              </Link>
            )
          })}
        </div>
      </main>
    </div>
  )
}

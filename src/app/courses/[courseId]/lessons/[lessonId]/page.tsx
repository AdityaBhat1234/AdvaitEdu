import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import LessonContent from '@/components/lesson/LessonContent'

interface Props {
  params: { courseId: string; lessonId: string }
}

export async function generateMetadata({ params }: Props) {
  const supabase = createClient()
  const { data: lesson } = await supabase
    .from('lessons')
    .select('title')
    .eq('slug', params.lessonId)
    .single()
  return { title: lesson ? `${lesson.title} — AdvaitEdu` : 'Lesson' }
}

export default async function LessonPage({ params }: Props) {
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
  const lessonIndex = lessons.findIndex((l: { slug: string }) => l.slug === params.lessonId)
  if (lessonIndex === -1) notFound()

  const lesson = lessons[lessonIndex]
  const nextLesson = lessons[lessonIndex + 1] ?? null

  const { data: progress } = await supabase
    .from('course_progress')
    .select('*')
    .eq('user_id', user.id)
    .eq('lesson_id', lesson.id)
    .maybeSingle()

  return (
    <div className="min-h-screen">
      {/* Navbar */}
      <nav className="border-b border-slate-200 bg-white sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center gap-2 text-sm">
          <Link href="/dashboard" className="text-slate-500 hover:text-brand-600">Dashboard</Link>
          <span className="text-slate-300">/</span>
          <Link href={`/courses/${course.slug}`} className="text-slate-500 hover:text-brand-600">
            {course.title}
          </Link>
          <span className="text-slate-300">/</span>
          <span className="text-slate-800 font-medium truncate">{lesson.title}</span>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-4 py-10 lg:grid lg:grid-cols-[240px_1fr] lg:gap-10">
        {/* Sidebar: lesson list */}
        <aside className="hidden lg:block">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
            Lessons
          </h2>
          <nav className="space-y-1">
            {lessons.map((l: { id: string; slug: string; title: string }, idx: number) => {
              const isActive = l.slug === params.lessonId
              return (
                <Link
                  key={l.id}
                  href={`/courses/${course.slug}/lessons/${l.slug}`}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors ${
                    isActive
                      ? 'bg-brand-50 text-brand-700 font-medium'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full border text-xs flex items-center justify-center flex-shrink-0 border-slate-300 text-slate-400">
                    {idx + 1}
                  </span>
                  <span className="truncate">{l.title}</span>
                </Link>
              )
            })}
          </nav>
        </aside>

        {/* Main content */}
        <main className="card">
          <div className="mb-6">
            <p className="text-xs font-medium text-brand-600 uppercase tracking-wider mb-1">
              Lesson {lessonIndex + 1} of {lessons.length}
            </p>
            <h1 className="text-2xl font-bold text-slate-900">{lesson.title}</h1>
            <p className="text-sm text-slate-500 mt-1">+{lesson.xp_reward} XP on completion</p>
          </div>

          <LessonContent
            lesson={lesson}
            courseSlug={course.slug}
            nextLessonSlug={nextLesson?.slug ?? null}
            existingProgress={progress}
            userId={user.id}
          />
        </main>
      </div>
    </div>
  )
}

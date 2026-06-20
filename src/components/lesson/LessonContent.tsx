'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import AIHintButton from './AIHintButton'
import type { Lesson, CourseProgress } from '@/lib/types'

interface LessonContentProps {
  lesson: Lesson
  courseSlug: string
  nextLessonSlug: string | null
  existingProgress: CourseProgress | null
  userId: string
}

export default function LessonContent({
  lesson,
  courseSlug,
  nextLessonSlug,
  existingProgress,
  userId,
}: LessonContentProps) {
  const router = useRouter()
  const [completing, setCompleting] = useState(false)
  const [done, setDone] = useState(existingProgress?.completed ?? false)

  async function markComplete() {
    if (done) return
    setCompleting(true)
    const supabase = createClient()

    await supabase.from('course_progress').upsert({
      user_id: userId,
      course_id: lesson.course_id,
      lesson_id: lesson.id,
      completed: true,
      completed_at: new Date().toISOString(),
    })

    await supabase.from('xp_events').insert({
      user_id: userId,
      source: 'lesson_complete',
      source_id: lesson.id,
      xp_amount: lesson.xp_reward,
    })

    setDone(true)
    setCompleting(false)
    router.refresh()
  }

  const lessonContext = `Lesson: "${lesson.title}" — Part of an Excel basics course. XP reward: ${lesson.xp_reward}.`

  return (
    <article className="space-y-8">
      {/* Lesson body — in production render rich content blocks from lesson.content */}
      <div className="prose prose-slate max-w-none">
        <p className="text-slate-600 text-sm italic">
          (Lesson content blocks rendered here from <code>lesson.content</code> JSON.)
        </p>
        <p>
          This is the <strong>{lesson.title}</strong> lesson. Build out the content field in Supabase
          with structured blocks (text, image, video, quiz) and render them here.
        </p>
      </div>

      {/* AI Hint */}
      <div className="border-t border-slate-100 pt-6">
        <AIHintButton lessonTitle={lesson.title} lessonContext={lessonContext} />
      </div>

      {/* Completion + navigation */}
      <div className="border-t border-slate-100 pt-6 flex items-center justify-between gap-4">
        {done ? (
          <span className="inline-flex items-center gap-2 text-sm font-medium text-emerald-600 bg-emerald-50 px-4 py-2 rounded-lg">
            ✓ Completed — +{lesson.xp_reward} XP
          </span>
        ) : (
          <button onClick={markComplete} disabled={completing} className="btn-primary">
            {completing ? 'Saving…' : `Mark complete (+${lesson.xp_reward} XP)`}
          </button>
        )}

        {nextLessonSlug && (
          <a
            href={`/courses/${courseSlug}/lessons/${nextLessonSlug}`}
            className="btn-ghost border border-slate-200"
          >
            Next lesson →
          </a>
        )}
      </div>
    </article>
  )
}

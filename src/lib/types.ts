export interface Profile {
  id: string
  display_name: string | null
  avatar_url: string | null
  total_xp: number
  created_at: string
  updated_at: string
}

export interface Course {
  id: string
  slug: string
  title: string
  description: string | null
  cover_url: string | null
  order_index: number
}

export interface Lesson {
  id: string
  course_id: string
  slug: string
  title: string
  content: Record<string, unknown>
  xp_reward: number
  order_index: number
}

export interface CourseProgress {
  id: string
  user_id: string
  course_id: string
  lesson_id: string
  completed: boolean
  completed_at: string | null
}

export interface XPEvent {
  id: string
  user_id: string
  source: string
  source_id: string | null
  xp_amount: number
  created_at: string
}

export interface Certificate {
  id: string
  user_id: string
  course_id: string
  issued_at: string
  cert_url: string | null
}

export interface CourseWithProgress extends Course {
  lessons: Lesson[]
  completedCount: number
  totalLessons: number
  progressPercent: number
}

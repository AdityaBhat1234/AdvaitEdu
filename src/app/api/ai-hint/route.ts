import Anthropic from '@anthropic-ai/sdk'
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export async function POST(req: Request) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { lessonTitle, lessonContext } = await req.json()

  const message = await anthropic.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 256,
    messages: [
      {
        role: 'user',
        content: `You are a friendly Excel tutor for beginners. Give a single concise hint (2-3 sentences max) to help a student understand this lesson. Do not give the full answer — just guide them in the right direction.\n\nContext: ${lessonContext}\nLesson: ${lessonTitle}`,
      },
    ],
  })

  const hint = message.content[0].type === 'text' ? message.content[0].text : ''
  return NextResponse.json({ hint })
}

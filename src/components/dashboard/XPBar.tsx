interface XPBarProps {
  totalXp: number
}

const XP_PER_LEVEL = 100

export default function XPBar({ totalXp }: XPBarProps) {
  const level = Math.floor(totalXp / XP_PER_LEVEL) + 1
  const xpIntoLevel = totalXp % XP_PER_LEVEL
  const percent = Math.round((xpIntoLevel / XP_PER_LEVEL) * 100)

  return (
    <div className="flex items-center gap-4">
      <div className="flex-shrink-0 w-10 h-10 rounded-full bg-xp/10 border-2 border-xp flex items-center justify-center">
        <span className="text-xs font-bold text-amber-600">{level}</span>
      </div>
      <div className="flex-1">
        <div className="flex justify-between text-xs text-slate-500 mb-1">
          <span className="font-medium text-slate-700">{totalXp} XP total</span>
          <span>{xpIntoLevel} / {XP_PER_LEVEL} to level {level + 1}</span>
        </div>
        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-xp transition-all duration-700"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>
    </div>
  )
}

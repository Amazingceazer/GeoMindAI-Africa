import { Globe2 } from 'lucide-react'

interface BrandProps {
  compact?: boolean
  onClick?: () => void
  ariaLabel?: string
}

export function Brand({ compact = false, onClick, ariaLabel = 'GeoMindAI home' }: BrandProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex items-center gap-2.5 text-left tracking-tight ${compact ? 'text-lg' : 'text-xl'}`}
      aria-label={ariaLabel}
    >
      <span className="relative flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#3b82f6] to-[#0f9f6e] shadow-soft">
        <Globe2 className="h-[18px] w-[18px] text-white" strokeWidth={2} />
      </span>
      <span className={`font-bold ${compact ? 'text-[17px]' : 'text-[20px]'}`}>
        <span className="text-primary-text">Geo</span>
        <span className="text-primary">MindAI</span>
      </span>
    </button>
  )
}

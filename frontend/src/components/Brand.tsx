interface BrandProps {
  compact?: boolean
  onClick?: () => void
  ariaLabel?: string
}

export function Brand({
  compact = false,
  onClick,
  ariaLabel = 'GeoMindAI home',
}: BrandProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex items-center gap-2.5 text-left tracking-tight ${
        compact ? 'text-lg' : 'text-xl'
      }`}
      aria-label={ariaLabel}
    >
      <span className="geomind-brand-mark flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl">
        <img
          src="/brand/geomindai-brand-assets/geomindai-app-icon-512.png"
          alt=""
          aria-hidden="true"
          className="h-full w-full object-contain"
          width="36"
          height="36"
        />
      </span>

      <span className={`font-bold ${compact ? 'text-[17px]' : 'text-[20px]'}`}>
        <span className="text-primary-text">Geo</span>
        <span className="text-primary">MindAI</span>
      </span>
    </button>
  )
}

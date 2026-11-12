import { Moon, Sun } from 'lucide-react'
import { translate, type Language } from '../i18n'

export function ThemeToggle({
  theme,
  onToggle,
  language = 'en',
}: {
  theme: 'dark' | 'light'
  onToggle: () => void
  language?: Language
}) {
  const light = theme === 'light'
  const label = translate(light ? 'switchToDark' : 'switchToLight', language)

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={label}
      aria-pressed={!light}
      aria-roledescription="theme switch"
      title={label}
      className={`theme-switch ${light ? 'is-light' : 'is-dark'}`}
    >
      <span className="theme-switch-symbol theme-switch-moon" aria-hidden="true">
        <Moon size={14} strokeWidth={1.8} />
      </span>

      <span className="theme-switch-symbol theme-switch-sun" aria-hidden="true">
        <Sun size={14} strokeWidth={1.8} />
      </span>

      <span className="theme-switch-thumb" aria-hidden="true" />
    </button>
  )
}

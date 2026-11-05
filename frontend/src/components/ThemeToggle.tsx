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
      title={label}
      className="icon-btn"
    >
      {light ? <Moon className="h-4 w-4" strokeWidth={1.75} /> : <Sun className="h-4 w-4" strokeWidth={1.75} />}
    </button>
  )
}

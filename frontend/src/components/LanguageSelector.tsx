import { Languages } from 'lucide-react'
import { isLanguage, languageNames, languages, translate, type Language } from '../i18n'

export function LanguageSelector({
  language,
  onChange,
}: {
  language: Language
  onChange: (language: Language) => void
}) {
  return (
    <label className="relative inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-panel px-2.5 text-primary-text">
      <Languages className="h-4 w-4 shrink-0 text-muted-text" aria-hidden />
      <span className="sr-only">{translate('language', language)}</span>
      <select
        aria-label={translate('language', language)}
        value={language}
        onChange={event => {
          if (isLanguage(event.target.value)) onChange(event.target.value)
        }}
        className="max-w-[135px] cursor-pointer appearance-none bg-transparent pr-1 text-xs font-medium outline-none"
      >
        {languages.map(code => (
          <option key={code} value={code}>
            {languageNames[code]}
          </option>
        ))}
      </select>
    </label>
  )
}

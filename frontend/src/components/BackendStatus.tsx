import { useEffect, useState } from 'react'
import { getGeoLibreHealth } from '../services/geoLibreService'
import { translate, type Language } from '../i18n'

export function BackendStatus({ language = 'en' }: { language?: Language }) {
  const [state, setState] = useState<'checking' | 'online' | 'offline'>('checking')

  useEffect(() => {
    let mounted = true
    getGeoLibreHealth()
      .then(() => mounted && setState('online'))
      .catch(() => mounted && setState('offline'))
    return () => {
      mounted = false
    }
  }, [])

  const online = state === 'online'
  const color = online ? 'text-[#16a34a]' : state === 'checking' ? 'text-muted' : 'text-[#d97706]'
  const t = (key: 'backendOfflineTooltip' | 'backendStatusTooltip' | 'geoLibreOnline' | 'checkingGeoLibre' | 'demoMode') =>
    translate(key, language)

  return (
    <span
      title={t(state === 'offline' ? 'backendOfflineTooltip' : 'backendStatusTooltip')}
      className={`hidden items-center gap-1.5 text-xs sm:inline-flex ${color}`}
    >
      <span className={`inline-block h-1.5 w-1.5 rounded-full ${online ? 'bg-[#22c55e]' : state === 'checking' ? 'bg-muted' : 'bg-[#f59e0b]'}`} />
      {online ? t('geoLibreOnline') : state === 'checking' ? t('checkingGeoLibre') : t('demoMode')}
    </span>
  )
}

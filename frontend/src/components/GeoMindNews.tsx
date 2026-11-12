import { useCallback, useEffect, useRef, useState } from 'react'
import { ExternalLink, Globe2, Loader2, Newspaper, RefreshCw, X } from 'lucide-react'
import type { Language, TranslationKey } from '../i18n'
import { translate } from '../i18n'
import { apiFetch } from '../services/api'

interface NewsStory {
  id: string
  title: string
  url: string
  source: string
  publishedAt: string
  region: 'nigeria' | 'global'
  imageUrl?: string
}

interface NewsFeed {
  source: string
  url: string
  homepage: string
  region: NewsStory['region']
}

interface NewsSourceStatus {
  source: string
  region: NewsStory['region']
  status: 'ok' | 'error'
  last_checked_at: string
  last_success_at: string | null
  last_error: string | null
}

interface NewsApiResponse {
  stories: NewsStory[]
  sources: NewsSourceStatus[]
  fetched_at: string | null
  last_checked_at: string
  stale: boolean
  cache_expires_at: string
}

const refreshIntervalMs = 5 * 60 * 1000

const feeds: NewsFeed[] = [
  { source: 'Daily Trust', url: 'https://dailytrust.com/feed/', homepage: 'https://dailytrust.com/', region: 'nigeria' },
  { source: 'Vanguard Nigeria', url: 'https://www.vanguardngr.com/feed/', homepage: 'https://www.vanguardngr.com/', region: 'nigeria' },
  { source: 'ThisDay', url: 'https://www.thisdaylive.com/feed/', homepage: 'https://www.thisdaylive.com/', region: 'nigeria' },
  { source: 'Arise News', url: 'https://www.arise.tv/feed/', homepage: 'https://www.arise.tv/', region: 'nigeria' },
  { source: 'Channels Television', url: 'https://www.channelstv.com/feed/', homepage: 'https://www.channelstv.com/', region: 'nigeria' },
  { source: 'Premium Times', url: 'https://www.premiumtimesng.com/feed', homepage: 'https://www.premiumtimesng.com/', region: 'nigeria' },
  { source: 'Punch', url: 'https://punchng.com/feed/', homepage: 'https://punchng.com/', region: 'nigeria' },
  { source: 'NASA Earth Observatory', url: 'https://science.nasa.gov/feed/?science_org=19791%2C22453', homepage: 'https://science.nasa.gov/earth/earth-observatory/', region: 'global' },
  { source: 'BBC Science & Environment', url: 'https://feeds.bbci.co.uk/news/science_and_environment/rss.xml', homepage: 'https://www.bbc.com/news/science-environment', region: 'global' },
  { source: 'The Guardian Environment', url: 'https://www.theguardian.com/environment/rss', homepage: 'https://www.theguardian.com/environment', region: 'global' },
  { source: 'NPR Environment', url: 'https://feeds.npr.org/1025/rss.xml', homepage: 'https://www.npr.org/sections/environment/', region: 'global' },
  { source: 'Mongabay', url: 'https://news.mongabay.com/feed/', homepage: 'https://news.mongabay.com/', region: 'global' },
]

const key: Record<string, TranslationKey> = {
  title: 'geoNewsTitle',
  subtitle: 'geoNewsSubtitle',
  nigeria: 'geoNewsNigeria',
  global: 'geoNewsGlobal',
  autoRefresh: 'geoNewsAutoRefresh',
  refresh: 'geoNewsRefresh',
  loading: 'geoNewsLoading',
  empty: 'geoNewsEmpty',
  failed: 'geoNewsFailed',
  updated: 'geoNewsUpdated',
  readMore: 'geoNewsReadMore',
  sourceErrors: 'geoNewsSourceErrors',
  close: 'geoNewsClose',
}

const climateSocialLinks = [
  { label: 'Climate Action Africa · Facebook', url: 'https://www.facebook.com/cleanbuildafrica' },
  { label: 'Climate Action Africa · Instagram', url: 'https://www.instagram.com/climateactionafrica/' },
  { label: 'UNEP Africa · X', url: 'https://x.com/UNEP_Africa' },
]

export function GeoMindNews({
  language,
  open,
  onOpen,
  onClose,
}: {
  language: Language
  open: boolean
  onOpen: () => void
  onClose: () => void
}) {
  const rootRef = useRef<HTMLDivElement>(null)
  const [stories, setStories] = useState<NewsStory[]>([])
  const [loading, setLoading] = useState(true)
  const [lastUpdated, setLastUpdated] = useState<Date>()
  const [failedSources, setFailedSources] = useState<string[]>([])
  const activeRequest = useRef(false)
  const t = (id: keyof typeof key) => translate(key[id], language)

  const refresh = useCallback(async (forceRefresh = false) => {
    if (activeRequest.current) return

    activeRequest.current = true
    setLoading(true)

    try {
      const endpoint = forceRefresh
        ? '/news?force_refresh=true'
        : '/news'

      const response = await apiFetch<NewsApiResponse>(endpoint)

      setStories(response.stories)

      const failed = response.sources
        .filter(source => source.status === 'error')
        .map(source => source.source)

      setFailedSources(failed)

      const updatedAt = new Date(
        response.fetched_at || response.last_checked_at,
      )

      if (Number.isFinite(updatedAt.getTime())) {
        setLastUpdated(updatedAt)
      }
    } catch (error) {
      console.error('GeoMindNews API request failed:', error)
      setFailedSources(feeds.map(feed => feed.source))
    } finally {
      setLoading(false)
      activeRequest.current = false
    }
  }, [])

  useEffect(() => {
    void refresh()
    const interval = window.setInterval(() => void refresh(), refreshIntervalMs)
    return () => window.clearInterval(interval)
  }, [refresh])

  useEffect(() => {
    if (!open) return
    const dismissOnOutsidePointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) onClose()
    }
    const dismissOnKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    const dismissWhenHidden = () => {
      if (document.visibilityState === 'hidden') onClose()
    }
    document.addEventListener('pointerdown', dismissOnOutsidePointer)
    document.addEventListener('keydown', dismissOnKey)
    document.addEventListener('visibilitychange', dismissWhenHidden)
    return () => {
      document.removeEventListener('pointerdown', dismissOnOutsidePointer)
      document.removeEventListener('keydown', dismissOnKey)
      document.removeEventListener('visibilitychange', dismissWhenHidden)
    }
  }, [open, onClose])

  const renderStories = (region: NewsStory['region']) => {
    const regionStories = stories.filter(story => story.region === region)
    if (regionStories.length === 0) {
      return <p className="geonews-empty">{loading ? t('loading') : t('empty')}</p>
    }
    return (
      <ul className="geonews-list">
        {regionStories.slice(0, region === 'nigeria' ? 12 : 10).map(story => (
          <li key={story.id}>
            <a
              href={story.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onClose}
            >
              <span className="geonews-story-image" aria-hidden="true">
                <Newspaper />
                {story.imageUrl && (
                  <img
                    src={story.imageUrl}
                    alt=""
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={event => event.currentTarget.remove()}
                  />
                )}
              </span>
              <span className="geonews-story-content">
                <span className="geonews-story-source">{story.source}</span>
                <strong>{story.title}</strong>
                <span className="geonews-story-date">
                  {new Intl.DateTimeFormat(language, {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  }).format(new Date(story.publishedAt))}
                  <span>{t('readMore')} <ExternalLink aria-hidden="true" /></span>
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    )
  }

  return (
    <div className="geonews-shell" id="geo-news" ref={rootRef}>
      <div className="geonews-ticker" aria-label={t('title')}>
        <button
          type="button"
          className="geonews-ticker-brand"
          onClick={onOpen}
          aria-expanded={open}
          aria-controls="geonews-panel"
        >
          <Newspaper aria-hidden="true" />
          <span>{t('title')}</span>
          <span className="geonews-live-dot" />
        </button>

        <div className="geonews-ticker-viewport">
          {stories.length > 0 ? (
            <div className="geonews-ticker-track">
              {[0, 1].map(copy => (
                <div
                  className="geonews-ticker-group"
                  key={copy}
                  aria-hidden={copy === 1}
                >
                  {stories.slice(0, 8).map(story => (
                    copy === 0 ? (
                      <button
                        type="button"
                        className="geonews-ticker-item"
                        key={story.id}
                        onClick={onOpen}
                        title={story.title}
                      >
                        <span>{story.source}</span>
                        <strong>{story.title}</strong>
                      </button>
                    ) : (
                      <span className="geonews-ticker-item" key={story.id}>
                        <span>{story.source}</span>
                        <strong>{story.title}</strong>
                      </span>
                    )
                  ))}
                </div>
              ))}
            </div>
          ) : (
            <span className="geonews-ticker-empty">
              {loading ? t('loading') : t('subtitle')}
            </span>
          )}
        </div>

        <button
          type="button"
          className="geonews-ticker-open"
          onClick={onOpen}
          aria-expanded={open}
          aria-controls="geonews-panel"
        >
          {t('readMore')}
          <ExternalLink aria-hidden="true" />
        </button>
      </div>

      {open && (
        <section
          className="geonews-section"
          id="geonews-panel"
          role="dialog"
          aria-modal="false"
          aria-labelledby="geonews-heading"
        >
          <header className="geonews-header">
            <div className="geonews-heading">
              <span className="geonews-icon"><Newspaper aria-hidden="true" /></span>
              <div>
                <h2 id="geonews-heading">{t('title')}</h2>
                <p>{t('subtitle')}</p>
              </div>
            </div>
            <div className="geonews-controls">
              {lastUpdated && (
                <span className="geonews-updated">
                  {t('updated')} {new Intl.DateTimeFormat(language, {
                    hour: 'numeric',
                    minute: '2-digit',
                  }).format(lastUpdated)}
                </span>
              )}
              <span className="geonews-refresh-note"><Globe2 aria-hidden="true" /> {t('autoRefresh')}</span>
              <button type="button" onClick={() => void refresh(true)} disabled={loading} aria-label={t('refresh')}>
                {loading ? <Loader2 className="animate-spin" aria-hidden="true" /> : <RefreshCw aria-hidden="true" />}
                {t('refresh')}
              </button>
              <button
                type="button"
                className="geonews-close"
                onClick={onClose}
                aria-label={t('close')}
                title={t('close')}
              >
                <X aria-hidden="true" />
              </button>
            </div>
          </header>
          {failedSources.length === feeds.length && (
            <p className="geonews-error" role="status">{t('failed')}</p>
          )}
          {failedSources.length > 0 && failedSources.length < feeds.length && (
            <p className="geonews-partial-error" role="status">
              {translate(key.sourceErrors, language, { sources: failedSources.join(', ') })}
            </p>
          )}
          <div className="geonews-columns">
            <section className="geonews-column" aria-labelledby="geonews-nigeria-heading">
              <h3 id="geonews-nigeria-heading"><span className="geonews-nigeria-dot" />{t('nigeria')}</h3>
              {renderStories('nigeria')}
              <div className="geonews-social-links">
                <span>{translate('geoNewsSocialLabel', language)}: </span>
                {climateSocialLinks.map((link, index) => (
                  <span key={link.label}>
                    {index > 0 && ' · '}
                    <a href={link.url} target="_blank" rel="noopener noreferrer">{link.label}</a>
                  </span>
                ))}
              </div>
            </section>
            <section className="geonews-column geonews-global" aria-labelledby="geonews-global-heading">
              <h3 id="geonews-global-heading"><Globe2 aria-hidden="true" />{t('global')}</h3>
              {renderStories('global')}
            </section>
          </div>
          <div className="geonews-attribution">
            <div className="geonews-source-links">
              <span>{feeds.map((feed, index) => (
                <span key={feed.source}>
                  {index > 0 && ' · '}
                  <a href={feed.homepage} target="_blank" rel="noopener noreferrer">{feed.source}</a>
                </span>
              ))}
              {' · '}
              <a href="https://www.cnn.com/climate" target="_blank" rel="noopener noreferrer">CNN Climate</a>
              </span>
            </div>
            <span>{t('readMore')}</span>
          </div>
        </section>
      )}
    </div>
  )
}

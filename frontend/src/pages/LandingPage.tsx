import { useEffect, useState } from 'react'
import {
  ArrowRight,
  Check,
  ChevronDown,
  Layers,
  Menu,
  Play,
  ShieldCheck,
  Users,
  X,
  BrainCircuit,
} from 'lucide-react'
import { Brand } from '../components/Brand'
import { ThemeToggle } from '../components/ThemeToggle'
import { LanguageSelector } from '../components/LanguageSelector'
import { translate, type Language, type TranslationKey } from '../i18n'

const nav = [
  { id: 'home', label: 'home' as const },
  { id: 'explore', label: 'explore' as const, action: 'launch' as const },
  {
    id: 'solutions',
    label: 'solutions' as const,
    dropdown: [
      { id: 'solutions', label: 'spatialAnalytics' as const },
      { id: 'solutions', label: 'llmInsights' as const },
      { id: 'resources', label: 'naturalLanguageSearch' as const },
    ],
  },
  {
    id: 'resources',
    label: 'resources' as const,
    dropdown: [
      { id: 'resources', label: 'productDemo' as const },
      { id: 'about', label: 'documentation' as const },
    ],
  },
  { id: 'about', label: 'about' as const },
]

const features = [
  { icon: Layers, title: 'spatialAnalytics', description: 'spatialAnalyticsDescription', tone: 'blue' },
  { icon: BrainCircuit, title: 'llmInsights', description: 'llmInsightsDescription', tone: 'green' },
  { icon: ShieldCheck, title: 'transparentAI', description: 'transparentAIDescription', tone: 'purple' },
  { icon: Users, title: 'humanCentered', description: 'humanCenteredDescription', tone: 'orange' },
] as const

const checks = [
  'interactiveMaps',
  'environmentalData',
  'actionableInsights',
] as const satisfies readonly TranslationKey[]

const avatars = ['AK', 'JM', 'NR', 'TS']

export function LandingPage({
  onLaunch,
  theme,
  onToggleTheme,
  language,
  onLanguageChange,
}: {
  onLaunch: () => void
  theme: 'dark' | 'light'
  onToggleTheme: () => void
  language: Language
  onLanguageChange: (language: Language) => void
}) {
  const [active, setActive] = useState('home')
  const [menu, setMenu] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [demoQuery, setDemoQuery] = useState<string>()
  const t = (key: TranslationKey) => translate(key, language)

  useEffect(() => {
    const ids = ['home', 'solutions', 'resources', 'about']
    const sections = ids.map(id => document.getElementById(id)).filter(Boolean) as HTMLElement[]
    const observer = new IntersectionObserver(
      entries => entries.forEach(entry => entry.isIntersecting && setActive(entry.target.id)),
      { rootMargin: '-20% 0px -55% 0px', threshold: 0 },
    )
    sections.forEach(section => observer.observe(section))
    const onScroll = () => setScrolled(window.scrollY > 8)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  const go = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    setMenu(false)
  }

  const handleNav = (item: (typeof nav)[number]) => {
    if ('action' in item && item.action === 'launch') {
      onLaunch()
      return
    }
    go(item.id)
  }

  return (
    <main className="landing-page animate-fadeIn">
      <header className={`site-header sticky top-0 z-30 transition-all duration-300 ${scrolled ? 'site-header-scrolled' : ''}`}>
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-5 py-3.5 md:px-8">
          <Brand onClick={() => go('home')} ariaLabel={t('home')} />
          <nav aria-label={t('primaryNavigation')} className="hidden items-center gap-7 lg:flex">
            {nav.map(item => (
              <div key={item.label} className="nav-item relative">
                <button
                  type="button"
                  onClick={() => handleNav(item)}
                  className={`nav-link ${active === item.id ? 'nav-link-active' : ''}`}
                >
                  {t(item.label)}
                  {item.dropdown && <ChevronDown className="h-3.5 w-3.5 opacity-70" strokeWidth={2} />}
                </button>
                {item.dropdown && (
                  <div className="nav-dropdown">
                    {item.dropdown.map(link => (
                      <button key={link.label} type="button" onClick={() => go(link.id)}>
                        {t(link.label)}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </nav>
          <div className="hidden items-center gap-2.5 sm:flex">
            <LanguageSelector language={language} onChange={onLanguageChange} />
            <ThemeToggle theme={theme} onToggle={onToggleTheme} language={language} />
            <button type="button" onClick={onLaunch} className="btn btn-primary btn-sm">
              {t('tryGeoMind')} <ArrowRight className="h-4 w-4" strokeWidth={2} />
            </button>
          </div>
          <button
            type="button"
            aria-label={t(menu ? 'closeNavigation' : 'openNavigation')}
            aria-expanded={menu}
            onClick={() => setMenu(value => !value)}
            className="menu-button lg:hidden"
          >
            {menu ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
        {menu && (
          <div className="mobile-menu lg:hidden">
            <div className="flex flex-col gap-1">
              {nav.map(item => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handleNav(item)}
                  className={`mobile-link ${active === item.id ? 'mobile-link-active' : ''}`}
                >
                  {t(item.label)}
                </button>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-2 border-t border-line pt-3">
              <LanguageSelector language={language} onChange={onLanguageChange} />
              <ThemeToggle theme={theme} onToggle={onToggleTheme} language={language} />
              <button type="button" onClick={onLaunch} className="btn btn-primary btn-sm flex-1">
                {t('tryGeoMind')}
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Hero */}
      <section id="home" className="mx-auto grid max-w-[1400px] scroll-mt-24 grid-cols-1 items-center gap-10 px-5 pb-8 pt-10 md:px-8 md:pb-12 md:pt-14 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:gap-8">
        <div>
          <div className="hero-badge mb-5">
            <span className="hero-badge-dot" aria-hidden />
            {t('aiPowered')}
          </div>
          <h1 className="mb-5 max-w-[720px] text-[34px] font-bold leading-[1.12] tracking-[-0.035em] text-primary-text md:text-[48px] lg:text-[clamp(36px,3.34vw,48px)]">
            {t('heroTitle')}<br className="hidden lg:block" />{' '}
            <span className="hero-accent">{t('heroAccent')}</span>
          </h1>
          <p className="mb-8 max-w-[480px] text-[15px] leading-7 text-secondary-text md:text-base md:leading-8">
            {t('heroDescription')}
          </p>
          <div className="mb-8 flex flex-wrap gap-3">
            <button type="button" onClick={onLaunch} className="btn btn-primary">
              {t('startExploring')} <ArrowRight className="h-4 w-4" strokeWidth={2} />
            </button>
            <button
              type="button"
              onClick={() => document.getElementById('resources')?.scrollIntoView({ behavior: 'smooth' })}
              className="btn btn-secondary"
            >
              <Play className="h-4 w-4" strokeWidth={2} fill="currentColor" />
              {t('watchDemo')}
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="avatar-stack" aria-hidden>
              {avatars.map(initials => (
                <span key={initials}>{initials}</span>
              ))}
            </div>
            <p className="text-sm text-secondary-text">{t('trustedBy')}</p>
          </div>
        </div>

        <div className="hero-visual">
          <img
            className="hero-visual-image"
            src="/images/geomind-hero.webp"
            alt={t('heroImageAlt')}
            loading="eager"
          />
          <span className="hero-orbit-beacon" aria-hidden />
        </div>
      </section>

      {/* Feature bar */}
      <section id="solutions" className="mx-auto max-w-[1400px] scroll-mt-24 px-5 pb-16 md:px-8">
        <div className="feature-bar">
          {features.map(feature => {
            const Icon = feature.icon
            return (
              <div key={feature.title} className="feature-bar-item">
                <span className={`feature-icon ${feature.tone}`}>
                  <Icon className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <span className="feature-copy">
                  <span className="feature-title">{t(feature.title)}</span>
                  <span className="feature-description">{t(feature.description)}</span>
                </span>
              </div>
            )
          })}
        </div>
        <div className="solutions-image-strip">
          <div className="solutions-image-copy">
            <span className="solutions-image-eyebrow">
              {t('spatialAnalytics')}
            </span>
            <p>{t('spatialAnalyticsDescription')}</p>
          </div>
          <img
            src="/images/hero-earth-observation-satellite.jpg"
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
          />
        </div>
      </section>

      {/* Natural language demo */}
      <section id="resources" className="relative mx-auto max-w-[1400px] scroll-mt-24 px-5 py-8 md:px-8 md:py-16">
        <div className="dotted-map" aria-hidden />
        <div className="relative grid grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-14">
          <div className="demo-map">
            <img
              src="/images/geomind-lagos.webp"
              alt={t('mapImageAlt')}
              loading="lazy"
            />
            <form
              className="demo-map-query-form"
              onSubmit={event => {
                event.preventDefault()
                onLaunch()
              }}
            >
              <input
                className="demo-map-query"
                value={demoQuery ?? t('sampleQuery')}
                onChange={event => setDemoQuery(event.target.value)}
                aria-label={t('naturalQueryLabel')}
              />
            </form>
            <button
              type="button"
              className="demo-map-action"
              aria-label={t('runSampleQuery')}
              onClick={onLaunch}
            />
          </div>

          <div>
            <h2 className="mb-4 text-[28px] font-bold leading-tight tracking-[-0.03em] text-primary-text md:text-[36px]">
              {t('fromQuestions')} <span className="hero-accent">{t('spatialInsights')}</span>
            </h2>
            <p className="mb-6 max-w-[420px] text-[15px] leading-7 text-secondary-text">
              {t('askAnything')}
            </p>
            <ul className="check-list mb-7">
              {checks.map(item => (
                <li key={item}>
                  <span className="check">
                    <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                  </span>
                  {t(item)}
                </li>
              ))}
            </ul>
            <div className="resources-earth-card">
              <img
                src="/images/hero-earth-africa.jpg"
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
              />
              <span>{t('environmentalData')}</span>
            </div>
            <button type="button" onClick={() => go('solutions')} className="inline-flex items-center gap-2 text-sm font-bold text-primary-text transition hover:text-primary">
              {t('exploreFeatures')} <ArrowRight className="h-4 w-4" strokeWidth={2} />
            </button>
          </div>
        </div>
      </section>

      {/* About / closing CTA strip */}
      {/* About / closing CTA strip */}
      <section id="about" className="mx-auto max-w-[1400px] scroll-mt-24 px-5 py-14 md:px-8 md:py-20">
        <div className="about-cta-panel">
          <div className="about-cta-image">
            <img
              src="/images/hero-africa-orbit.jpg"
              alt=""
              aria-hidden="true"
              loading="lazy"
              decoding="async"
            />
          </div>

          <div className="about-cta-content">
            <h2 className="mb-3 text-[26px] font-bold tracking-[-0.03em] text-primary-text md:text-[32px]">
              {t('closingTitle')}
            </h2>
            <p className="mb-7 max-w-[520px] text-secondary-text">
              {t('closingDescription')}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" onClick={onLaunch} className="btn btn-primary">
                {t('startExploring')} <ArrowRight className="h-4 w-4" />
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => alert(t('contactConfirmation'))}>
                {t('contactUs')}
              </button>
            </div>
          </div>
        </div>
      </section>

      <footer className="site-footer">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-6 px-5 py-8 md:px-8">
          <div>
            <Brand compact />
            <p className="mt-2 max-w-sm text-sm text-muted-text">{t('footerDescription')}</p>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <button type="button" className="footer-link" onClick={() => go('home')}>{t('home')}</button>
            <button type="button" className="footer-link" onClick={onLaunch}>{t('explore')}</button>
            <button type="button" className="footer-link" onClick={() => go('solutions')}>{t('solutions')}</button>
            <button type="button" className="footer-link" onClick={() => go('resources')}>{t('resources')}</button>
            <button type="button" className="footer-link" onClick={() => go('about')}>{t('about')}</button>
          </div>
          <div className="flex gap-2">
            <a className="social-link" aria-label="GitHub" href="https://github.com" target="_blank" rel="noreferrer">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 2C6.48 2 2 6.58 2 12.26c0 4.52 2.87 8.35 6.84 9.71.5.1.68-.22.68-.48 0-.24-.01-.87-.01-1.71-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.89 1.56 2.34 1.11 2.91.85.09-.66.35-1.11.63-1.37-2.22-.26-4.56-1.14-4.56-5.07 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.31.1-2.73 0 0 .84-.27 2.75 1.05A9.36 9.36 0 0 1 12 6.84c.85.01 1.71.12 2.51.34 1.91-1.32 2.75-1.05 2.75-1.05.55 1.42.2 2.47.1 2.73.64.72 1.03 1.63 1.03 2.75 0 3.94-2.34 4.81-4.57 5.07.36.32.68.94.68 1.9 0 1.37-.01 2.47-.01 2.81 0 .26.18.58.69.48A10.01 10.01 0 0 0 22 12.26C22 6.58 17.52 2 12 2Z" /></svg>
            </a>
            <a className="social-link" aria-label="Twitter" href="https://twitter.com" target="_blank" rel="noreferrer">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.73-8.835L1.5 2.25h7.084l4.261 5.669L18.244 2.25Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" /></svg>
            </a>
            <a className="social-link" aria-label="LinkedIn" href="https://linkedin.com" target="_blank" rel="noreferrer">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M4.98 3.5C4.98 4.88 3.88 6 2.5 6S0 4.88 0 3.5 1.12 1 2.5 1s2.48 1.12 2.48 2.5zM.5 8.5h4V23h-4V8.5zM8.5 8.5h3.8v2h.05c.53-1 1.84-2.05 3.79-2.05 4.05 0 4.8 2.67 4.8 6.14V23h-4v-6.6c0-1.57-.03-3.6-2.2-3.6-2.2 0-2.54 1.72-2.54 3.49V23h-4V8.5z" /></svg>
            </a>
            <a className="social-link" aria-label="YouTube" href="https://youtube.com" target="_blank" rel="noreferrer">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31.5 31.5 0 0 0 0 12a31.5 31.5 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31.5 31.5 0 0 0 24 12a31.5 31.5 0 0 0-.5-5.8ZM9.75 15.5v-7l6.5 3.5-6.5 3.5Z" /></svg>
            </a>
          </div>
        </div>
        <div className="border-t border-line">
          <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-2 px-5 py-4 text-xs text-muted-text md:px-8">
            <span>{t('copyright').replace('2026', String(new Date().getFullYear()))}</span>
            <span>{t('footerTagline')}</span>
          </div>
        </div>
      </footer>
    </main>
  )
}

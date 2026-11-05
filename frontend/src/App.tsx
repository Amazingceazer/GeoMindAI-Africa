import { useEffect, useState } from 'react'
import { LandingPage } from './pages/LandingPage'
import { DashboardPage } from './pages/DashboardPage'
import type { Page } from './types'
import { isLanguage, type Language } from './i18n'

export default function App() {
  const [page, setPage] = useState<Page>('landing')
  const [language, setLanguage] = useState<Language>(() => {
    const saved = localStorage.getItem('geomind-language')
    return isLanguage(saved) ? saved : 'en'
  })
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('geomind-theme')
    if (saved === 'light' || saved === 'dark') return saved
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  })

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('geomind-theme', theme)
    document.querySelector('meta[name="theme-color"]')?.setAttribute(
      'content',
      theme === 'dark' ? '#0b1424' : '#f7f9fc',
    )
  }, [theme])

  useEffect(() => {
    document.documentElement.lang = language
    localStorage.setItem('geomind-language', language)
  }, [language])

  const toggleTheme = () => setTheme(current => (current === 'dark' ? 'light' : 'dark'))

  return page === 'landing' ? (
    <LandingPage
      theme={theme}
      onToggleTheme={toggleTheme}
      language={language}
      onLanguageChange={setLanguage}
      onLaunch={() => {
        setPage('dashboard')
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }}
    />
  ) : (
    <DashboardPage
      theme={theme}
      onToggleTheme={toggleTheme}
      onHome={() => setPage('landing')}
      language={language}
      onLanguageChange={setLanguage}
    />
  )
}

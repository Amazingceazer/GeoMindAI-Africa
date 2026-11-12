import { useEffect, useState } from 'react'
import { LandingPage } from './pages/LandingPage'
import { ExperienceSelectionPage } from './pages/ExperienceSelectionPage'
import type { WorkspaceExperience } from './pages/ExperienceSelectionPage'
import { DashboardPage } from './pages/DashboardPage'
import { GeoMindPlannerPage } from './pages/GeoMindPlannerPage'
import { isLanguage, type Language } from './i18n'

type AppPage = 'landing' | 'experience' | 'community' | 'planner'

const EXPERIENCE_STORAGE_KEY = 'geomind-experience'

function isWorkspaceExperience(value: string | null): value is WorkspaceExperience {
  return (
    value === 'community' ||
    value === 'professional' ||
    value === 'organisation'
  )
}

function readSavedExperience(): WorkspaceExperience {
  const saved = localStorage.getItem(EXPERIENCE_STORAGE_KEY)
  return isWorkspaceExperience(saved) ? saved : 'community'
}

export default function App() {
  const [page, setPage] = useState<AppPage>('landing')

  const [language, setLanguage] = useState<Language>(() => {
    const saved = localStorage.getItem('geomind-language')
    return isLanguage(saved) ? saved : 'en'
  })

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('geomind-theme')

    if (saved === 'light' || saved === 'dark') {
      return saved
    }

    return window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light'
  })

  const [selectedExperience, setSelectedExperience] =
    useState<WorkspaceExperience>(readSavedExperience)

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

  const toggleTheme = () => {
    setTheme(current => current === 'dark' ? 'light' : 'dark')
  }

  const launchExperienceSelection = () => {
    setSelectedExperience(readSavedExperience())
    setPage('experience')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const selectExperience = (experience: WorkspaceExperience) => {
    setSelectedExperience(experience)
    localStorage.setItem(EXPERIENCE_STORAGE_KEY, experience)
  }

  const continueToDashboard = () => {
    localStorage.setItem(EXPERIENCE_STORAGE_KEY, selectedExperience)
    setPage(selectedExperience === 'community' ? 'community' : 'planner')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const changeExperience = (experience: WorkspaceExperience) => {
    setSelectedExperience(experience)
    localStorage.setItem(EXPERIENCE_STORAGE_KEY, experience)
    setPage(experience === 'community' ? 'community' : 'planner')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const returnFromDashboard = () => {
    setSelectedExperience(readSavedExperience())
    setPage('landing')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (page === 'experience') {
    return (
      <ExperienceSelectionPage
        language={language}
        selectedExperience={selectedExperience}
        onSelectExperience={selectExperience}
        onBack={() => {
          setPage('landing')
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }}
        onContinue={continueToDashboard}
      />
    )
  }

  if (page === 'community') {
    return (
      <DashboardPage
        theme={theme}
        onToggleTheme={toggleTheme}
        onHome={returnFromDashboard}
        language={language}
        onLanguageChange={setLanguage}
        initialExperience="community"
        onExperienceChange={changeExperience}
      />
    )
  }

  if (page === 'planner') {
    return (
      <GeoMindPlannerPage
        experience={selectedExperience === 'organisation' ? 'organisation' : 'professional'}
        onExperienceChange={changeExperience}
        theme={theme}
        onToggleTheme={toggleTheme}
        onHome={returnFromDashboard}
        language={language}
        onLanguageChange={setLanguage}
      />
    )
  }

  return (
    <LandingPage
      theme={theme}
      onToggleTheme={toggleTheme}
      language={language}
      onLanguageChange={setLanguage}
      onLaunch={launchExperienceSelection}
    />
  )
}

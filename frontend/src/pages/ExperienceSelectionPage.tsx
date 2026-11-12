import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Briefcase,
  Check,
  CloudRain,
  Droplets,
  Layers3,
  Leaf,
  Map,
  MapPin,
  Mountain,
  Sprout,
  Users,
  Waves,
  Wind,
} from 'lucide-react'
import type { Language } from '../i18n'
import './ExperienceSelectionPage.css'

export type WorkspaceExperience =
  | 'community'
  | 'professional'
  | 'organisation'

type Props = {
  language: Language
  selectedExperience: WorkspaceExperience
  onSelectExperience: (experience: WorkspaceExperience) => void
  onBack: () => void
  onContinue: () => void
}

const content: Record<Language, {
  eyebrow: string
  heading: string
  description: string
  community: string
  professional: string
  organisation: string
  communityAudience: string
  professionalAudience: string
  organisationAudience: string
  communityDescription: string
  professionalDescription: string
  organisationDescription: string
  selected: string
  back: string
  continue: string
  footer: string
}> = {
  en: {
    eyebrow: 'YOUR GEO MIND AI WORKSPACE',
    heading: 'How will you use GeoMindAI?',
    description: 'Choose the workspace that best describes what you want to do. You can change it later.',
    community: 'Community',
    professional: 'Professional',
    organisation: 'Organisation',
    communityAudience: 'Residents · Farmers · Community leaders',
    professionalAudience: 'GIS · Environment · Planning',
    organisationAudience: 'NGOs · Government · Institutions',
    communityDescription: 'Understand local environmental conditions, explore community risks, prepare for hazards and access practical information.',
    professionalDescription: 'Explore spatial information, assess locations and use geospatial screening tools for professional work.',
    organisationDescription: 'Explore community conditions, environmental exposure and information that can support programmes and decisions.',
    selected: 'Selected workspace',
    back: 'Back to home',
    continue: 'Continue to workspace',
    footer: 'GeoMindAI Africa · Geospatial intelligence for better decisions',
  },
  ha: {
    eyebrow: 'WURIN AI NA GEO MIND',
    heading: 'Ta yaya za ka yi amfani da GeoMindAI?',
    description: 'Zaɓi wurin aiki da ya fi dacewa da abin da kake son yi. Za ka iya canza shi daga baya.',
    community: 'Al’umma',
    professional: 'Kwararru',
    organisation: 'Ƙungiya',
    communityAudience: 'Mazauna · Manoma · Shugabannin al’umma',
    professionalAudience: 'GIS · Muhalli · Tsare-tsare',
    organisationAudience: 'NGOs · Gwamnati · Cibiyoyi',
    communityDescription: 'Fahimci yanayin muhalli, haɗurran al’umma da hanyoyin shiri don kariya.',
    professionalDescription: 'Binciki bayanan sararin ƙasa, wurare da kayan aikin nazarin GIS.',
    organisationDescription: 'Binciki yanayin al’umma da bayanan muhalli don taimaka wa shirye-shirye da yanke shawara.',
    selected: 'Wurin aiki da aka zaɓa',
    back: 'Komawa gida',
    continue: 'Ci gaba zuwa wurin aiki',
    footer: 'GeoMindAI Africa · Ilimin ƙasa don ingantattun shawarwari',
  },
  ig: {
    eyebrow: 'Ebe ỌRỤ GEO MIND AI GỊ',
    heading: 'Kedu otu ị ga-esi jiri GeoMindAI?',
    description: 'Họrọ ebe ọrụ kacha dabara n’ihe ịchọrọ ime. Ị nwere ike ịgbanwe ya ma emechaa.',
    community: 'Obodo',
    professional: 'Ndị Ọkachamara',
    organisation: 'Nzukọ',
    communityAudience: 'Ndị bi ebe ahụ · Ndị ọrụ ugbo · Ndị isi obodo',
    professionalAudience: 'GIS · Gburugburú · Atụmatụ',
    organisationAudience: 'NGO · Gọọmentị · Ụlọ ọrụ',
    communityDescription: 'Ghọta ọnọdụ gburugburu ebe obibi, ihe egwu obodo na ụzọ isi kwadebe.',
    professionalDescription: 'Nyochaa ozi gbasara ala, ebe dị iche iche na ngwa nyocha GIS.',
    organisationDescription: 'Nyochaa ọnọdụ obodo na ozi gburugburu ebe obibi iji kwado mkpebi na mmemme.',
    selected: 'Ebe ọrụ ahọpụtara',
    back: 'Laghachi n’ụlọ',
    continue: 'Gaa n’ihu n’ebe ọrụ',
    footer: 'GeoMindAI Africa · Ozi gbasara ala maka mkpebi ka mma',
  },
  yo: {
    eyebrow: 'ÀYÀN ÀGBÈGBÈ GEO MIND AI RẸ',
    heading: 'Báwo ni o ṣe fẹ́ lo GeoMindAI?',
    description: 'Yan ibi iṣẹ́ tó bá ohun tí o fẹ́ ṣe mu jù. O lè yí i padà lẹ́yìn náà.',
    community: 'Àwùjọ',
    professional: 'Amọ̀ṣẹ́',
    organisation: 'Àjọ',
    communityAudience: 'Àwọn olùgbé · Àwọn àgbẹ̀ · Àwọn aṣáájú àwùjọ',
    professionalAudience: 'GIS · Ayíká · Ìṣètò',
    organisationAudience: 'NGO · Ìjọba · Àwọn ilé-iṣẹ́',
    communityDescription: 'Loye ipo ayika, ewu agbegbe ati bi a ṣe le mura silẹ fun awọn ajalu.',
    professionalDescription: 'Ṣàyẹ̀wò ìwífún ilẹ̀, àwọn ibi àti àwọn irinṣẹ́ ìṣàyẹ̀wò GIS.',
    organisationDescription: 'Ṣàyẹ̀wò ipo agbegbe ati alaye ayika lati ṣe atilẹyin awọn eto ati ipinnu.',
    selected: 'Ibi iṣẹ́ tí a yàn',
    back: 'Padà sí ojúlé',
    continue: 'Tẹ̀síwájú sí ibi iṣẹ́',
    footer: 'GeoMindAI Africa · Ìmọ̀ ilẹ̀ fún ìpinnu tó dára',
  },
  pcm: {
    eyebrow: 'YOUR GEO MIND AI WORKSPACE',
    heading: 'How you wan use GeoMindAI?',
    description: 'Choose the workspace wey match wetin you wan do. You fit change am later.',
    community: 'Community',
    professional: 'Professional',
    organisation: 'Organisation',
    communityAudience: 'Residents · Farmers · Community leaders',
    professionalAudience: 'GIS · Environment · Planning',
    organisationAudience: 'NGOs · Government · Institutions',
    communityDescription: 'Understand your environment, check community risks and prepare for hazards.',
    professionalDescription: 'Explore spatial information, assess locations and use geospatial screening tools.',
    organisationDescription: 'Explore community conditions and environmental information to support decisions.',
    selected: 'Selected workspace',
    back: 'Go back home',
    continue: 'Continue to workspace',
    footer: 'GeoMindAI Africa · Geospatial intelligence for better decisions',
  },
}

const experiences: {
  id: WorkspaceExperience
  icon: typeof Users
  accent: string
  audienceKey: 'communityAudience' | 'professionalAudience' | 'organisationAudience'
  descriptionKey: 'communityDescription' | 'professionalDescription' | 'organisationDescription'
  titleKey: 'community' | 'professional' | 'organisation'
  features: { icon: typeof Map; label: string }[]
}[] = [
  {
    id: 'community',
    icon: Users,
    accent: 'community',
    titleKey: 'community',
    audienceKey: 'communityAudience',
    descriptionKey: 'communityDescription',
    features: [
      { icon: Waves, label: 'Flood awareness' },
      { icon: Sprout, label: 'Farmer intelligence' },
      { icon: CloudRain, label: 'Weather insights' },
    ],
  },
  {
    id: 'professional',
    icon: Briefcase,
    accent: 'professional',
    titleKey: 'professional',
    audienceKey: 'professionalAudience',
    descriptionKey: 'professionalDescription',
    features: [
      { icon: Layers3, label: 'Spatial analysis' },
      { icon: Mountain, label: 'Terrain assessment' },
      { icon: MapPin, label: 'Location screening' },
    ],
  },
  {
    id: 'organisation',
    icon: Building2,
    accent: 'organisation',
    titleKey: 'organisation',
    audienceKey: 'organisationAudience',
    descriptionKey: 'organisationDescription',
    features: [
      { icon: Leaf, label: 'Environmental exposure' },
      { icon: Droplets, label: 'Community conditions' },
      { icon: Wind, label: 'Programme insights' },
    ],
  },
]

export function ExperienceSelectionPage({
  language,
  selectedExperience,
  onSelectExperience,
  onBack,
  onContinue,
}: Props) {
  const t = content[language] || content.en

  return (
    <main className="experience-selection">
      <div className="experience-atmosphere" aria-hidden="true">
        <div className="experience-orbit experience-orbit-one" />
        <div className="experience-orbit experience-orbit-two" />
        <div className="experience-topographic" />
      </div>

      <div className="experience-shell">
        <header className="experience-brandbar">
          <a className="experience-brand" href="#" onClick={(event) => {
            event.preventDefault()
            onBack()
          }}>
            <span className="experience-brand-symbol">
              <GlobeBrand />
            </span>
            <span>
              <strong>GeoMindAI</strong>
              <small>AFRICA</small>
            </span>
          </a>

          <div className="experience-brand-note">
            <span className="experience-live-dot" />
            GEOSPATIAL INTELLIGENCE
          </div>
        </header>

        <section className="experience-main">
          <div className="experience-intro">
            <div className="experience-eyebrow">
              <Leaf size={14} />
              {t.eyebrow}
            </div>

            <h1>{t.heading}</h1>
            <p>{t.description}</p>

            <div className="experience-intro-detail">
              <span><Map size={15} /> Spatial intelligence</span>
              <span><Waves size={15} /> Environmental insights</span>
              <span><Mountain size={15} /> Grounded decisions</span>
            </div>
          </div>

          <div className="experience-cards" role="group" aria-label="Choose your workspace">
            {experiences.map((experience) => {
              const Icon = experience.icon
              const isSelected = selectedExperience === experience.id

              return (
                <button
                  key={experience.id}
                  type="button"
                  className={`experience-card experience-card-${experience.accent}${isSelected ? ' is-selected' : ''}`}
                  aria-pressed={isSelected}
                  onClick={() => onSelectExperience(experience.id)}
                >
                  <div className="experience-card-top">
                    <span className="experience-card-icon">
                      <Icon size={25} strokeWidth={1.7} />
                    </span>
                    <span className={`experience-card-check${isSelected ? ' checked' : ''}`}>
                      {isSelected && <Check size={15} strokeWidth={3} />}
                    </span>
                  </div>

                  <div className="experience-card-heading">
                    <h2>{t[experience.titleKey]}</h2>
                    <p>{t[experience.audienceKey]}</p>
                  </div>

                  <p className="experience-card-description">
                    {t[experience.descriptionKey]}
                  </p>

                  <div className="experience-card-features">
                    {experience.features.map((feature) => {
                      const FeatureIcon = feature.icon
                      return (
                        <span key={feature.label}>
                          <FeatureIcon size={13} />
                          {feature.label}
                        </span>
                      )
                    })}
                  </div>

                  <div className="experience-card-bottom">
                    <span>{isSelected ? t.selected : 'Explore workspace'}</span>
                    <ArrowRight size={17} />
                  </div>
                </button>
              )
            })}
          </div>

          <div className="experience-actions">
            <button className="experience-back" type="button" onClick={onBack}>
              <ArrowLeft size={17} />
              {t.back}
            </button>

            <button className="experience-continue" type="button" onClick={onContinue}>
              {t.continue}
              <ArrowRight size={18} />
            </button>
          </div>
        </section>

        <footer className="experience-footer">
          <span>{t.footer}</span>
          <span className="experience-footer-mark">
            <Layers3 size={14} /> Built around the world we live in
          </span>
        </footer>
      </div>
    </main>
  )
}

function GlobeBrand() {
  return (
    <span className="experience-globe">
      <Map size={22} strokeWidth={1.7} />
      <span />
    </span>
  )
}

import { GeoModuleIcon } from '../components/GeoModuleIcon'
import { apiFetch } from '../services/api'
import { stateHistory } from '../data/stateHistory'
import { stateGeography } from '../data/stateGeography'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from 'react'
import {
  Check,
  ChevronRight,
  CircleAlert,
  CloudSun,
  Sprout,
  ClipboardList,
  Download,
  FileText,
  GripVertical,
  Home,
  Map,
  MessageCircle,
  UserRound,
  HeartPulse,
  Loader2,
  LocateFixed,
  MapPin,
  RefreshCw,
  Sparkles,
  ShieldCheck,
  Users,
  Waves,
  Wind,
  X,
} from 'lucide-react'
import dejavuSansUrl from 'dejavu-fonts-ttf/ttf/DejaVuSans.ttf?url'
import { Brand } from '../components/Brand'
import { GeoMap } from '../components/GeoMap'
import { PollutionPanel } from '../components/PollutionPanel'
import { FarmerIntelligencePanel } from '../components/FarmerIntelligencePanel'
import { CommunityReportsPanel } from '../components/CommunityReportsPanel'
import {
  CommunityResiliencePanel,
  readCommunityChecklistSnapshot,
} from '../components/CommunityResiliencePanel'
import { AIChat } from '../components/AIChat'
import { GeoMindNews } from '../components/GeoMindNews'
import { ThemeToggle } from '../components/ThemeToggle'
import type { FloodSite, Risk } from '../types'
import { LanguageSelector } from '../components/LanguageSelector'
import { translate, type Language, type TranslationKey } from '../i18n'
import type { AdditionalAnalysisModules, AnalysisMode } from '../services/aiService'
import type { GeoMindContext } from '../services/aiService'
import { locateByIp, type IpLocation } from '../services/locationService'
import {
  analyzeWeatherVulnerability,
  type WeatherAnalysis,
  type WeatherFacility,
  type WeatherRecommendationCode,
  type WeatherRiskLevel,
  type WeatherTargetKey,
  type WeatherVulnerableGroup,
} from '../services/weatherService'
import {
  analyzePollution,
  type PollutionAnalysis,
  type PollutionCategory,
} from '../services/pollutionService'
import {
  createUnifiedAssessment,
  type ModuleEvidence,
} from '../services/intelligenceService'
import { fetchVerifiedCommunityReports } from '../services/reportsService'

type Mode = AnalysisMode
type WorkspacePanel = AnalysisMode | 'community' | 'farmer' | 'reports'
type TargetKey = WeatherTargetKey

const states: Record<string, [number, number]> = {
  Abuja: [9.0765, 7.3986], Abia: [5.5321, 7.486], Adamawa: [9.3265, 12.3987], 'Akwa Ibom': [4.9057, 8.3388],
  Anambra: [6.2201, 7.0702], Bauchi: [10.3104, 9.845], Bayelsa: [4.7719, 6.0699], Benue: [7.7337, 8.5391],
  Borno: [11.8303, 13.155], 'Cross River': [5.3332, 8.565], Delta: [6.2141, 6.2281], Ebonyi: [6.2649, 8.0137],
  Edo: [6.3176, 5.6145], Ekiti: [7.7185, 5.3109], Enugu: [6.4526, 7.5104], Gombe: [10.2791, 11.1731],
  Imo: [5.4827, 7.0361], Jigawa: [12.2281, 9.558], Kaduna: [10.5105, 7.4165], Kano: [12.0022, 8.5919],
  Katsina: [12.9908, 7.6018], Kebbi: [12.4539, 4.1976], Kogi: [7.8249, 6.6902], Kwara: [8.4794, 4.5418],
  Lagos: [6.5244, 3.3792], Nasarawa: [8.5387, 7.7059], Niger: [9.6018, 6.1162], Ogun: [7.1571, 3.3472],
  Ondo: [7.097, 5.1908], Osun: [7.7556, 4.552], Oyo: [7.3776, 3.947], Plateau: [9.8965, 8.8583],
  Rivers: [4.8156, 7.0498], Sokoto: [13.0059, 5.2476], Taraba: [7.9994, 10.4893], Yobe: [11.3969, 11.0194],
  Zamfara: [12.1617, 6.2681],
}

const IP_LOCATION_STORAGE_KEY = 'geomind-ip-location'

function readSavedIpLocation(): IpLocation | undefined {
  try {
    const saved = localStorage.getItem(IP_LOCATION_STORAGE_KEY)
    if (!saved) return undefined
    const location = JSON.parse(saved) as Partial<IpLocation>
    if (
      typeof location.latitude !== 'number' ||
      typeof location.longitude !== 'number' ||
      typeof location.label !== 'string' ||
      !Number.isFinite(location.latitude) ||
      !Number.isFinite(location.longitude) ||
      location.latitude < -90 ||
      location.latitude > 90 ||
      location.longitude < -180 ||
      location.longitude > 180
    ) {
      return undefined
    }
    return {
      latitude: location.latitude,
      longitude: location.longitude,
      label: location.label,
    }
  } catch {
    return undefined
  }
}

const tags: Record<TargetKey, [string, string][][]> = {
  worship: [[['amenity', 'place_of_worship']]],
  mosque: [[['amenity', 'place_of_worship'], ['religion', 'muslim']]],
  school: [[['amenity', 'school']], [['amenity', 'kindergarten']]],
  hospital: [[['amenity', 'hospital']], [['amenity', 'clinic']], [['healthcare', 'hospital']]],
  market: [[['amenity', 'marketplace']], [['shop', 'mall']]],
  public: [[['building', 'public']], [['amenity', 'townhall']], [['amenity', 'government']]],
  community: [[['amenity', 'community_centre']], [['amenity', 'social_facility']]],
  health: [[['amenity', 'doctors']], [['amenity', 'pharmacy']], [['healthcare', 'clinic']]],
  outdoor: [
    [['building', 'construction']],
    [['amenity', 'bus_station']],
    [['leisure', 'sports_centre']],
    [['leisure', 'stadium']],
    [['leisure', 'pitch']],
    [['leisure', 'playground']],
  ],
}

const labels: Record<TargetKey, string> = {
  worship: 'Churches', mosque: 'Mosques', school: 'Schools', hospital: 'Hospitals',
  market: 'Markets', public: 'Public buildings', community: 'Community centres', health: 'Health centres',
  outdoor: 'Outdoor workplaces and transport',
}

const targetLabelKeys: Record<TargetKey, TranslationKey> = {
  worship: 'churches',
  mosque: 'mosques',
  school: 'schools',
  hospital: 'hospitals',
  market: 'markets',
  public: 'publicBuildings',
  community: 'communityCentres',
  health: 'healthCentres',
  outdoor: 'outdoorTargets',
}

const vulnerableGroupTranslationKeys: Record<WeatherVulnerableGroup, TranslationKey> = {
  older_adults: 'weatherGroupOlderAdults',
  patients: 'weatherGroupPatients',
  children: 'weatherGroupChildren',
  outdoor_workers: 'weatherGroupOutdoorWorkers',
  outdoor_travellers: 'weatherGroupOutdoorTravellers',
}

const weatherRecommendationTranslationKeys: Record<WeatherRecommendationCode, TranslationKey> = {
  carry_umbrella: 'weatherRecommendationRainUmbrella',
  rain_watch: 'weatherRecommendationRainWatch',
  heavy_rain_safety: 'weatherRecommendationHeavyRain',
  heat_precautions: 'weatherRecommendationHeat',
  extreme_heat_safety: 'weatherRecommendationExtremeHeat',
  uv_protection: 'weatherRecommendationUv',
  wind_safety: 'weatherRecommendationWind',
  cold_precautions: 'weatherRecommendationCold',
  check_children_facilities: 'weatherRecommendationChildrenFacilities',
  check_health_facilities: 'weatherRecommendationHealthFacilities',
  check_older_adult_facilities: 'weatherRecommendationOlderAdultFacilities',
  adapt_outdoor_activities: 'weatherRecommendationOutdoorFacilities',
  no_elevated_advisory: 'weatherRecommendationClear',
}

const weatherHazardTranslationKeys: Record<string, TranslationKey> = {
  heat: 'hazardHeat',
  heavy_rain: 'hazardHeavyRain',
  strong_wind: 'hazardStrongWind',
  high_uv: 'hazardHighUv',
  cold: 'hazardCold',
}

const siteTypeKeys: Record<string, TranslationKey> = {
  Hospital: 'hospitals',
  hospital: 'hospitals',
  Clinic: 'healthCentres',
  clinic: 'healthCentres',
  School: 'schools',
  school: 'schools',
  Pharmacy: 'healthCentres',
  pharmacy: 'healthCentres',
  Market: 'markets',
  market: 'markets',
  church: 'churches',
  mosque: 'mosques',
  public: 'publicBuildings',
  community: 'communityCentres',
  Churches: 'churches',
  Mosques: 'mosques',
  'Public buildings': 'publicBuildings',
  'Community centres': 'communityCentres',
  'Health centres': 'healthCentres',
}

const colors: Record<Risk, string> = {
  critical: '#ef4444', high: '#f97316', medium: '#eab308', low: '#22c55e',
}

const riskLabelKeys: Record<Risk, TranslationKey> = {
  critical: 'riskCritical',
  high: 'riskHigh',
  medium: 'riskMedium',
  low: 'riskLow',
}

const weatherRiskTranslationKeys: Record<WeatherRiskLevel, TranslationKey> = {
  minimal: 'weatherRiskMinimal',
  low: 'riskLow',
  moderate: 'riskMedium',
  high: 'riskHigh',
  severe: 'weatherRiskSevere',
  extreme: 'weatherRiskExtreme',
}

function distanceKm(from: FloodSite, to: FloodSite) {
  const radians = Math.PI / 180
  const latitudeDelta = (to.lat - from.lat) * radians
  const longitudeDelta = (to.lng - from.lng) * radians
  const arc =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(from.lat * radians) *
      Math.cos(to.lat * radians) *
      Math.sin(longitudeDelta / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(arc), Math.sqrt(1 - arc))
}

function isHealthcareFacility(site: FloodSite) {
  return /hospital|clinic|health|pharmacy/i.test(`${site.type} ${site.name}`)
}

const weatherLimitationTranslationKeys: TranslationKey[] = [
  'weatherLimitationArea',
  'weatherLimitationFacilities',
  'weatherLimitationScores',
  'weatherLimitationFlood',
  'weatherLimitationDistance',
  'weatherLimitationOsm',
]

function saveBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.append(link)
  link.click()
  window.setTimeout(() => {
    link.remove()
    URL.revokeObjectURL(url)
  }, 1000)
}

const defaults: Record<Exclude<Mode, 'weather' | 'pollution'>, Record<TargetKey, boolean>> = {
  flood: { worship: true, mosque: true, school: false, hospital: true, market: false, public: false, community: false, health: true, outdoor: false },
  healthcare: { worship: false, mosque: false, school: false, hospital: true, market: false, public: false, community: false, health: true, outdoor: false },
}

export type WorkspaceExperience = 'community' | 'professional' | 'organisation'

const experienceLabels: Record<Language, Record<WorkspaceExperience, string>> = {
  en: { community: 'Community', professional: 'Professional', organisation: 'Organisation' },
  ha: { community: 'Al’umma', professional: 'Kwararru', organisation: 'Ƙungiya' },
  ig: { community: 'Obodo', professional: 'Ndị Ọkachamara', organisation: 'Nzukọ' },
  yo: { community: 'Agbegbe', professional: 'Amọ̀ṣẹ́', organisation: 'Àjọ' },
  pcm: { community: 'Community', professional: 'Professional', organisation: 'Organisation' },
}

const experienceGuidance: Record<Language, Record<WorkspaceExperience, string>> = {
  en: {
    community: 'Explore local flood exposure, weather conditions and access to essential services.',
    professional: 'Review spatial layers, analysis areas and mapped facilities for evidence-led assessment.',
    organisation: 'Assess community conditions, environmental exposure and access to essential services.',
  },
  ha: {
    community: 'Bincika hadarin ambaliya, yanayin yanayi da samun muhimman ayyuka a yankinku.',
    professional: 'Duba bayanan taswira, yankunan bincike da wuraren ayyuka domin tantancewa.',
    organisation: 'Tantance yanayin al’umma, hadarin muhalli da samun muhimman ayyuka.',
  },
  ig: {
    community: 'Nyocha ihe ize ndụ ide mmiri, ọnọdụ ihu igwe na ohere ịnweta ọrụ dị mkpa.',
    professional: 'Nyochaa data maapụ, mpaghara nyocha na ebe ọrụ maka nyocha doro anya.',
    organisation: 'Nyochaa ọnọdụ obodo, ihe egwu gburugburu ebe obibi na ohere ọrụ dị mkpa.',
  },
  yo: {
    community: 'Ṣàyẹ̀wò ewu ìkún omi, ipò ojú ọjọ́ àti bí a ṣe lè rí àwọn iṣẹ́ pàtàkì ní agbègbè rẹ.',
    professional: 'Ṣàyẹ̀wò àwọn àfikún àwòrán ilẹ̀, agbègbè ìṣàyẹ̀wò àti àwọn ibi iṣẹ́.',
    organisation: 'Ṣàyẹ̀wò ipò àwùjọ, ewu àyíká àti bí àwọn ènìyàn ṣe ń rí àwọn iṣẹ́ pàtàkì.',
  },
  pcm: {
    community: 'Check flood risk, weather condition and how people fit access important services for your area.',
    professional: 'Review map layers, analysis areas and mapped facilities to support your assessment.',
    organisation: 'Check community conditions, environmental exposure and access to important services.',
  },
}

export function DashboardPage({
  onHome,
  theme,
  onToggleTheme,
  language,
  onLanguageChange,
  initialExperience,
  onExperienceChange,
}: {
  onHome: () => void
  theme: 'dark' | 'light'
  onToggleTheme: () => void
  language: Language
  onLanguageChange: (language: Language) => void
  initialExperience: WorkspaceExperience
  onExperienceChange: (experience: WorkspaceExperience) => void
}) {
  const [experience, setExperience] = useState<WorkspaceExperience>(initialExperience)

  const selectExperience = (next: WorkspaceExperience) => {
    setExperience(next)
    localStorage.setItem('geomind-experience', next)
    onExperienceChange(next)
  }


  const [ipLocation, setIpLocation] = useState<IpLocation | undefined>(readSavedIpLocation)
  const [mode, setMode] = useState<Mode>('flood')
  const [state, setState] = useState('Abuja')
  const [selectedCoordinates, setSelectedCoordinates] = useState<[number, number]>(() =>
    ipLocation ? [ipLocation.latitude, ipLocation.longitude] : states.Abuja,
  )
  const [customMapLocation, setCustomMapLocation] = useState(Boolean(ipLocation))
  const [locationName, setLocationName] = useState(ipLocation?.label ?? '')
  const [locationLoading, setLocationLoading] = useState(false)
  const [locationError, setLocationError] = useState('')
  const [radius, setRadius] = useState(10)
  const [sites, setSites] = useState<FloodSite[]>([])
  const [selected, setSelected] = useState<FloodSite>()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showChat, setShowChat] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [communityMenuOpen, setCommunityMenuOpen] = useState(false)
  const [sidebarExpanded, setSidebarExpanded] = useState(false)
  const [geoNewsOpen, setGeoNewsOpen] = useState(false)
  const [reportMenuOpen, setReportMenuOpen] = useState(false)
  const [reportError, setReportError] = useState('')
  const [locationMessage, setLocationMessage] = useState<string>()
  const [checked, setChecked] = useState(defaults.flood)
  const [activePanel, setActivePanel] = useState<WorkspacePanel | null>(null)
  const [weather, setWeather] = useState<WeatherAnalysis>()
  const [weatherLoading, setWeatherLoading] = useState(false)
  const [weatherError, setWeatherError] = useState('')
  const weatherRequestId = useRef(0)
  const [pollutionCategory, setPollutionCategory] = useState<PollutionCategory>('air')
  const [pollution, setPollution] = useState<PollutionAnalysis>()
  const [pollutionLoading, setPollutionLoading] = useState(false)
  const [pollutionError, setPollutionError] = useState('')
  const pollutionRequestId = useRef(0)
  const ipLookupStarted = useRef(false)

  const center = selectedCoordinates
  const activeTargets = (Object.keys(checked) as TargetKey[]).filter(key => checked[key])
  const sorted = [...sites].sort((a, b) => a.distance - b.distance)
  const weatherSites = (weather?.facilities ?? []).map(weatherFacilityToSite)
  const mapSites = mode === 'pollution' ? [] : mode === 'weather' ? weatherSites : sites
  const nearbyHealthcare = selected
    ? [...sites, ...weatherSites]
        .filter(site =>
          site.id !== selected.id &&
          site.source === 'OSM' &&
          isHealthcareFacility(site),
        )
        .map(site => ({ site, distance: distanceKm(selected, site) }))
        .sort((a, b) => a.distance - b.distance)[0]
    : undefined
  const t = (key: TranslationKey, values?: Record<string, string | number>) =>
    translate(key, language, values)
  const reportAvailable = !loading && !weatherLoading && !pollutionLoading

  const downloadReport = async (format: 'pdf' | 'csv' | 'json' | 'txt') => {
    const report = {
      report_type: mode,
      assessment_area: customMapLocation ? locationName || t('selectLocation') : state,
      center: { latitude: center[0], longitude: center[1] },
      radius_km: radius,
      generated_at: new Date().toISOString(),
      analysis: mode === 'pollution'
        ? pollution ?? {
            status: 'not_run',
            category: pollutionCategory,
            data_availability_note:
              'Pollution analysis was not run. Missing data does not mean the area is pollution-free.',
          }
        : mode === 'weather'
          ? weather
          : mode === 'flood'
            ? {
                assessment_status: 'not_assessed',
                assessment_note: 'Flood risk has not been assessed for these locations.',
                data_source_note: 'OpenStreetMap identifies mapped assets and geographic features; it does not establish flood probability or confirm inundation.',
                sites,
              }
            : { sites },
    }
    const fileName = `geomindai-${mode}-${state.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
    const weatherRows = mode === 'weather' && weather
      ? weather.facilities.map(facility => [
          mode, facility.name, facility.type, facility.risk_level, '',
          facility.distance_km, facility.latitude, facility.longitude,
          facility.vulnerable_groups.join('; '),
        ])
      : []
    const siteRows = mode !== 'weather' && mode !== 'pollution'
      ? sites.map(site => mode === 'flood'
          ? [
              mode, site.name, site.type, '', '',
              site.distance, site.lat, site.lng,
              `${site.source}; Flood risk not assessed; OpenStreetMap asset context only`,
            ]
          : [
              mode, site.name, site.type, site.risk, site.score,
              site.distance, site.lat, site.lng, site.source,
            ])
      : []
    const pollutionRows = mode === 'pollution'
      ? pollution
        ? [
            ...pollution.metrics.map(metric => [
              'pollution_measurement',
              metric.label,
              pollution.category,
              '',
              metric.value,
              '',
              pollution.analysis_area.latitude,
              pollution.analysis_area.longitude,
              metric.unit,
            ]),
            ...pollution.provider_aqi.map(aqi => [
              'pollution_aqi',
              aqi.type,
              pollution.category,
              '',
              aqi.value,
              '',
              pollution.analysis_area.latitude,
              pollution.analysis_area.longitude,
              'Provider AQI scale. US AQI and European AQI are different scales and must not be directly compared.',
            ]),
            ...pollution.limitations.map(item => [
              'pollution_limitation',
              item,
              pollution.category,
              '',
              '',
              '',
              pollution.analysis_area.latitude,
              pollution.analysis_area.longitude,
              'Data limitation',
            ]),
            ...pollution.recommendations.map(item => [
              'pollution_recommendation',
              item,
              pollution.category,
              '',
              '',
              '',
              pollution.analysis_area.latitude,
              pollution.analysis_area.longitude,
              'Recommendation',
            ]),
          ]
        : [[
            'pollution_status',
            'Analysis not run',
            pollutionCategory,
            '',
            '',
            '',
            center[0],
            center[1],
            'No pollution measurements available. Missing data does not mean pollution-free.',
          ]]
      : []

    const csvRows = [
      ['analysis_mode', 'name', 'type', 'risk_level', 'score', 'distance_km', 'latitude', 'longitude', 'details'],
      [
        'summary', state, mode,
        mode === 'weather' && weather ? weather.primary_risk.risk_level : '',
        '', '', center[0], center[1],
        `radius_km=${radius}${mode === 'weather' && weather ? `; modelled_area_population=${weather.population.total_population ?? 'unavailable'}; population_year=${weather.population.data_year ?? 'unavailable'}; population_source=${weather.population.data_source ?? 'unavailable'}` : ''}${mode === 'pollution' ? `; status=${pollution?.status ?? 'not_run'}; category=${pollutionCategory}; provider=${pollution?.provider ?? 'not available'}; model=${pollution?.model ?? 'not available'}` : ''}`,
      ],
      ...weatherRows,
      ...siteRows,
      ...pollutionRows,
    ]
    const csv = csvRows
      .map(row => row.map(value => `"${String(value ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\r\n')
    const reportLines = [
      t('reportTitle'),
      `${t('analysisMode')}: ${mode === 'pollution' ? t('pollutionIntelligence') : mode === 'flood' ? t('floodRisk') : mode === 'healthcare' ? t('healthcareDistance') : t('weatherVulnerability')}`,
      `${t('assessmentArea')}: ${state}`,
      `${t('analysisRadius')}: ${radius} km`,
      `${t('reportCoordinates')}: ${center[0].toFixed(5)}, ${center[1].toFixed(5)}`,
      `${t('reportGenerated')}: ${new Date(report.generated_at).toLocaleString(language)}`,
    ]
    if (mode === 'pollution') {
      const categoryLabel = t(
        pollutionCategory === 'air'
          ? 'pollutionAir'
          : pollutionCategory === 'noise'
            ? 'pollutionNoise'
            : pollutionCategory === 'land'
              ? 'pollutionLand'
              : 'pollutionSea',
      )

      reportLines.push(
        '',
        `Pollution category: ${categoryLabel}`,
        `Assessment status: ${pollution?.status ?? 'NOT RUN'}`,
      )

      if (!pollution) {
        reportLines.push(
          'No pollution analysis has been run for this location.',
          'Insufficient data does not mean the area is pollution-free.',
        )
      } else {
        reportLines.push(
          `Provider: ${pollution.provider}`,
          `Model: ${pollution.model ?? 'Not provided'}`,
          `Observation time: ${pollution.observation_time ?? 'Not provided'}`,
          `Retrieved at: ${pollution.retrieved_at}`,
          `Approximate model resolution: ${pollution.approximate_resolution_km === null ? 'Not provided' : `${pollution.approximate_resolution_km} km`}`,
          `Analysis coordinates: ${pollution.analysis_area.latitude}, ${pollution.analysis_area.longitude}`,
          '',
          'Methodology:',
          pollution.methodology,
          '',
          'Measurements:',
        )

        if (pollution.metrics.length === 0) {
          reportLines.push(
            'No validated measurements are available for this category.',
          )
        } else {
          reportLines.push(
            ...pollution.metrics.map(metric =>
              `${metric.label}: ${metric.value} ${metric.unit}`,
            ),
          )
        }

        reportLines.push('', 'Provider AQI values:')

        if (pollution.provider_aqi.length === 0) {
          reportLines.push('No provider AQI values supplied.')
        } else {
          reportLines.push(
            ...pollution.provider_aqi.map(aqi =>
              `${aqi.type}: ${aqi.value}`,
            ),
            'US AQI and European AQI use different scales and should not be directly compared.',
          )
        }

        if (pollution.status === 'unavailable') {
          reportLines.push(
            '',
            'DATA UNAVAILABLE: Suitable validated pollution data is not currently available for this category.',
            'Unavailable data must not be interpreted as evidence that the area is pollution-free.',
          )
        }

        reportLines.push('', 'Limitations:')

        if (pollution.limitations.length === 0) {
          reportLines.push('No additional limitations supplied.')
        } else {
          reportLines.push(
            ...pollution.limitations.map(item => `- ${item}`),
          )
        }

        reportLines.push('', 'Recommendations:')

        if (pollution.recommendations.length === 0) {
          reportLines.push('No recommendations supplied.')
        } else {
          reportLines.push(
            ...pollution.recommendations.map(item => `- ${item}`),
          )
        }
      }
    } else if (mode === 'weather' && weather) {
      reportLines.push(
        `${t('weatherPrimaryRisk')}: ${t(weatherHazardTranslationKeys[weather.primary_risk.hazard] ?? 'weatherPrimaryRisk')} — ${t(weatherRiskTranslationKeys[weather.primary_risk.risk_level])}`,
        `${t('weatherFacilities')}: ${weather.facility_count}`,
        `${t('weatherExposedFacilities')}: ${weather.exposed_facility_count}`,
        `${t('weatherPopulationInArea')}: ${weather.population.total_population !== null ? weather.population.total_population.toLocaleString(language) : t('weatherPopulationUnavailable')}`,
        `${t('weatherPopulationDisclaimer', { year: weather.population.data_year ?? '—' })}`,
        `${weather.population.data_source ?? t('weatherPopulationUnavailable')}`,
        `${t('weatherVulnerableGroups')}: ${weather.exposed_groups.map(group => t(vulnerableGroupTranslationKeys[group])).join(', ') || t('weatherActionNoGroups')}`,
        `${t('weatherActionTitle')}:`,
        ...weather.recommendations.map(recommendation =>
          t(weatherRecommendationTranslationKeys[recommendation.code], {
            ...(recommendation.precipitation_probability_percent === undefined
              ? {}
              : { chance: recommendation.precipitation_probability_percent }),
            ...(recommendation.facility_count === undefined
              ? {}
              : { count: recommendation.facility_count }),
          }),
        ),
        ...weather.limitations.map((limitation, index) =>
          t(weatherLimitationTranslationKeys[index] ?? 'weatherLimitationArea'),
        ),
        `${t('weatherSources')}: ${weather.data_sources.join(', ')}`,
      )
      if (weather.facilities.length) {
        reportLines.push('', `${t('weatherFacilities')}:`)
        reportLines.push(...weather.facilities.map(facility =>
          `${facility.name} · ${facility.type} · ${t(weatherRiskTranslationKeys[facility.risk_level])} · ${facility.distance_km.toFixed(1)} km · ${facility.latitude.toFixed(5)}, ${facility.longitude.toFixed(5)}`,
        ))
      }
    } else if (mode === 'flood') {
      reportLines.push(
        '',
        `${t('reportResults')}: ${sites.length}`,
        `${t('floodAssessmentStatus')}: ${t('floodNotAssessedShort')}`,
        t('floodNotAssessed'),
        t('floodOsmLimitation'),
      )
      reportLines.push(...sites.map(site =>
        `${site.name} · ${site.type} · ${t('mappedAsset')} · ${site.distance.toFixed(1)} km · ${site.lat.toFixed(5)}, ${site.lng.toFixed(5)}`,
      ))
    } else {
      reportLines.push('', `${t('reportResults')}: ${sites.length}`)
      reportLines.push(...sites.map(site =>
        `${site.name} · ${site.type} · ${t(riskLabelKeys[site.risk!])} · ${site.distance.toFixed(1)} km · ${site.lat.toFixed(5)}, ${site.lng.toFixed(5)}`,
      ))
    }
    const csvBlob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' })
    try {
      setReportError('')
      if (format === 'json') {
        saveBlob(new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }), `${fileName}.json`)
      } else if (format === 'csv') {
        saveBlob(csvBlob, `${fileName}.csv`)
      } else if (format === 'txt') {
        saveBlob(new Blob([reportLines.join('\n')], { type: 'text/plain;charset=utf-8' }), `${fileName}.txt`)
      } else {
        const [fontResponse, { jsPDF }] = await Promise.all([
          fetch(dejavuSansUrl),
          import('jspdf'),
        ])
        if (!fontResponse.ok) throw new Error('Unicode font could not be loaded.')
        const fontBytes = new Uint8Array(await fontResponse.arrayBuffer())
        let fontBinary = ''
        for (let offset = 0; offset < fontBytes.length; offset += 0x8000) {
          fontBinary += String.fromCharCode(...fontBytes.subarray(offset, offset + 0x8000))
        }
        const pdf = new jsPDF()
        pdf.addFileToVFS('GeoMindSans.ttf', btoa(fontBinary))
        pdf.addFont('GeoMindSans.ttf', 'GeoMindSans', 'normal')
        pdf.setFont('GeoMindSans')
        let y = 18
        for (const [index, line] of reportLines.entries()) {
          const wrapped = pdf.splitTextToSize(line, 180) as string[]
          const lineHeight = index === 0 ? 8 : 6
          if (y + wrapped.length * lineHeight > 280) {
            pdf.addPage()
            y = 18
          }
          if (index === 0) pdf.setFontSize(16)
          else pdf.setFontSize(10)
          pdf.text(wrapped, 15, y)
          y += wrapped.length * lineHeight + (index === 0 ? 4 : 1)
        }
        pdf.save(`${fileName}.pdf`)
      }
    } catch (caught) {
      setReportError(`${t('reportDownloadError')}${caught instanceof Error ? ` (${caught.message})` : ''}`)
    }
  }

  const changeMode = (next: Mode) => {
    if (next === mode) return
    setMode(next)
    if (next === 'flood' || next === 'healthcare') setChecked(defaults[next])
    setSites([])
    setSelected(undefined)
    setError('')
    setActivePanel(null)
    setWeather(undefined)
    weatherRequestId.current += 1
    setWeatherLoading(false)
    setPollution(undefined)
    setPollutionError('')
    pollutionRequestId.current += 1
    setPollutionLoading(false)
  }

  const analyze = async (
    requestedMode: Mode = mode,
    requestedTargets: TargetKey[] = activeTargets,
    requestedState: string = state,
    requestedRadius: number = radius,
    requestedCoordinates?: [number, number],
  ): Promise<{ sites: FloodSite[]; source: 'OSM' | 'sample' }> => {
    setError('')
    if (!requestedTargets.length) {
      setError(t('selectTargetError'))
      return { sites: [], source: 'OSM' }
    }
    const analysisCenter = requestedCoordinates ??
      (requestedState === state ? selectedCoordinates : states[requestedState] ?? states.Abuja)
    const cacheKey = `geomind:${requestedMode}:${analysisCenter[0].toFixed(4)}:${analysisCenter[1].toFixed(4)}:${requestedRadius}:${requestedTargets.join(',')}`
    const cached = sessionStorage.getItem(cacheKey)
    if (cached) {
      const saved = JSON.parse(cached) as { at: number; sites: FloodSite[] }
      if (Date.now() - saved.at < 300000) {
        setSites(saved.sites)
        return {
          sites: saved.sites,
          source: saved.sites.some(site => site.source !== 'OSM') ? 'sample' : 'OSM',
        }
      }
    }
    setLoading(true)
    try {
      const selectors = [...new Set(
        requestedTargets.flatMap(key =>
          tags[key].map(rule =>
            rule.map(([tag, value]) => `[${tag}="${value}"]`).join(''),
          ),
        ),
      )]
      const clauses = selectors
        .map(
          filters =>
            `nwr(around:${Math.round(requestedRadius * 1000)},${analysisCenter[0]},${analysisCenter[1]})${filters};`,
        )
        .join('')
    const query = `[out:json][timeout:25];(${clauses});out center tags;`
    const data = await apiFetch<{ elements: OSMElement[] }>('/osm/overpass', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
        signal: AbortSignal.timeout(80_000),
      })
      const result = dedupe(data.elements).map(element => makeSite(element, analysisCenter, requestedTargets, requestedMode))
      sessionStorage.setItem(cacheKey, JSON.stringify({ at: Date.now(), sites: result }))
      setSites(result)
      return { sites: result, source: 'OSM' }
    } catch (caught) {
      const fallback = createFallback(analysisCenter, requestedTargets, requestedMode, language)
      setSites(fallback)
      setError(
        `${caught instanceof Error ? caught.message : t('liveOsmUnavailable')} ${t('liveDataFallback')}`,
      )
      return { sites: fallback, source: 'sample' }
    } finally {
      setLoading(false)
    }
  }

  const runRequestedAnalysis = async (
    modes: AnalysisMode[],
    requestedPlace?: string,
    requestedRadius?: number,
    requestedCategory?: PollutionCategory,
    requestedModules?: AdditionalAnalysisModules,
  ): Promise<GeoMindContext> => {
    const requestedState =
      requestedPlace && Object.prototype.hasOwnProperty.call(states, requestedPlace) ? requestedPlace : state
    const requestedCoordinates = requestedState !== state ? states[requestedState] : selectedCoordinates
    const requestedLocation = requestedState !== state
      ? requestedState
      : customMapLocation
        ? locationName || t('selectLocation')
        : requestedState
    let weatherAnalysis: WeatherAnalysis | undefined
    let pollutionAnalysis: PollutionAnalysis | undefined
    let selectedPollutionCategory: PollutionCategory | undefined
    let mapFeatures: FloodSite[] = []
    let mapDataSource: 'OSM' | 'sample' = 'OSM'
    let mapResults: Partial<Record<'flood' | 'healthcare', { sites: FloodSite[]; source: 'OSM' | 'sample' }>> = {}
    const weatherTargets: TargetKey[] = activeTargets.length
      ? [...activeTargets]
      : ['hospital', 'health', 'school', 'market']
    if (requestedState !== state) {
      setState(requestedState)
      setSelectedCoordinates(requestedCoordinates)
      setCustomMapLocation(false)
      setLocationName('')
    }
    if (requestedRadius !== undefined) setRadius(requestedRadius)
    for (const requestedMode of modes) {
      if (requestedMode === 'pollution') {
        const category = requestedCategory ?? pollutionCategory
        setMode('pollution')
        setPollutionCategory(category)
        setSites([])
        setSelected(undefined)
        setActivePanel('pollution')
        pollutionAnalysis = await runPollutionAnalysis(requestedCoordinates, category)
        selectedPollutionCategory = category
        continue
      }
      if (requestedMode === 'weather') {
        setMode('weather')
        setActivePanel('weather')
        weatherAnalysis = await runWeatherAnalysis(
          requestedCoordinates,
          requestedRadius ?? radius,
          weatherTargets,
        )
        continue
      }
      const nextMode: Mode = requestedMode
      const nextTargets = (Object.keys(defaults[nextMode]) as TargetKey[]).filter(key => defaults[nextMode][key])
      setMode(nextMode)
      setChecked(defaults[nextMode])
      setSelected(undefined)
      setActivePanel(nextMode)
      const result = await analyze(nextMode, nextTargets, requestedState, requestedRadius ?? radius, requestedCoordinates)
      mapResults[nextMode] = result
      mapFeatures = [...mapFeatures, ...result.sites]
      if (result.source === 'sample') mapDataSource = 'sample'
    }
    // Farm questions need current weather context even when the user
    // did not explicitly request the Weather analysis mode.
    if (requestedModules?.agriculture && !modes.includes('weather')) {
      weatherAnalysis = await runWeatherAnalysis(
        requestedCoordinates,
        requestedRadius ?? radius,
        weatherTargets,
      )
    }

    // Build a transparent evidence record from the modules that ran.
    const unifiedModules: Record<string, ModuleEvidence> = {}

    if (modes.includes('flood')) {
      const floodResult = mapResults.flood
      const floodIsSample = floodResult?.source === 'sample'
      unifiedModules.flood = {
        status: !floodResult ? 'unavailable' : floodIsSample ? 'demo' : 'available',
        evidence_type: !floodResult ? 'unavailable' : floodIsSample ? 'sample' : 'contextual',
        provider: floodIsSample ? 'GeoMindAI sample data' : 'OpenStreetMap',
        retrieved_at: new Date().toISOString(),
        spatial_scope: `${requestedRadius ?? radius} km screening radius`,
        summary:
          `Found ${floodResult?.sites.length ?? 0} contextual map feature(s) in the flood screening query. ` +
          'These features do not establish flood extent, flood probability or flood hazard.',
        findings: (floodResult?.sites ?? []).slice(0, 20).map(site =>
          `${site.name} (${site.type})`,
        ),
        limitations: [
          'OpenStreetMap features are contextual assets, not a flood hazard layer.',
          'No validated flood extent, depth, probability or historical flood dataset was assessed.',
          'A lack of mapped features does not mean an area is safe from flooding.',
          ...(!floodResult
            ? ['The flood screening query did not return a result.']
            : floodIsSample
              ? ['Sample fallback data was used; these are not verified local facilities.']
              : []),
        ],
      }
    }

    if (modes.includes('healthcare')) {
      const healthcareResult = mapResults.healthcare
      const healthcareIsSample = healthcareResult?.source === 'sample'
      unifiedModules.healthcare = {
        status: !healthcareResult ? 'unavailable' : healthcareIsSample ? 'demo' : 'available',
        evidence_type: !healthcareResult ? 'unavailable' : healthcareIsSample ? 'sample' : 'contextual',
        provider: healthcareIsSample ? 'GeoMindAI sample data' : 'OpenStreetMap',
        retrieved_at: new Date().toISOString(),
        spatial_scope: `${requestedRadius ?? radius} km screening radius`,
        summary:
          `Found ${healthcareResult?.sites.length ?? 0} contextual healthcare map feature(s). ` +
          'Mapped facilities do not establish operational status, capacity or clinical service availability.',
        findings: (healthcareResult?.sites ?? []).slice(0, 20).map(site =>
          `${site.name} (${site.type})`,
        ),
        limitations: [
          'OpenStreetMap coverage may be incomplete or outdated.',
          'Facility presence does not confirm operational status, staffing, beds or emergency capability.',
          'This is not a validated healthcare accessibility or travel-time assessment.',
          ...(!healthcareResult
            ? ['The healthcare facility query did not return a result.']
            : healthcareIsSample
              ? ['Sample fallback data was used; these are not verified local facilities.']
              : []),
        ],
      }
    }

    if (modes.includes('weather')) {
      unifiedModules.weather = weatherAnalysis
        ? {
            status: weatherAnalysis.facility_data_status === 'unavailable' ? 'partial' : 'available',
            evidence_type: 'modelled',
            provider: weatherAnalysis.data_sources.join(', '),
            retrieved_at: weatherAnalysis.retrieved_at,
            spatial_scope: `${weatherAnalysis.analysis_area.radius_km} km screening radius`,
            summary:
              `Weather forecast screening is available. Primary risk: ${weatherAnalysis.primary_risk.hazard} ` +
              `(${weatherAnalysis.primary_risk.risk_level}). ` +
              `Current temperature: ${weatherAnalysis.weather.current.temperature_c}°C. ` +
              `Modelled population in the selected ${weatherAnalysis.analysis_area.radius_km} km area: ${
                weatherAnalysis.population.total_population !== null
                  ? weatherAnalysis.population.total_population.toLocaleString()
                  : 'unavailable'
              }. This is not a confirmed weather-exposed population. ` +
              (weatherAnalysis.facility_data_status === 'available'
                ? `Mapped facilities returned: ${weatherAnalysis.facility_count}; facilities with elevated screening scores: ${weatherAnalysis.exposed_facility_count}.`
                : 'OpenStreetMap facility retrieval failed; facility screening could not be assessed.'),
            findings: [
              `Primary risk basis: ${weatherAnalysis.primary_risk.basis}`,
              ...(weatherAnalysis.facility_data_status === 'available'
                ? [
                    `Mapped facilities returned: ${weatherAnalysis.facility_count}`,
                    `Facilities with elevated screening scores: ${weatherAnalysis.exposed_facility_count}`,
                  ]
                : ['Facility lookup unavailable; facility counts and exposure estimates are not reported.']),
              `Weather screening confidence: ${weatherAnalysis.confidence}`,
            ],
            limitations: [
              ...weatherAnalysis.limitations,
              'Weather forecasts are not flood hazard maps.',
              'Estimated exposed people are model-based estimates, not verified population counts.',
            ],
            confidence: weatherAnalysis.confidence,
          }
        : {
            status: 'unavailable',
            evidence_type: 'unavailable',
            summary: 'Weather analysis did not return usable evidence.',
            findings: [],
            limitations: ['The weather provider or analysis did not return a result.'],
          }
    }

    if (modes.includes('pollution')) {
      unifiedModules.pollution = pollutionAnalysis
        ? {
            status: pollutionAnalysis.status === 'available' ? 'available' : 'unavailable',
            evidence_type: pollutionAnalysis.status === 'available' ? 'modelled' : 'unavailable',
            provider: pollutionAnalysis.provider,
            model: pollutionAnalysis.model ?? undefined,
            retrieved_at: pollutionAnalysis.retrieved_at,
            spatial_scope: pollutionAnalysis.approximate_resolution_km
              ? `Approximately ${pollutionAnalysis.approximate_resolution_km} km model resolution`
              : 'Selected analysis coordinates',
            summary: pollutionAnalysis.methodology,
            findings: pollutionAnalysis.metrics.map(metric =>
              `${metric.label}: ${metric.value} ${metric.unit}`,
            ),
            limitations: pollutionAnalysis.limitations,
          }
        : {
            status: 'unavailable',
            evidence_type: 'unavailable',
            summary: 'Pollution analysis did not return usable evidence.',
            findings: [],
            limitations: ['The selected pollution analysis did not return a result.'],
          }
    }

    if (requestedModules?.agriculture) {
      const marketSites = mapFeatures.filter(site =>
        site.type.toLowerCase().includes('market'),
      )

      unifiedModules.agriculture = weatherAnalysis
        ? {
            status: 'partial',
            evidence_type: 'contextual',
            provider: [
              ...weatherAnalysis.data_sources,
              ...(marketSites.length ? ['OpenStreetMap'] : []),
            ].join(', '),
            retrieved_at: weatherAnalysis.retrieved_at,
            spatial_scope: `${requestedRadius ?? radius} km selected-area screening`,
            summary:
              `Farm planning context is based on retrieved weather information. ` +
              `Primary weather risk: ${weatherAnalysis.primary_risk.hazard} ` +
              `(${weatherAnalysis.primary_risk.risk_level}). ` +
              `Mapped market features available in this analysis context: ${marketSites.length}.`,
            findings: [
              `Weather risk basis: ${weatherAnalysis.primary_risk.basis}.`,
              `Current temperature: ${weatherAnalysis.weather.current.temperature_c}°C.`,
              `Current precipitation: ${weatherAnalysis.weather.current.precipitation_mm} mm.`,
              `Mapped OSM market features available in this analysis context: ${marketSites.length}.`,
              'Mapped markets are geographic records, not confirmed produce buyers.',
            ],
            limitations: [
              'No field-specific soil sampling or soil-quality measurement was performed.',
              'Soil pH and nutrient levels are unavailable.',
              'Crop suitability and planting calendars have not been validated for the selected field.',
              'No yield forecast or crop disease diagnosis was performed.',
              'No live crop prices, buyer demand or confirmed market connections were retrieved.',
              'Weather screening is contextual guidance, not a farm-specific agronomic prescription.',
            ],
            confidence: weatherAnalysis.confidence,
          }
        : {
            status: 'unavailable',
            evidence_type: 'unavailable',
            summary: 'Farm intelligence could not retrieve usable weather evidence.',
            findings: [],
            limitations: [
              'No usable weather analysis was returned.',
              'Soil, crop suitability, yield and market-demand information were not assessed.',
            ],
          }
    }

    if (requestedModules?.communityPreparedness) {
      // Only self-reported checklist completion counts are shared with the
      // assessment. No document contents or personal details are transmitted.
      const communitySnapshot = readCommunityChecklistSnapshot(
        requestedLocation,
        requestedCoordinates[0],
        requestedCoordinates[1],
      )

      unifiedModules.community = communitySnapshot.hasRecord
        ? {
            status: 'partial',
            evidence_type: 'self_reported',
            provider: 'GeoMindAI local preparedness checklist',
            retrieved_at: new Date().toISOString(),
            spatial_scope: `${requestedRadius ?? radius} km selected-area checklist`,
            summary:
              `The user marked ${communitySnapshot.completedCount} of ` +
              `${communitySnapshot.totalCount} preparedness and document-protection ` +
              'checklist items as complete for this selected area.',
            findings: [
              `Self-reported checklist completion: ${communitySnapshot.completedCount}/${communitySnapshot.totalCount}.`,
            ],
            limitations: [
              'Checklist completion is self-reported and has not been independently verified.',
              'Checklist progress is stored locally in this browser for this selected area.',
              'No document contents, identity details or uploaded files are included.',
              'No verified local emergency contacts, evacuation routes or live alerts were retrieved.',
              'This checklist is not a measured community resilience score.',
            ],
          }
        : {
            status: 'unavailable',
            evidence_type: 'unavailable',
            summary: 'No preparedness checklist progress has been recorded for this selected area in this browser.',
            findings: [],
            limitations: [
              'No checklist response has been recorded; this does not mean the community is unprepared.',
              'No document contents, identity details or uploaded files are included.',
              'No verified local emergency contacts, evacuation routes or live alerts were retrieved.',
            ],
          }
    }

    if (requestedModules?.communityReports) {
      try {
        const response = await fetchVerifiedCommunityReports(
          requestedCoordinates[0],
          requestedCoordinates[1],
          requestedRadius ?? radius,
        )

        const categoryCounts = response.reports.reduce<Record<string, number>>(
          (counts, report) => {
            counts[report.category] = (counts[report.category] ?? 0) + 1
            return counts
          },
          {},
        )

        const categoryFindings = Object.entries(categoryCounts).map(
          ([category, count]) => `${category.replace(/_/g, ' ')}: ${count}`,
        )

        const distanceFindings = response.reports
          .filter(report => typeof report.distance_km === 'number')
          .slice(0, 8)
          .map(report => `A moderator-reviewed ${report.category.replace(/_/g, ' ')} report is approximately ${report.distance_km} km from the selected point.`)

        unifiedModules.community_reports = {
          status: 'partial',
          evidence_type: 'self_reported',
          provider: 'GeoMindAI Community Reports',
          retrieved_at: new Date().toISOString(),
          spatial_scope: `${requestedRadius ?? radius} km radius`,
          summary:
            `${response.count} moderator-reviewed community-submitted report(s) ` +
            `were returned within the selected radius. ` +
            'Moderator review does not independently establish ground truth.',
          findings: [
            `Reports returned by the radius-filtered API: ${response.count}.`,
            ...categoryFindings,
            ...distanceFindings,
          ].slice(0, 20),
          limitations: [
            'Reports are community-submitted and self-reported.',
            'Moderator review is not independent field verification.',
            'Reports without coordinates cannot be assigned a distance and are excluded from radius-based results.',
            'The reports are not official emergency alerts or guaranteed ground truth.',
            'Descriptions, reporter identities, report IDs, exact coordinates and media attachments are excluded from AI evidence.',
            response.notice,
          ],
        }
      } catch (error) {
        unifiedModules.community_reports = {
          status: 'error',
          evidence_type: 'unavailable',
          provider: 'GeoMindAI Community Reports',
          summary: 'Community reports could not be retrieved for this selected area.',
          findings: [],
          limitations: [
            error instanceof Error
              ? `Report service error: ${error.message}`
              : 'The report service did not return a usable response.',
            'Unavailable reports must not be interpreted as zero incidents.',
          ],
        }
      }
    }

    let unifiedAssessment
    let unifiedAssessmentError: string | undefined

    try {
      unifiedAssessment = await createUnifiedAssessment(
        {
          location: requestedLocation,
          latitude: requestedCoordinates[0],
          longitude: requestedCoordinates[1],
          radius_km: requestedRadius ?? radius,
        },
        unifiedModules,
      )
    } catch (caught) {
      unifiedAssessmentError =
        caught instanceof Error ? caught.message : 'Unified assessment service unavailable.'
      console.warn('Unified assessment could not be created:', unifiedAssessmentError)
    }

    return {
      location: requestedLocation,
      latitude: requestedCoordinates[0],
      longitude: requestedCoordinates[1],
      radiusKm: requestedRadius ?? radius,
      weatherAnalysis,
      pollutionAnalysis,
      pollutionCategory: selectedPollutionCategory,
      mapFeatures,
      mapDataSource,
      assessmentModules: Object.keys(unifiedModules),
      unifiedAssessment,
      unifiedAssessmentError,
    }
  }

  const runWeatherAnalysis = async (
    coordinates: [number, number] = selectedCoordinates,
    radiusKm = radius,
    targets: TargetKey[] = activeTargets,
  ): Promise<WeatherAnalysis | undefined> => {
    const requestId = ++weatherRequestId.current
    setActivePanel('weather')
    setWeather(undefined)
    setWeatherError('')
    setWeatherLoading(true)
    try {
      const result = await analyzeWeatherVulnerability(
        coordinates[0],
        coordinates[1],
        radiusKm,
        targets.length ? targets : ['hospital', 'health', 'school', 'market'],
      )
      if (requestId === weatherRequestId.current) {
        setWeather(result)
      }
      return result
    } catch (caught) {
      if (requestId === weatherRequestId.current) {
        const detail = caught instanceof Error ? caught.message : ''
        setWeatherError(`${t('weatherProviderError')}${detail ? ` (${detail})` : ''}`)
      }
    } finally {
      if (requestId === weatherRequestId.current) setWeatherLoading(false)
    }
  }

  const runPollutionAnalysis = async (
    coordinates: [number, number] = selectedCoordinates,
    category: PollutionCategory = pollutionCategory,
  ): Promise<PollutionAnalysis | undefined> => {
    const requestId = ++pollutionRequestId.current
    setActivePanel('pollution')
    setPollution(undefined)
    setPollutionError('')
    setPollutionLoading(true)

    try {
      const result = await analyzePollution(category, coordinates[0], coordinates[1])
      if (requestId === pollutionRequestId.current) {
        setPollution(result)
      }
      return result
    } catch (caught) {
      if (requestId === pollutionRequestId.current) {
        const detail = caught instanceof Error ? caught.message : ''
        setPollutionError(
          `${t('pollutionProviderError')}${detail ? ` (${detail})` : ''}`,
        )
      }
    } finally {
      if (requestId === pollutionRequestId.current) {
        setPollutionLoading(false)
      }
    }
  }

  const runSelectedAnalysis = () => {
    setActivePanel(mode)
    if (mode === 'pollution') {
      void runPollutionAnalysis()
      return
    }
    if (mode === 'weather') {
      void runWeatherAnalysis()
      return
    }
    void analyze(mode, activeTargets)
  }

  const selectSite = useCallback(
    (site: FloodSite) => {
      setSelected(site)
      setLocationMessage(
        mode === 'flood'
          ? `Describe the mapped community asset ${site.name}. Explain that its flood risk has not been assessed.`
          : mode === 'healthcare'
            ? `Explain healthcare accessibility to ${site.name}.`
            : mode === 'pollution'
              ? 'Explain the pollution screening evidence for the selected location.'
              : `Explain the weather vulnerability screening for ${site.name}.`,
      )
      setShowChat(true)
    },
    [mode],
  )

  const selectMapLocation = useCallback((coordinates: [number, number]) => {
    setSelectedCoordinates(coordinates)
    setCustomMapLocation(true)
    setLocationName('')
    setActivePanel(null)
    setWeather(undefined)
    weatherRequestId.current += 1
    setWeatherLoading(false)
    setWeatherError('')
    setPollution(undefined)
    setPollutionError('')
    pollutionRequestId.current += 1
    setPollutionLoading(false)
    setSites([])
    setSelected(undefined)
  }, [])

  const locateCurrentIp = async () => {
    setLocationError('')
    setLocationLoading(true)
    try {
      const location = ipLocation ?? await locateByIp()
      setIpLocation(location)
      try {
        localStorage.setItem(IP_LOCATION_STORAGE_KEY, JSON.stringify(location))
      } catch {
        setLocationError(t('ipLocationSaveError'))
      }
      setSelectedCoordinates([location.latitude, location.longitude])
      setCustomMapLocation(true)
      setLocationName(location.label)
      setActivePanel(null)
      setWeather(undefined)
      weatherRequestId.current += 1
      setWeatherLoading(false)
      setWeatherError('')
          setPollution(undefined)
          setPollutionError('')
          pollutionRequestId.current += 1
          setPollutionLoading(false)
      setSites([])
      setSelected(undefined)
    } catch (caught) {
      setLocationError(
        `${t('ipLocationError')}${caught instanceof Error ? ` (${caught.message})` : ''}`,
      )
    } finally {
      setLocationLoading(false)
    }
  }

  useEffect(() => {
    if (!ipLocation && !ipLookupStarted.current) {
      ipLookupStarted.current = true
      void locateCurrentIp()
    }
  }, [])

  const renderTarget = (key: TargetKey) => (
    <label className={`target ${!checked[key] ? 'muted-target' : ''}`} key={key}>
      <input
        type="checkbox"
        checked={checked[key]}
        onChange={() => {
          setChecked(value => ({ ...value, [key]: !value[key] }))
          setActivePanel(null)
        }}
      />
      <span className="checkmark">
        <Check className="h-2.5 w-2.5" strokeWidth={3} />
      </span>
      {t(targetLabelKeys[key])}
    </label>
  )

  return (
    <>
    <main
      className={`flood-app ${sidebarExpanded ? 'sidebar-expanded' : 'sidebar-collapsed'}`}
      data-experience={experience}
    >
      <aside className="flood-sidebar">
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <Brand compact onClick={onHome} ariaLabel={t('home')} />
          </div>
          <button
            type="button"
            className="sidebar-toggle"
            aria-expanded={sidebarExpanded}
            aria-controls="assessment-controls"
            aria-label={t(sidebarExpanded ? 'collapseAssessment' : 'expandAssessment')}
            title={t(sidebarExpanded ? 'collapseAssessment' : 'expandAssessment')}
            onClick={() => setSidebarExpanded(value => !value)}
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div
          className="sidebar-content"
          id="assessment-controls"
          hidden={!sidebarExpanded}
        >
        <div className="assessment-title">
          <span className="eyebrow">{t('nigeriaGeoIntelligence')}</span>
          <h1>
            {mode === 'flood'
              ? t('floodRisk')
              : mode === 'healthcare'
                ? t('healthcareAccess')
                : mode === 'pollution'
                  ? t('pollutionIntelligence')
                  : t('weatherVulnerability')}
          </h1>
          <p>
            {mode === 'flood'
              ? t('floodDescription')
              : mode === 'healthcare'
                ? t('healthcareDescription')
                : mode === 'pollution'
                  ? t('pollutionCoordinateNote')
                  : t('weatherDescription')}{' '}
            {t('liveAnalysisDescription')}
          </p>
          <p className="experience-context">
            {experienceGuidance[language][experience]}
          </p>
        </div>

        <div className="control-group">
          <label htmlFor="state">{t('assessmentArea')}</label>
          <select
            id="state"
            value={state}
            onChange={event => {
              const nextState = event.target.value
              setState(nextState)
              setSelectedCoordinates(states[nextState])
              setCustomMapLocation(false)
              setLocationName('')
              setSites([])
              setWeather(undefined)
              setPollution(undefined)
              setPollutionError('')
              setPollutionLoading(false)
              pollutionRequestId.current += 1
              setSelected(undefined)
              setActivePanel(null)
              setWeatherError('')
              setWeatherLoading(false)
              weatherRequestId.current += 1
            }}
          >
            {Object.keys(states)
              .sort()
              .map(name => (
                <option key={name} value={name}>
                  {name}
                  {name === 'Abuja' ? ' (FCT)' : ''}
                </option>
              ))}
          </select>
        </div>

        {stateHistory[state] && (
          <section className="state-fact-card" aria-live="polite">
            <span className="state-fact-card__eyebrow">
              {t('stateDidYouKnow')}
            </span>
            <h3>{state}</h3>
            <p className="state-fact-card__fact">
              {stateHistory[state].fact}
            </p>
            <p className="state-fact-card__overview">
              {stateHistory[state].overview}
            </p>
            {stateGeography[state] && (
              <div className="state-geography">
                <h4>State Discovery</h4>

                <div className="state-geography__gallery">
                  {stateGeography[state].images.map(image => (
                    <figure key={image.src}>
                      <img
                        src={image.src}
                        alt={image.alt}
                        loading="lazy"
                      />
                      <figcaption>{image.caption}</figcaption>
                      <small>
                        {t('statePhotoCredit')}:{' '}
                        <a
                          href={image.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {image.credit}
                        </a>
                        {' · '}{image.license}
                      </small>
                    </figure>
                  ))}
                </div>

                <div className="state-geography__details">
                  <div>
                    <strong>{t('stateElevation')}</strong>
                    <p>{stateGeography[state].elevation}</p>
                  </div>
                  <div>
                    <strong>{t('stateTerrain')}</strong>
                    <p>{stateGeography[state].terrain}</p>
                  </div>
                  <div>
                    <strong>{t('stateClimate')}</strong>
                    <p>{stateGeography[state].climate}</p>
                  </div>
                  <div>
                    <strong>{t('stateVegetation')}</strong>
                    <p>{stateGeography[state].vegetation}</p>
                  </div>
                </div>

                <div className="state-geography__tourism">
                  <strong>{t('stateTourism')}</strong>
                  <ul>
                    {stateGeography[state].tourism.map(place => (
                      <li key={place}>{place}</li>
                    ))}
                  </ul>
                </div>

                <div className="state-geography__sources">
                  <strong>{t('stateGeographySources')}</strong>
                  {stateGeography[state].sources.map(source => (
                    <a
                      key={source.url}
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {source.name}
                    </a>
                  ))}
                </div>
              </div>
            )}

            <a
              className="state-fact-card__source"
              href={stateHistory[state].sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {t('stateHistorySource')}: {stateHistory[state].sourceName}
            </a>
          </section>
        )}

        <div className="control-group">
          <label htmlFor="analysis-mode">{t('analysisMode')}</label>
          <select
            id="analysis-mode"
            value={mode}
            onChange={event => {
              const nextMode = event.target.value
              if (
                nextMode === 'flood' ||
                nextMode === 'healthcare' ||
                nextMode === 'weather' ||
                nextMode === 'pollution'
              ) {
                changeMode(nextMode)
              }
            }}
          >
            <option value="flood">{t('floodRisk')}</option>
            <option value="healthcare">{t('healthcareDistance')}</option>
            <option value="weather">{t('weatherVulnerability')}</option>
            <option value="pollution">{t('pollutionIntelligence')}</option>
          </select>
        </div>

        <div className="control-group">
          <div className="control-heading">
            <label htmlFor="radius">{t('analysisRadius')}</label>
            <strong>{radius} km</strong>
          </div>
          <input
            id="radius"
            type="range"
            min="1"
            max="30"
            value={radius}
            onChange={event => {
              setRadius(Number(event.target.value))
              setActivePanel(null)
            }}
          />
        </div>

        {mode === 'pollution' ? (
          <div className="control-group">
            <label htmlFor="pollution-category">
              {t('pollutionIntelligence')}
            </label>
            <select
              id="pollution-category"
              value={pollutionCategory}
              onChange={event => {
                const nextCategory = event.target.value
                if (
                  nextCategory === 'air' ||
                  nextCategory === 'noise' ||
                  nextCategory === 'land' ||
                  nextCategory === 'sea'
                ) {
                  setPollutionCategory(nextCategory)
                  setPollution(undefined)
                  setPollutionError('')
                  setActivePanel(null)
                  pollutionRequestId.current += 1
                  setPollutionLoading(false)
                }
              }}
            >
              <option value="air">{t('pollutionAir')}</option>
              <option value="noise">{t('pollutionNoise')}</option>
              <option value="land">{t('pollutionLand')}</option>
              <option value="sea">{t('pollutionSea')}</option>
            </select>
          </div>
        ) : (
          <div className="control-group">
            <details className="target-dropdown">
              <summary>{mode === 'healthcare' ? t('healthcareLayers') : t('vulnerabilityTargets')}</summary>
              <div className="target-list">
                {(['worship', 'mosque', 'hospital', 'health', 'public', 'community', 'outdoor'] as TargetKey[]).map(renderTarget)}
                <details className="target-category">
                  <summary>{t('educationCategory')}</summary>
                  {renderTarget('school')}
                </details>
                <details className="target-category">
                  <summary>{t('commercialCategory')}</summary>
                  {renderTarget('market')}
                </details>
              </div>
            </details>
          </div>
        )}

        <button
          type="button"
          className="analyze-button"
          onClick={runSelectedAnalysis}
          disabled={loading || weatherLoading || pollutionLoading}
        >
          {loading || weatherLoading || pollutionLoading ? <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} /> : <Sparkles className="h-4 w-4" strokeWidth={2} />}
          {loading || weatherLoading || pollutionLoading ? t('discoveringLiveData') : t('analyzeRisk')}
        </button>

        <div className="sidebar-footer">
          <span className="live-dot" /> {t('liveOsmConnection')} <span>{t('agentMvp')}</span>
        </div>
        </div>
      </aside>

      <section className="flood-workspace relative">
        <header className="flood-topbar">
          <div>
            <span className="breadcrumb">
              {(mode === 'flood' ? t('floodRisk') : mode === 'healthcare' ? t('healthcare') : t('weatherVulnerability')).toUpperCase()} /{' '}
            </span>
            <strong>
              {customMapLocation ? locationName || t('selectLocation') : state}
              {!customMapLocation && state === 'Abuja' ? ' · FCT' : ''}
            </strong>
            {customMapLocation && (
              <small className="coordinate-label">
                {center[0].toFixed(4)}, {center[1].toFixed(4)}
              </small>
            )}
            <span className="top-status inline-flex items-center">
            <span className="live-dot mr-1.5" /> {t('agentReady')}
            </span>
          </div>
          <div className="top-actions">

            <button
              type="button"
              className="geonews-nav-link"
              onClick={() => void locateCurrentIp()}
              disabled={locationLoading}
              aria-label={t(locationLoading ? 'locating' : 'locateMe')}
              title={t(locationLoading ? 'locating' : 'locateMe')}
            >
              {locationLoading
                ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                : <LocateFixed className="h-4 w-4" aria-hidden="true" />}
              <span>{t(locationLoading ? 'locating' : 'locateMe')}</span>
            </button>
            <div className="report-download">
              <button
                type="button"
                className="report-download-trigger"
                aria-expanded={reportAvailable && reportMenuOpen}
                aria-haspopup="menu"
                aria-controls="report-download-menu"
                disabled={!reportAvailable}
                title={t('downloadReport')}
                onClick={() => setReportMenuOpen(value => !value)}
                onKeyDown={event => {
                  if (event.key === 'Escape') setReportMenuOpen(false)
                }}
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>{t('downloadReport')}</span>
                <ChevronRight className="report-download-chevron h-3.5 w-3.5" aria-hidden="true" />
              </button>
              {reportAvailable && reportMenuOpen && (
                <div className="report-download-menu" id="report-download-menu" role="menu" aria-label={t('downloadReport')}>
                  {(['pdf', 'csv', 'json', 'txt'] as const).map(format => (
                    <button
                      type="button"
                      role="menuitem"
                      key={format}
                      onClick={event => {
                        setReportMenuOpen(false)
                        void downloadReport(format)
                      }}
                    >
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      {t(`reportFormat${format.toUpperCase()}` as TranslationKey)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
          {locationError && <p className="report-download-error" role="alert">{locationError}</p>}
          {reportError && <p className="report-download-error" role="alert">{reportError}</p>}
        </header>

        <GeoMindNews
          language={language}
          open={geoNewsOpen}
          onOpen={() => setGeoNewsOpen(true)}
          onClose={() => setGeoNewsOpen(false)}
        />

        <div className="assessment-body">
          <div className="map-stage" id="geomind-map">
            <GeoMap
              center={center}
              radius={radius}
              sites={mapSites}
              selectedSite={selected}
              onSelect={selectSite}
              onMapClick={selectMapLocation}
              language={language}
              mode={mode}
            />
            <div className="map-caption">
              <span className="live-dot" /> {t('liveOpenStreetMap')}{' '}
              <small>© OpenStreetMap contributors</small>
            </div>
          </div>

          <div className="analysis-workspace-content" id="analysis-workspace">
            <nav className="workspace-controls" aria-label="Intelligence modules">
              <button
                type="button"
                className={mode === 'flood' ? 'active' : ''}
                aria-pressed={mode === 'flood'}
                onClick={() => {
                  changeMode('flood')
                  setActivePanel(null)
                }}
              >
                <span className="geo-module-icon"><GeoModuleIcon kind="flood" /></span>
                <span>Flood Risk</span>
              </button>

              <button
                type="button"
                className={mode === 'healthcare' ? 'active' : ''}
                aria-pressed={mode === 'healthcare'}
                onClick={() => {
                  changeMode('healthcare')
                  setActivePanel(null)
                }}
              >
                <span className="geo-module-icon"><GeoModuleIcon kind="healthcare" /></span>
                <span>Healthcare Distance</span>
              </button>

              <button
                type="button"
                className={mode === 'weather' ? 'active' : ''}
                aria-pressed={mode === 'weather'}
                onClick={() => {
                  changeMode('weather')
                  setActivePanel(null)
                }}
              >
                <span className="geo-module-icon"><GeoModuleIcon kind="weather" /></span>
                <span>Weather Vulnerability</span>
              </button>

              <button
                type="button"
                className={mode === 'pollution' ? 'active' : ''}
                aria-pressed={mode === 'pollution'}
                onClick={() => {
                  changeMode('pollution')
                  setActivePanel(null)
                }}
              >
                <span className="geo-module-icon"><GeoModuleIcon kind="pollution" /></span>
                <span>Pollution Intelligence</span>
              </button>

              <button
                type="button"
                className={activePanel === 'farmer' ? 'active' : ''}
                aria-pressed={activePanel === 'farmer'}
                onClick={() => setActivePanel(current => current === 'farmer' ? null : 'farmer')}
              >
                <span className="geo-module-icon"><GeoModuleIcon kind="farmer" /></span>
                <span>Farmer Intelligence</span>
              </button>
            </nav>

            {communityMenuOpen && (
              <section
                className="community-module-menu"
                id="community-module-menu"
                aria-label="Community"
              >
                <div className="community-module-menu-heading">
                  <div>
                    <span className="section-kicker">COMMUNITY</span>
                    <h2>Community services</h2>
                  </div>
                  <button
                    type="button"
                    className="community-menu-close"
                    onClick={() => setCommunityMenuOpen(false)}
                    aria-label="Close community menu"
                  >
                    <X aria-hidden="true" />
                  </button>
                </div>

                <div className="community-module-grid">
                  <button
                    type="button"
                    className={activePanel === 'community' ? 'active' : ''}
                    aria-pressed={activePanel === 'community'}
                    onClick={() => {
                      setActivePanel(current => current === 'community' ? null : 'community')
                      setCommunityMenuOpen(false)
                    }}
                  >
                    <span className="geo-module-icon"><GeoModuleIcon kind="resilience" /></span>
                    <span>Community Resilience</span>
                  </button>

                  <button
                    type="button"
                    className={activePanel === 'reports' ? 'active' : ''}
                    aria-pressed={activePanel === 'reports'}
                    onClick={() => {
                      setActivePanel(current => current === 'reports' ? null : 'reports')
                      setCommunityMenuOpen(false)
                    }}
                  >
                    <span className="geo-module-icon"><GeoModuleIcon kind="reports" /></span>
                    <span>Community Reports</span>
                  </button>
                </div>
              </section>
            )}

            {activePanel && activePanel !== 'weather' && activePanel !== 'pollution' && activePanel !== 'community' && activePanel !== 'farmer' && activePanel !== 'reports' && (
              <aside className={`results-panel results-panel-${mode}`}>
            <div className="results-heading">
              <div>
                <span className="section-kicker">
                  {mode === 'flood' ? t('floodExposure') : t('healthcareAccessKicker')}
                </span>
                <h2>
                  {mode === 'flood' ? t('vulnerableAssets') : t('facilitiesFound')} <span>{sites.length}</span>
                </h2>
              </div>
              <button type="button" className="icon-button" aria-label={t('refreshAnalysis')} onClick={runSelectedAnalysis}>
                <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
              </button>
              <button type="button" className="icon-button" aria-label={t('closePanel')} onClick={() => setActivePanel(null)}>
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            <div className="stat-strip">
              <div>
                <strong>{sites.length}</strong>
                <span>{mode === 'flood' ? t('assetsFound') : t('facilities')}</span>
              </div>
              <div>
                <strong>
                  {mode === 'flood' ? t('floodNotAssessedShort') : sites.filter(site => site.distance <= 5).length}
                </strong>
                <span>{mode === 'flood' ? t('floodAssessmentStatus') : t('withinFiveKm')}</span>
              </div>
              <div>
                <strong>{radius}km</strong>
                <span>{t('analysisAreaLabel')}</span>
              </div>
            </div>

            {selected && (
              <section className="selected-place-card" aria-live="polite">
                <header>
                  <div>
                    <span className="section-kicker">{t('selectedPlace')}</span>
                    <h3>{selected.name}</h3>
                  </div>
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={t('closePanel')}
                    onClick={() => setSelected(undefined)}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </header>
                <p>{t('placeCoordinates', {
                  latitude: selected.lat.toFixed(5),
                  longitude: selected.lng.toFixed(5),
                })}</p>
                <p>{t('nearestHealthcare')}: {nearbyHealthcare
                  ? `${nearbyHealthcare.site.name} · ${nearbyHealthcare.distance.toFixed(1)} km ${t('straightLineDistance')}`
                  : t('healthcareDistanceUnavailable')}</p>
                {mode === 'flood' && (
                  <>
                    <p>{t('floodNotAssessed')}</p>
                    <p>{t('floodOsmLimitation')}</p>
                  </>
                )}
                {mode === 'weather' && weather && (
                  <p>{t('weatherSiteExplanation', {
                    risk: t(weatherRiskTranslationKeys[weather.primary_risk.risk_level]),
                    hazard: t(weatherHazardTranslationKeys[weather.primary_risk.hazard] ?? 'weatherPrimaryRisk'),
                  })}</p>
                )}
                {selected.details && Object.keys(selected.details).length > 0 && (
                  <dl>
                    {Object.entries(selected.details).map(([label, value]) => (
                      <div key={label}><dt>{label.replace(/_/g, ' ')}</dt><dd>{value}</dd></div>
                    ))}
                  </dl>
                )}
                <a
                  href={`https://www.openstreetmap.org/?mlat=${selected.lat}&mlon=${selected.lng}#map=18/${selected.lat}/${selected.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {t('openExactLocation')}
                </a>
              </section>
            )}

            {error && (
              <div className="error-message">
                <CircleAlert className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                {error}
              </div>
            )}

            <div className="results-list">
              {sorted.length ? (
                sorted.map(site => (
                  <button
                    type="button"
                    className={`result-item ${selected?.id === site.id ? 'selected' : ''}`}
                    key={site.id}
                    onClick={() => selectSite(site)}
                  >
                    <span className="result-pin" style={{
                      background: mode === 'healthcare'
                        ? '#3b82f6'
                        : mode === 'flood'
                          ? '#64748b'
                          : colors[site.risk ?? 'low'],
                    }}>
                      <MapPin className="h-3.5 w-3.5" strokeWidth={2} />
                    </span>
                    <span className="result-copy">
                      <strong>{site.name}</strong>
                      <small>
                        {t(siteTypeKeys[site.type] ?? 'healthCentres')} · {site.distance.toFixed(1)} km{' '}
                        {mode === 'healthcare' ? t('straightLineDistance') : t('fromCentre')}
                      </small>
                    </span>
                    <span
                      className={`risk-badge ${mode === 'healthcare' ? 'distance-badge' : ''}`}
                      style={mode === 'healthcare'
                        ? undefined
                        : mode === 'flood'
                          ? { color: '#64748b', borderColor: '#64748b55' }
                          : { color: colors[site.risk ?? 'low'], borderColor: `${colors[site.risk ?? 'low']}55` }}
                    >
                      {mode === 'healthcare'
                        ? `${site.distance.toFixed(1)} km`
                        : mode === 'flood'
                          ? t('mappedAsset')
                          : t(riskLabelKeys[site.risk ?? 'low'])}
                    </span>
                  </button>
                ))
              ) : (
                <div className="empty-results">
                  {mode === 'flood' ? (
                    <Waves className="h-7 w-7" strokeWidth={1.5} />
                  ) : (
                    <HeartPulse className="h-7 w-7" strokeWidth={1.5} />
                  )}
                  <strong>{mode === 'flood' ? t('readyForFlood') : t('readyForAccess')}</strong>
                  <p>{t('emptyResults')}</p>
                </div>
              )}
            </div>
                {mode === 'healthcare' && (
                  <p className="distance-disclaimer">{t('weatherStraightLine')}</p>
                )}
              </aside>
            )}
            {activePanel === 'weather' && (
              <WeatherPanel
                analysis={weather}
                loading={weatherLoading}
                error={weatherError}
                onRefresh={() => void runWeatherAnalysis()}
                onClose={() => setActivePanel(null)}
                language={language}
              />
            )}
            {activePanel === 'weather' && weather && (
              <WeatherRecommendationWidget analysis={weather} language={language} />
            )}
            {activePanel === 'pollution' && (
              <PollutionPanel
                analysis={pollution}
                category={pollutionCategory}
                loading={pollutionLoading}
                error={pollutionError}
                onRefresh={() => void runPollutionAnalysis()}
                onClose={() => setActivePanel(null)}
                language={language}
              />
            )}
            {activePanel === 'community' && (
              <CommunityResiliencePanel
                key={`${customMapLocation ? locationName || state : state}:${center[0].toFixed(4)}:${center[1].toFixed(4)}`}
                location={customMapLocation ? locationName || state : state}
                latitude={center[0]}
                longitude={center[1]}
                radiusKm={radius}
                language={language}
                onClose={() => setActivePanel(null)}
              />
            )}
            {activePanel === 'farmer' && (
              <FarmerIntelligencePanel
                location={customMapLocation ? locationName || state : state}
                weather={weather}
                weatherLoading={weatherLoading}
                markets={sites}
                onRefresh={() => void runWeatherAnalysis()}
                onClose={() => setActivePanel(null)}
                language={language}
              />
            )}
            {activePanel === 'reports' && (
              <CommunityReportsPanel
                location={customMapLocation ? locationName || state : state}
                latitude={center[0]}
                longitude={center[1]}
                radiusKm={radius}
                language={language}
                onClose={() => setActivePanel(null)}
              />
            )}

          </div>
          </div>

        <AIChat
          locationMessage={locationMessage}
          open={showChat}
          onToggle={() => setShowChat(value => !value)}
          language={language}
          place={customMapLocation ? locationName || state : state}
          radius={radius}
          coordinates={center}
          onAnalysisRequest={runRequestedAnalysis}
          weatherAnalysis={mode === 'weather' ? weather : undefined}
          pollutionAnalysis={mode === 'pollution' ? pollution : undefined}
          pollutionCategory={mode === 'pollution' ? pollutionCategory : undefined}
        />

        <nav className="geomind-bottom-nav" id="geomind-bottom-nav" aria-label="Main navigation">
          <button type="button" onClick={onHome} aria-label="Home">
            <GeoModuleIcon kind="home" />
            <span>Home</span>
          </button>

          <button
            type="button"
            onClick={() => {
              document.getElementById('geomind-map')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }}
            aria-label="Map"
          >
            <GeoModuleIcon kind="map" />
            <span>Map</span>
          </button>

          <button
            type="button"
            className={showChat ? 'is-active' : ''}
            aria-pressed={showChat}
            onClick={() => setShowChat(value => !value)}
            aria-label="ChatGeoMindAI"
          >
            <GeoModuleIcon kind="chat" />
            <span>ChatGeoMindAI</span>
          </button>

          <button
            type="button"
            className={communityMenuOpen ? 'is-active' : ''}
            aria-pressed={communityMenuOpen}
            aria-expanded={communityMenuOpen}
            aria-controls="community-module-menu"
            onClick={() => {
              setCommunityMenuOpen(value => !value)
              setProfileOpen(false)
              document.getElementById('analysis-workspace')?.scrollIntoView({
                behavior: 'smooth',
                block: 'start',
              })
            }}
            aria-label="Community"
          >
            <GeoModuleIcon kind="community" />
            <span>Community</span>
          </button>

          <button
            type="button"
            className={profileOpen ? 'is-active' : ''}
            aria-expanded={profileOpen}
            aria-controls="geomind-preferences"
            onClick={() => {
              setProfileOpen(value => !value)
              setCommunityMenuOpen(false)
            }}
            aria-label="Profile and preferences"
          >
            <GeoModuleIcon kind="profile" />
            <span>Profile</span>
          </button>
        </nav>

        {profileOpen && (
          <section className="geomind-preferences" id="geomind-preferences" aria-label="Profile preferences">
            <header>
              <strong>Preferences</strong>
              <button type="button" onClick={() => setProfileOpen(false)} aria-label="Close preferences">
                <X aria-hidden="true" />
              </button>
            </header>

            <div className="geomind-preference-row">
              <span>Language</span>
              <LanguageSelector language={language} onChange={onLanguageChange} />
            </div>

            <div className="geomind-preference-row">
              <span>Appearance</span>
              <ThemeToggle theme={theme} onToggle={onToggleTheme} language={language} />
            </div>

            <div className="geomind-preference-experience">
              <span>Workspace experience</span>
              {(['community', 'professional', 'organisation'] as const).map(option => (
                <button
                  key={option}
                  type="button"
                  className={experience === option ? 'is-current' : ''}
                  aria-pressed={experience === option}
                  onClick={() => selectExperience(option)}
                >
                  {experienceLabels[language][option]}
                </button>
              ))}
            </div>
          </section>
        )}
      </section>
    </main>

    </>
  )
}

function WeatherPanel({
  analysis,
  loading,
  error,
  onRefresh,
  onClose,
  language,
}: {
  analysis?: WeatherAnalysis
  loading: boolean
  error: string
  onRefresh: () => void
  onClose: () => void
  language: Language
}) {
  const t = (key: TranslationKey, values?: Record<string, string | number>) =>
    translate(key, language, values)
  const riskKeys: Record<string, TranslationKey> = {
    minimal: 'weatherRiskMinimal',
    low: 'riskLow',
    moderate: 'riskMedium',
    high: 'riskHigh',
    severe: 'weatherRiskSevere',
    extreme: 'weatherRiskExtreme',
  }
  const hazardKeys: Record<string, TranslationKey> = {
    heat: 'hazardHeat',
    heavy_rain: 'hazardHeavyRain',
    strong_wind: 'hazardStrongWind',
    high_uv: 'hazardHighUv',
    cold: 'hazardCold',
  }
  const riskKey = (level: string): TranslationKey =>
    riskKeys[level] ?? 'riskLow'
  const hazardKey = (hazard: string): TranslationKey =>
    hazardKeys[hazard] ?? 'weatherPrimaryRisk'
  const confidenceKey: Record<WeatherAnalysis['confidence'], TranslationKey> = {
    low: 'coverageLow',
    medium: 'coverageMedium',
    high: 'coverageHigh',
  }
  return (
    <aside className="weather-panel" aria-live="polite">
      <header className="weather-panel-header">
        <div>
          <span className="section-kicker">{t('weatherVulnerability')}</span>
          <h2>{t('weatherPrimaryRisk')}</h2>
        </div>
        <div className="weather-panel-actions">
          <button type="button" className="icon-button" aria-label={t('weatherRefresh')} onClick={onRefresh} disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          </button>
          <button type="button" className="icon-button" aria-label={t('closePanel')} onClick={onClose}>
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>
      <p className="weather-coordinate-hint">{t('weatherCoordinateHint')}</p>
      {loading && (
        <div className="weather-loading">
          <Loader2 className="h-4 w-4 animate-spin" /> {t('weatherLoading')}
        </div>
      )}
      {error && (
        <div className="error-message">
          <CircleAlert className="h-3.5 w-3.5 shrink-0" />
          {error}
        </div>
      )}
      {!analysis && !loading && !error && (
        <p className="weather-coordinate-hint">{t('weatherDescription')}</p>
      )}
      {analysis && (
        <div className="weather-panel-content">
          <section className="module-hero-card weather-hero-card">
            <div className="module-hero-topline">
              <span className="module-eyebrow">
                {t(hazardKey(analysis.primary_risk.hazard))}
              </span>
              <span className={`module-status-pill risk-${analysis.primary_risk.risk_level}`}>
                {t(riskKey(analysis.primary_risk.risk_level))}
              </span>
            </div>

            <div className="weather-hero-main">
              <div className="weather-hero-symbol" aria-hidden="true">
                <CloudSun />
              </div>
              <div className="weather-hero-reading">
                <span className="module-eyebrow">{t('weatherCurrent')}</span>
                <strong className="weather-temperature">
                  {analysis.weather.current.temperature_c.toFixed(1)}°C
                </strong>
                <small>
                  {t(analysis.primary_risk.basis === 'forecast'
                    ? 'weatherForecastBasis'
                    : 'weatherCurrentBasis')}
                </small>
              </div>
            </div>

            <p className="module-hero-footnote">
              {t(hazardKey(analysis.primary_risk.hazard))}
              {' · '}
              {t(analysis.primary_risk.basis === 'forecast'
                ? 'weatherForecastBasis'
                : 'weatherCurrentBasis')}
            </p>
          </section>

          <div className="weather-summary weather-supporting-metrics">
            <div>
              <span>{t('weatherFacilities')}</span>
              <strong>{analysis.facility_data_status === 'available' ? analysis.facility_count : '—'}</strong>
            </div>
            <div>
              <span>{t('weatherExposedFacilities')}</span>
              <strong>{analysis.facility_data_status === 'available' ? analysis.exposed_facility_count : '—'}</strong>
            </div>
            <div>
              <span>{t('weatherPopulationInArea')}</span>
              <strong>{analysis.population.total_population !== null ? analysis.population.total_population.toLocaleString(language) : t('weatherPopulationUnavailable')}</strong>
            </div>
          </div>
          <p className="weather-population-disclaimer">
            {t('weatherPopulationDisclaimer', { year: analysis.population.data_year ?? '—' })}
            {analysis.population.data_source ? ` ${analysis.population.data_source}.` : ''}
          </p>
          {analysis.exposed_groups.length > 0 && (
            <section className="weather-section">
              <h3>{t('weatherVulnerableGroups')}</h3>
              <div className="weather-vulnerable-groups">
                {analysis.exposed_groups.map(group => (
                  <span key={group}>{t(vulnerableGroupTranslationKeys[group])}</span>
                ))}
              </div>
            </section>
          )}

          <section className="weather-section">
            <h3>{t('weatherCurrent')}</h3>
            <div className="weather-metrics">
              <span>{analysis.weather.current.precipitation_mm} mm {t('weatherRain')}</span>
              <span>{analysis.weather.current.wind_speed_kmh} km/h {t('weatherWind')}</span>
              <span>{t('weatherUv')} {analysis.weather.current.uv_index}</span>
              {analysis.weather.current.humidity_percent !== null && (
                <span>{analysis.weather.current.humidity_percent}% {t('weatherHumidity')}</span>
              )}
            </div>
            <div className="weather-hazards">
              {analysis.weather.risks.map(risk => (
                <span key={risk.hazard}>
                  {t(hazardKey(risk.hazard))}: <strong>{t(riskKey(risk.risk_level))}</strong>
                </span>
              ))}
            </div>
          </section>

          <section className="weather-section">
            <h3>{t('weatherForecast')}</h3>
            <div className="weather-forecast">
              {analysis.weather.forecast.map(day => (
                <div key={day.date}>
                  <strong>{new Intl.DateTimeFormat(language, { weekday: 'short' }).format(new Date(`${day.date}T12:00:00`))}</strong>
                  <span>{Math.round(day.temperature_min_c)}° / {Math.round(day.temperature_max_c)}°</span>
                  <small>{day.precipitation_probability_percent}% {t('weatherRainChance')} · {t(riskKey(day.risk_level))}</small>
                </div>
              ))}
            </div>
          </section>

          <section className="weather-section">
            <h3>{t('weatherFacilities')} · {t(confidenceKey[analysis.confidence])}</h3>
            {analysis.facilities.length ? (
              <ul className="weather-facilities">
                {analysis.facilities.slice(0, 12).map(facility => (
                  <li key={facility.id}>
                    <span>
                      <strong>{facility.name}</strong>
                      <small>
                        {facility.type.replace(/_/g, ' ')}
                        {facility.vulnerable_groups.length > 0
                          ? ` · ${facility.vulnerable_groups.map(group => t(vulnerableGroupTranslationKeys[group])).join(', ')}`
                          : ''}
                      </small>
                    </span>
                    <span>{facility.distance_km.toFixed(1)} km · {t(riskKey(facility.risk_level))}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p>{t(analysis.facility_data_status === 'unavailable' ? 'liveOsmUnavailable' : 'weatherNoMappedFacilities')}</p>
            )}
            {analysis.facility_data_status === 'available' && analysis.facilities.length > 0 && (
              <p className="weather-coordinate-hint">{t('weatherStraightLine')}</p>
            )}
          </section>

          <section className="weather-section">
            <h3>{t('weatherMethodology')}</h3>
            <p>{t('weatherMethodologyText')}</p>
            <h3>{t('weatherLimitations')}</h3>
            <ul>{analysis.limitations.map((limitation, index) => <li key={limitation}>{t(weatherLimitationTranslationKeys[index] ?? 'weatherLimitationArea')}</li>)}</ul>
            <p>{t('weatherSources')}: {analysis.data_sources.join(', ')} · {t('weatherRetrieved')} {new Date(analysis.retrieved_at).toLocaleString(language)}</p>
          </section>
        </div>
      )}
    </aside>
  )
}

function WeatherRecommendationWidget({
  analysis,
  language,
}: {
  analysis: WeatherAnalysis
  language: Language
}) {
  const [position, setPosition] = useState({ x: 0, y: 0 })
  const widgetRef = useRef<HTMLElement>(null)
  const dragStart = useRef<{ pointerX: number; pointerY: number; x: number; y: number } | null>(null)
  const t = (key: TranslationKey, values?: Record<string, string | number>) =>
    translate(key, language, values)

  const clampPosition = (x: number, y: number) => {
    const stage = widgetRef.current?.closest('.analysis-workspace-content')
    if (!stage || !widgetRef.current) return { x, y }
    return {
      x: Math.max(8, Math.min(x, stage.clientWidth - widgetRef.current.offsetWidth - 8)),
      y: Math.max(8, Math.min(y, stage.clientHeight - widgetRef.current.offsetHeight - 8)),
    }
  }

  const startDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    dragStart.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      x: position.x,
      y: position.y,
    }
  }

  const moveDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragStart.current) return
    setPosition(
      clampPosition(
        dragStart.current.x + event.clientX - dragStart.current.pointerX,
        dragStart.current.y + event.clientY - dragStart.current.pointerY,
      ),
    )
  }

  const stopDrag = () => {
    dragStart.current = null
  }

  const moveWithKeyboard = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 40 : 16
    const offsets: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    }
    const offset = offsets[event.key]
    if (!offset) return
    event.preventDefault()
    setPosition(current => clampPosition(current.x + offset[0], current.y + offset[1]))
  }

  return (
    <aside
      ref={widgetRef}
      className="weather-recommendations"
      style={{ transform: `translate(${position.x}px, ${position.y}px)` }}
      aria-label={t('weatherActionTitle')}
      aria-live="polite"
    >
      <div
        className="weather-recommendations-drag"
        role="button"
        tabIndex={0}
        aria-label={t('weatherActionDrag')}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={stopDrag}
        onPointerCancel={stopDrag}
        onKeyDown={moveWithKeyboard}
      >
        <GripVertical className="h-4 w-4 shrink-0" aria-hidden="true" />
        <div>
          <strong>{t('weatherActionTitle')}</strong>
          <small>
            {t(analysis.primary_risk.basis === 'forecast' ? 'weatherForecastBasis' : 'weatherCurrentBasis')}:{' '}
            {t(weatherHazardTranslationKeys[analysis.primary_risk.hazard] ?? 'weatherPrimaryRisk')}
          </small>
        </div>
      </div>

      <div className="weather-recommendations-body">
        <div className="weather-exposure-estimate">
          <Users className="h-4 w-4 shrink-0" />
          <span>
            <strong>{analysis.population.total_population !== null ? analysis.population.total_population.toLocaleString(language) : t('weatherPopulationUnavailable')}</strong>
            <small>{t('weatherPopulationInArea')}</small>
          </span>
        </div>
        {analysis.exposed_groups.length > 0 ? (
          <div className="weather-vulnerable-groups">
            {analysis.exposed_groups.map(group => (
              <span key={group}>{t(vulnerableGroupTranslationKeys[group])}</span>
            ))}
          </div>
        ) : (
          <p className="weather-action-note">{t('weatherActionNoGroups')}</p>
        )}

        <ul className="weather-recommendation-list">
          {analysis.recommendations.map(recommendation => (
            <li className={`recommendation-${recommendation.risk_level}`} key={recommendation.code}>
              <CircleAlert className="h-3.5 w-3.5 shrink-0" />
              <span>
                {t(
                  weatherRecommendationTranslationKeys[recommendation.code],
                  recommendation.precipitation_probability_percent === undefined
                    ? recommendation.facility_count === undefined
                      ? undefined
                      : { count: recommendation.facility_count }
                    : { chance: recommendation.precipitation_probability_percent },
                )}
              </span>
            </li>
          ))}
        </ul>
        <p className="weather-action-note">{t('weatherPopulationDisclaimer', { year: analysis.population.data_year ?? '—' })}</p>
      </div>
    </aside>
  )
}

function weatherFacilityToSite(facility: WeatherFacility): FloodSite {
  const risk: Risk =
    facility.risk_level === 'extreme' || facility.risk_level === 'severe'
      ? 'critical'
      : facility.risk_level === 'high'
        ? 'high'
        : facility.risk_level === 'moderate'
          ? 'medium'
          : 'low'
  return {
    id: facility.id,
    name: facility.name,
    type: facility.type,
    lat: facility.latitude,
    lng: facility.longitude,
    risk,
    score: Math.round(facility.risk_score * 100),
    distance: facility.distance_km,
    source: 'OSM',
    details: {
      source: facility.source,
      risk_level: facility.risk_level,
    },
  }
}

type OSMElement = {
  type: string
  id: number
  lat?: number
  lon?: number
  center?: { lat: number; lon: number }
  tags?: Record<string, string>
}

function dedupe(elements: OSMElement[]) {
  const seen = new Set<string>()
  return elements.filter(element => {
    const lat = element.lat ?? element.center?.lat
    const lon = element.lon ?? element.center?.lon
    if (lat === undefined || lon === undefined) return false
    const key = `${element.type}:${element.id}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

function makeSite(element: OSMElement, center: [number, number], active: TargetKey[], mode: Mode): FloodSite {
  const lat = element.lat ?? element.center?.lat ?? center[0]
  const lng = element.lon ?? element.center?.lon ?? center[1]
  const siteTags = element.tags ?? {}
  const type = identify(siteTags, active)
  const distance = haversine(center[0], center[1], lat, lng)
  const score = mode === 'healthcare'
    ? Math.round(Math.max(12, Math.min(99, 100 - distance * 7)))
    : undefined
  const risk: Risk | undefined = score === undefined
    ? undefined
    : score > 80 ? 'critical' : score >= 60 ? 'high' : score >= 40 ? 'medium' : 'low'
  return {
    id: `${element.type}-${element.id}`,
    name: siteTags.name || `${type} near ${center[0].toFixed(2)}°N`,
    type,
    lat,
    lng,
    ...(risk !== undefined && score !== undefined ? { risk, score } : {}),
    distance,
    source: 'OSM',
  }
}

function createFallback(center: [number, number], active: TargetKey[], mode: Mode, language: Language) {
  return [-0.03, -0.015, 0.012, 0.028]
    .map((offset, index) =>
      makeSite(
        {
          type: 'sample',
          id: index,
          lat: center[0] + offset,
          lon: center[1] + offset,
          tags: {
            name: `${translate(mode === 'flood' ? 'sampleCommunityAsset' : 'sampleHealthFacility', language)} ${index + 1}`,
            amenity: mode === 'healthcare' ? (index % 2 ? 'clinic' : 'hospital') : 'school',
          },
        },
        center,
        active,
        mode,
      ),
    )
    .map(site => ({ ...site, source: 'GeoMind sample' as const }))
}

function identify(siteTags: Record<string, string>, active: TargetKey[]) {
  if (siteTags.amenity === 'hospital' || siteTags.healthcare === 'hospital') return 'Hospital'
  if (siteTags.amenity === 'clinic' || siteTags.healthcare === 'clinic') return 'Clinic'
  if (siteTags.amenity === 'school') return 'School'
  if (siteTags.amenity === 'pharmacy') return 'Pharmacy'
  if (siteTags.amenity === 'marketplace') return 'Market'
  return labels[active[0]]
}

function haversine(lat1: number, lon1: number, lat2: number, lon2: number) {
  const r = Math.PI / 180
  const a =
    Math.sin(((lat2 - lat1) * r) / 2) ** 2 +
    Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(((lon2 - lon1) * r) / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

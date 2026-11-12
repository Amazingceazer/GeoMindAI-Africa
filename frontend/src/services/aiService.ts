import { translate, type Language } from '../i18n'
import type { WeatherAnalysis } from './weatherService'
import type { PollutionAnalysis, PollutionCategory } from './pollutionService'
import type { FloodSite } from '../types'
import type { UnifiedAssessmentResponse } from './intelligenceService'

const stateNames = ['Abuja', 'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno', 'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'Gombe', 'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara', 'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara']

export type AnalysisMode = 'flood' | 'healthcare' | 'weather' | 'pollution'

export interface AdditionalAnalysisModules {
  agriculture?: boolean
  communityReports?: boolean
  communityPreparedness?: boolean
}
type AssistantResponse = {
  text: string
  source: string
  analyses: AnalysisMode[]
  location?: string
  radius?: number
  demoMode: boolean
}

export interface GeoMindContext {
  location: string
  latitude: number | null
  longitude: number | null
  radiusKm: number
  weatherAnalysis?: WeatherAnalysis
  pollutionAnalysis?: PollutionAnalysis
  pollutionCategory?: PollutionCategory
  mapFeatures?: FloodSite[]
  mapDataSource?: 'OSM' | 'sample'
  unifiedAssessment?: UnifiedAssessmentResponse
  unifiedAssessmentError?: string
  assessmentModules?: string[]
}

function parseSpatialIntent(query: string) {
  const normalized = query
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
  const radiusMatch = normalized.match(/(\d+(?:\.\d+)?)\s*(?:km|kilomet(?:er|re)s?)/)
  const mileMatch = normalized.match(/(\d+(?:\.\d+)?)\s*miles?/)
  const radiusKm = radiusMatch ? Number(radiusMatch[1]) : mileMatch ? Number(mileMatch[1]) * 1.60934 : undefined
  const location = stateNames.find(name =>
    new RegExp(`(^|[^a-z])${name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^a-z])`).test(normalized),
  )
  const isFloodQuery = /(flood|vulnerab|risk|water|drainage|inundat|ambaliya|tsufana|ikun|omi|ruwa|ewu|ambali|hadari)/.test(normalized)
  const isHealthcareQuery = /(healthcare|health center|health centre|hospital|clinic|pharmacy|health access|accessibility|asibiti|kiwon lafiya|cibiyar lafiya|ile iwosan|itoju ilera|ilera|egbogi|dokita)/.test(normalized)
  const isWeatherQuery = /(weather|temperature|heatwave|heat|rainfall|heavy rain|wind|uv index|weather vulnerability|yanayi|zafi|ruwan sama|iska|oju ojo|ojo|heat risk)/.test(normalized)
  const isPollutionQuery = /(pollution|air quality|air pollution|pm2.?5|pm10|noise pollution|noise level|decibel|soil contamination|land contamination|soil pollution|marine pollution|sea pollution|ocean pollution|water pollution|oil spill|airborne particles|aqi|gurbace|hayaniya|idoti)/.test(normalized)
  const includeAgriculture = /(agricultur|farmer|farmers|\bfarm\b|\bcrop\b|\bcrops\b|planting|harvest|farm produce|sell produce|crop market|soil test|soil quality|farm field)/.test(normalized)
  const includeCommunityReports = /(community[\s-]+(?:reports?|problems?|issues?|incidents?|concerns?)|(?:community|local)\s+(?:reported|submitted)\s+(?:problems?|issues?|incidents?)|(?:problems?|issues?|incidents?|concerns?)\s+(?:reported|submitted)\s+by\s+(?:local\s+)?(?:residents|the community)|reported incidents?|reports? from residents|resident reports?|local incident reports?|verified local reports?|environmental problems?\s+(?:reported|nearby|around))/.test(normalized)
  const includeCommunityPreparedness = /(preparedness|prepared|resilien|readiness|emergency plan|evacuat|disaster plan)/.test(normalized)
  let pollutionCategory: PollutionCategory | undefined
  if (/(noise pollution|noise level|decibel|hayaniya)/.test(normalized)) pollutionCategory = 'noise'
  else if (/(soil contamination|land contamination|soil pollution|heavy metal|gurbace)/.test(normalized)) pollutionCategory = 'land'
  else if (/(marine pollution|sea pollution|ocean pollution|water pollution|oil spill)/.test(normalized)) pollutionCategory = 'sea'
  else if (/(air quality|air pollution|pm2.?5|pm10|smog|airborne particles|aqi)/.test(normalized)) pollutionCategory = 'air'
  const analyses: AnalysisMode[] = []
  if (isFloodQuery) analyses.push('flood')
  if (isHealthcareQuery) analyses.push('healthcare')
  if (isWeatherQuery) analyses.push('weather')
  if (isPollutionQuery) analyses.push('pollution')
  return {
    location,
    radiusKm,
    analyses,
    pollutionCategory,
    includeAgriculture,
    includeCommunityReports,
    includeCommunityPreparedness,
  }
}

export function getAnalysisIntent(query: string) {
  const intent = parseSpatialIntent(query)
  return {
    analyses: intent.analyses,
    location: intent.location,
    radius: intent.radiusKm,
    pollutionCategory: intent.pollutionCategory,
    includeAgriculture: intent.includeAgriculture,
    includeCommunityReports: intent.includeCommunityReports,
    includeCommunityPreparedness: intent.includeCommunityPreparedness,
  }
}

function summarizePollution(report: PollutionAnalysis) {
  const categoryLabels: Record<PollutionCategory, string> = {
    air: 'Air quality',
    noise: 'Noise pollution',
    land: 'Land contamination',
    sea: 'Marine pollution',
  }

  const lines = [
    `${categoryLabels[report.category]} screening`,
    `Status: ${report.status}`,
    `Analysis coordinates: ${report.analysis_area.latitude.toFixed(5)}, ${report.analysis_area.longitude.toFixed(5)}`,
    `Provider: ${report.provider}`,
  ]

  if (report.model) lines.push(`Model: ${report.model}`)
  if (report.observation_time) lines.push(`Observation time: ${report.observation_time}`)
  if (report.approximate_resolution_km !== null) {
    lines.push(`Approximate model resolution: ${report.approximate_resolution_km} km`)
  }

  if (report.status === 'unavailable') {
    lines.push(
      'Insufficient validated data is currently available for this pollution category.',
      'This does not mean the area is pollution-free.',
    )
  } else {
    lines.push('Measurements:')
    if (report.metrics.length) {
      lines.push(...report.metrics.map(metric => `${metric.label}: ${metric.value} ${metric.unit}`))
    }
    if (report.provider_aqi.length) {
      lines.push(...report.provider_aqi.map(aqi => `${aqi.type}: ${aqi.value}`))
    }
  }

  lines.push(`Methodology: ${report.methodology}`)
  lines.push('Limitations:', ...report.limitations.map(item => `- ${item}`))
  lines.push('Recommendations:', ...report.recommendations.map(item => `- ${item}`))
  return lines.join('\\n')
}

function summarizeWeather(report: WeatherAnalysis, language: Language) {
  const hazardKeys: Record<string, Parameters<typeof translate>[0]> = {
    heat: 'hazardHeat',
    heavy_rain: 'hazardHeavyRain',
    strong_wind: 'hazardStrongWind',
    high_uv: 'hazardHighUv',
    cold: 'hazardCold',
  }
  const riskKeys: Record<WeatherAnalysis['primary_risk']['risk_level'], Parameters<typeof translate>[0]> = {
    minimal: 'weatherRiskMinimal',
    low: 'riskLow',
    moderate: 'riskMedium',
    high: 'riskHigh',
    severe: 'weatherRiskSevere',
    extreme: 'weatherRiskExtreme',
  }
  const recommendationKeys: Record<
    WeatherAnalysis['recommendations'][number]['code'],
    Parameters<typeof translate>[0]
  > = {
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
  const current = report.weather.current
  const t = (key: Parameters<typeof translate>[0]) => translate(key, language)
  return [
    `${t('weatherAssistantResult')}: ${t(hazardKeys[report.primary_risk.hazard] ?? 'weatherPrimaryRisk')} — ${t(riskKeys[report.primary_risk.risk_level])} (${t(report.primary_risk.basis === 'forecast' ? 'weatherForecastBasis' : 'weatherCurrentBasis')}).`,
    `${t('weatherCurrent')}: ${current.temperature_c.toFixed(1)} °C; ${t('weatherRain')} ${current.precipitation_mm.toFixed(1)} mm; ${t('weatherWind')} ${current.wind_speed_kmh.toFixed(1)} km/h; ${t('weatherUv')} ${current.uv_index.toFixed(1)}.`,
    `${t('weatherFacilities')}: ${report.facility_count} OpenStreetMap features.`,
    `${t('weatherActionTitle')}:`,
    ...report.recommendations.slice(0, 3).map(item =>
      translate(recommendationKeys[item.code], language, {
        ...(item.precipitation_probability_percent === undefined
          ? {}
          : { chance: item.precipitation_probability_percent }),
        ...(item.facility_count === undefined ? {} : { count: item.facility_count }),
      }),
    ),
    t('weatherPopulationDisclaimer'),
  ].join('\n')
}

function detectResponseLanguage(query: string, selectedLanguage: Language): Language {
  const normalized = query
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
  if (/(ambaliya|tsufana|asibiti|kiwon lafiya|ina ne|ina akwai|nuna min|yankin|ruwa|don Allah)/.test(normalized)) {
    return 'ha'
  }
  if (/(ikun omi|ile iwosan|itoju ilera|nibo|agbegbe|fi .* han|jowo|se .* wa|ilera)/.test(normalized)) {
    return 'yo'
  }
  if (/(abeg|wetin|dey|no dey|fit affect|make .* show|how e be)/.test(normalized)) {
    return 'pcm'
  }
  return selectedLanguage
}

/** Keep the existing chat local and ground its answers in the current OSM/weather analysis. */
function summarizeUnifiedAssessment(
  assessment: UnifiedAssessmentResponse,
  language: Language,
  requestedModules?: string[],
) {
  const moduleLabels: Record<string, string> = {
    flood: 'Flood hazard evidence',
    weather: 'Weather and vulnerability',
    healthcare: 'Healthcare context',
    pollution: 'Pollution intelligence',
    community: 'Community preparedness',
    agriculture: 'Farm and agricultural context',
    community_reports: 'Moderator-reviewed community reports',
  }

  const lines = [
    `Unified GeoMindAI assessment for ${assessment.scope.location}.`,
    `Screening radius: ${assessment.scope.radius_km} km.`,
    `Assessment status: ${assessment.status}.`,
    'This is a coordinated evidence summary, not a combined risk score.',
    '',
  ]

  const modulesToDisplay = requestedModules ?? [
    'flood',
    'weather',
    'healthcare',
    'pollution',
    'community',
    'agriculture',
    'community_reports',
  ]

  for (const name of modulesToDisplay) {
    const evidence = assessment.modules[name]
    if (!evidence) continue

    lines.push(`${moduleLabels[name]} — status: ${evidence.status}.`)
    lines.push(`Evidence type: ${evidence.evidence_type}.`)

    if (evidence.provider) lines.push(`Provider: ${evidence.provider}.`)
    if (evidence.model) lines.push(`Model: ${evidence.model}.`)
    if (evidence.spatial_scope) lines.push(`Spatial scope: ${evidence.spatial_scope}.`)
    if (evidence.summary) lines.push(evidence.summary)

    if (evidence.findings.length) {
      lines.push('Findings:')
      lines.push(...evidence.findings.slice(0, 10).map(item => `- ${item}`))
    }

    if (evidence.limitations.length) {
      lines.push('Limitations:')
      lines.push(...evidence.limitations.slice(0, 8).map(item => `- ${item}`))
    }

    lines.push('')
  }

  lines.push(
    'Overall risk score: not calculated.',
    'Overall risk level: not calculated.',
    'Do not infer zero risk from unavailable evidence.',
    ...assessment.guardrails,
  )

  return lines.join('\n').slice(0, 7600)
}

export async function askGeoMind(
  query: string,
  selectedLanguage: Language,
  defaultPlace: string,
  currentRadius: number,
  context: GeoMindContext,
): Promise<AssistantResponse> {
  const language = detectResponseLanguage(query, selectedLanguage)
  await new Promise(resolve => setTimeout(resolve, 450))
  const intent = parseSpatialIntent(query)
  const radius = intent.radiusKm ? Math.min(30, Math.max(1, intent.radiusKm)) : currentRadius
  const placeName = intent.location ?? defaultPlace
  const place = placeName === 'Abuja' ? 'Abuja (FCT)' : placeName
  let text: string
  let source: string

  if (
    context.unifiedAssessment &&
    (
      intent.analyses.length > 0 ||
      intent.includeAgriculture ||
      intent.includeCommunityReports ||
      intent.includeCommunityPreparedness
    )
  ) {
    text = summarizeUnifiedAssessment(
      context.unifiedAssessment,
      language,
      context.assessmentModules,
    )
    source = 'GeoMindAI unified evidence assessment'
  } else if (intent.analyses.includes('pollution')) {
    const category = intent.pollutionCategory ?? context.pollutionCategory ?? 'air'
    const report = context.pollutionAnalysis
    text = report && report.category === category
      ? summarizePollution(report)
      : `No ${category} pollution analysis is attached to this response. Run the analysis for the selected location first.`
    source = report?.provider ?? 'GeoMindAI pollution analysis'
  } else if (intent.analyses.includes('weather')) {
    text = context.weatherAnalysis
      ? summarizeWeather(context.weatherAnalysis, language)
      : translate('weatherProviderError', language)
    source = translate('assistantWeatherSource', language)
  } else if (intent.analyses.length === 2) {
    text = `${translate('assistantFloodTitle', language)} + ${translate('assistantHealthcareTitle', language)}\n${translate('assistantFloodPlan', language, { place, radius: radius.toFixed(1) })}\n${translate('assistantHealthcarePlan', language, { place, radius: radius.toFixed(1) })}\n${translate('assistantNextStep', language)}: ${translate('assistantFloodNextStep', language)} ${translate('assistantHealthcareNextStep', language)}`
    source = translate('assistantSource', language)
  } else if (intent.analyses[0] === 'flood') {
    text = `${translate('assistantFloodTitle', language)}\n${translate('assistantFloodPlan', language, { place, radius: radius.toFixed(1) })}\n${formatMapFindings(context, 'flood', language)}\n${translate('assistantNextStep', language)}: ${translate('assistantFloodNextStep', language)}`
    source = translate('assistantFloodSource', language)
  } else if (intent.analyses[0] === 'healthcare') {
    text = `${translate('assistantHealthcareTitle', language)}\n${translate('assistantHealthcarePlan', language, { place, radius: radius.toFixed(1) })}\n${formatMapFindings(context, 'healthcare', language)}\n${translate('assistantNextStep', language)}: ${translate('assistantHealthcareNextStep', language)}`
    source = translate('assistantHealthcareSource', language)
  } else {
    const report = context.weatherAnalysis
    text = report ? summarizeWeather(report, language) : translate('assistantGeneral', language)
    source = translate('assistantSource', language)
  }

  const response: AssistantResponse = {
    text,
    source: `${source} · ${translate('chatDemoNotice', language)}`,
    analyses: intent.analyses,
    location: intent.location,
    radius: intent.radiusKm ? radius : undefined,
    demoMode: true,
  }
  return response
}

function formatMapFindings(
  context: GeoMindContext,
  mode: 'flood' | 'healthcare',
  language: Language,
) {
  if (context.mapDataSource !== 'OSM') {
    return mode === 'flood'
      ? [
          translate('liveDataFallback', language),
          translate('floodNotAssessed', language),
          translate('floodOsmLimitation', language),
        ].join('\n')
      : translate('liveDataFallback', language)
  }
  const features = context.mapFeatures ?? []
  const label = translate(mode === 'flood' ? 'assetsFound' : 'facilities', language)
  const names = features.slice(0, 4).map(feature => feature.name)
  const findings = [
    `${label}: ${features.length} OpenStreetMap features within ${context.radiusKm} km.`,
    ...(names.length ? [`${translate('reportResults', language)}: ${names.join(', ')}.`] : []),
  ]
  if (mode === 'flood') {
    findings.push(
      translate('floodNotAssessed', language),
      translate('floodOsmLimitation', language),
    )
  }
  return findings.join('\n')
}

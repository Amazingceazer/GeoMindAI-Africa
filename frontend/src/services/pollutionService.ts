export type PollutionCategory = 'air' | 'noise' | 'land' | 'sea'

export type PollutionMetric = {
  key: string
  label: string
  value: number
  unit: string
}

export type PollutionAnalysis = {
  category: PollutionCategory
  status: 'available' | 'unavailable'
  analysis_area: {
    latitude: number
    longitude: number
  }
  retrieved_at: string
  observation_time: string | null
  provider: string
  model: string | null
  approximate_resolution_km: number | null
  metrics: PollutionMetric[]
  provider_aqi: {
    value: number
    type: 'US AQI' | 'European AQI'
  }[]
  methodology: string
  limitations: string[]
  recommendations: string[]
}

type AirQualityResponse = {
  latitude?: number
  longitude?: number
  generationtime_ms?: number
  current?: Record<string, number | string | null>
  current_units?: Record<string, string>
  error?: boolean
  reason?: string
}

const AIR_QUALITY_URL =
  'https://air-quality-api.open-meteo.com/v1/air-quality'

const AIR_VARIABLES = [
  'pm2_5',
  'pm10',
  'carbon_monoxide',
  'nitrogen_dioxide',
  'sulphur_dioxide',
  'ozone',
  'us_aqi',
  'european_aqi',
]

const metricLabels: Record<string, string> = {
  pm2_5: 'PM2.5',
  pm10: 'PM10',
  carbon_monoxide: 'Carbon monoxide',
  nitrogen_dioxide: 'Nitrogen dioxide',
  sulphur_dioxide: 'Sulphur dioxide',
  ozone: 'Ozone',
}

function unavailableAnalysis(
  category: PollutionCategory,
  latitude: number,
  longitude: number,
): PollutionAnalysis {
  const categoryNames: Record<PollutionCategory, string> = {
    air: 'Air quality',
    noise: 'Noise pollution',
    land: 'Land contamination',
    sea: 'Marine pollution',
  }

  return {
    category,
    status: 'unavailable',
    analysis_area: { latitude, longitude },
    retrieved_at: new Date().toISOString(),
    observation_time: null,
    provider: 'No validated data provider connected',
    model: null,
    approximate_resolution_km: null,
    metrics: [],
    provider_aqi: [],
    methodology:
      `${categoryNames[category]} analysis requires a suitable validated data source.`,
    limitations: [
      'No validated observations or model results are currently connected for this category.',
      'No pollution severity can be assigned without supporting evidence.',
      'This result must not be interpreted as evidence that the area is pollution-free.',
    ],
    recommendations: [
      'Connect an appropriate monitoring or validated modelling source before making a pollution assessment.',
    ],
  }
}

function readNumber(
  values: Record<string, number | string | null>,
  key: string,
): number | null {
  const value = values[key]

  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return null
  }

  return value
}

export async function analyzePollution(
  category: PollutionCategory,
  latitude: number,
  longitude: number,
): Promise<PollutionAnalysis> {
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw new Error('Invalid pollution analysis coordinates.')
  }

  if (category !== 'air') {
    return unavailableAnalysis(category, latitude, longitude)
  }

  const parameters = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: AIR_VARIABLES.join(','),
    timezone: 'auto',
  })

  const response = await fetch(
    `${AIR_QUALITY_URL}?${parameters.toString()}`,
    { signal: AbortSignal.timeout(25_000) },
  )

  if (!response.ok) {
    throw new Error(
      `Air-quality provider returned HTTP ${response.status}.`,
    )
  }

  const data = (await response.json()) as AirQualityResponse

  if (data.error || !data.current) {
    throw new Error(
      data.reason || 'The air-quality provider returned no current data.',
    )
  }

  const metrics: PollutionMetric[] = []

  for (const [key, label] of Object.entries(metricLabels)) {
    const value = readNumber(data.current, key)

    if (value !== null) {
      metrics.push({
        key,
        label,
        value,
        unit: data.current_units?.[key] ?? 'provider unit not supplied',
      })
    }
  }

  const providerAqi: PollutionAnalysis['provider_aqi'] = []

  const usAqi = readNumber(data.current, 'us_aqi')
  const europeanAqi = readNumber(data.current, 'european_aqi')

  if (usAqi !== null) {
    providerAqi.push({ value: usAqi, type: 'US AQI' })
  }

  if (europeanAqi !== null) {
    providerAqi.push({ value: europeanAqi, type: 'European AQI' })
  }

  if (metrics.length === 0 && providerAqi.length === 0) {
    throw new Error(
      'The provider responded, but no usable air-quality measurements were returned.',
    )
  }

  return {
    category: 'air',
    status: 'available',
    analysis_area: {
      latitude: data.latitude ?? latitude,
      longitude: data.longitude ?? longitude,
    },
    retrieved_at: new Date().toISOString(),
    observation_time:
      typeof data.current.time === 'string'
        ? data.current.time
        : null,
    provider: 'Open-Meteo Air Quality API',
    model: 'CAMS global atmospheric composition forecast',
    approximate_resolution_km: 45,
    metrics,
    provider_aqi: providerAqi,
    methodology:
      'Regional air-quality screening using modelled atmospheric composition data. Values represent model output at the provider-selected grid location, not direct ground-sensor measurements.',
    limitations: [
      'The global atmospheric composition model has an approximate spatial resolution of 45 km.',
      'Modelled values do not establish exact street-level exposure.',
      'Model output may differ from local monitoring stations and actual conditions.',
      'An AQI value is labelled by its provider scale; US AQI and European AQI are not interchangeable.',
      'This regional screening is not a substitute for regulatory monitoring or public-health instructions.',
    ],
    recommendations: [
      'Use local monitoring stations to verify conditions before making site-specific decisions.',
      'Compare multiple observation times before drawing conclusions about persistent pollution.',
      'Prioritise verified local evidence when planning environmental interventions.',
    ],
  }
}

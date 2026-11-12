import { apiFetch } from './api'
import { fetchPopulationEstimate } from './intelligenceService'
export type WeatherRiskLevel = 'minimal' | 'low' | 'moderate' | 'high' | 'severe' | 'extreme'
export type WeatherTargetKey =
  | 'worship'
  | 'mosque'
  | 'school'
  | 'hospital'
  | 'market'
  | 'public'
  | 'community'
  | 'health'
  | 'outdoor'

export type WeatherVulnerableGroup =
  | 'older_adults'
  | 'patients'
  | 'children'
  | 'outdoor_workers'
  | 'outdoor_travellers'

export type WeatherRecommendationCode =
  | 'carry_umbrella'
  | 'rain_watch'
  | 'heavy_rain_safety'
  | 'heat_precautions'
  | 'extreme_heat_safety'
  | 'uv_protection'
  | 'wind_safety'
  | 'cold_precautions'
  | 'check_children_facilities'
  | 'check_health_facilities'
  | 'check_older_adult_facilities'
  | 'adapt_outdoor_activities'
  | 'no_elevated_advisory'

export interface WeatherRecommendation {
  code: WeatherRecommendationCode
  risk_level: WeatherRiskLevel
  precipitation_probability_percent?: number
  precipitation_mm?: number
  facility_count?: number
}

export interface WeatherFacility {
  id: string
  name: string
  type: string
  latitude: number
  longitude: number
  distance_km: number
  source: string
  risk_score: number
  risk_level: WeatherRiskLevel
  vulnerable_groups: WeatherVulnerableGroup[]
}

export interface WeatherAnalysis {
  analysis_area: {
    latitude: number
    longitude: number
    radius_km: number
  }
  retrieved_at: string
  weather: {
    current: {
      temperature_c: number
      feels_like_c: number | null
      humidity_percent: number | null
      precipitation_mm: number
      wind_speed_kmh: number
      uv_index: number
      timestamp: string | null
    }
    risks: { hazard: string; risk_level: WeatherRiskLevel }[]
    forecast: {
      date: string
      temperature_max_c: number
      temperature_min_c: number
      precipitation_mm: number
      precipitation_probability_percent: number
      wind_max_kmh: number
      uv_max: number
      primary_hazard: string
      risk_level: WeatherRiskLevel
    }[]
    primary: { hazard: string; risk_level: WeatherRiskLevel; basis: 'current' | 'forecast' }
  }
  primary_risk: { hazard: string; risk_level: WeatherRiskLevel; basis: 'current' | 'forecast' }
  facilities: WeatherFacility[]
  facility_data_status: 'available' | 'unavailable'
  facility_count: number
  exposed_facility_count: number
  population: {
    status: 'available' | 'unavailable'
    total_population: number | null
    area_km2: number | null
    population_density: number | null
    data_year: number | null
    data_source: string | null
    retrieved_at: string | null
  }
  exposed_groups: WeatherVulnerableGroup[]
  recommendations: WeatherRecommendation[]
  confidence: 'low' | 'medium' | 'high'
  data_sources: string[]
  methodology: string
  limitations: string[]
}

const OPEN_METEO_URL = 'https://api.open-meteo.com/v1/forecast'
const PROVIDER_TIMEOUT_MS = 30_000
const OSM_TIMEOUT_MS = 80_000
const riskLevels: WeatherRiskLevel[] = ['minimal', 'low', 'moderate', 'high', 'severe', 'extreme']
const facilityVulnerability: Record<string, { heat: number; rain: number; cold: number }> = {
  nursing_home: { heat: 1, rain: 0.4, cold: 1 },
  hospital: { heat: 0.9, rain: 0.4, cold: 0.8 },
  clinic: { heat: 0.5, rain: 0.3, cold: 0.3 },
  school: { heat: 0.7, rain: 0.6, cold: 0.6 },
  kindergarten: { heat: 0.85, rain: 0.6, cold: 0.7 },
  market: { heat: 0.6, rain: 0.9, cold: 0.5 },
  playground: { heat: 0.8, rain: 0.8, cold: 0.7 },
  transport: { heat: 0.5, rain: 0.7, cold: 0.6 },
  construction: { heat: 0.8, rain: 1, cold: 0.8 },
  sports_facility: { heat: 0.7, rain: 0.5, cold: 0.4 },
  other: { heat: 0.5, rain: 0.5, cold: 0.5 },
}
const vulnerableGroupsByFacility: Record<string, WeatherVulnerableGroup[]> = {
  hospital: ['patients'],
  clinic: ['patients'],
  nursing_home: ['older_adults'],
  school: ['children'],
  kindergarten: ['children'],
  playground: ['children'],
  sports_facility: ['children'],
  construction: ['outdoor_workers'],
  transport: ['outdoor_travellers'],
}
const targetTags: Record<WeatherTargetKey, [string, string][][]> = {
  worship: [[['amenity', 'place_of_worship']]],
  mosque: [[['amenity', 'place_of_worship'], ['religion', 'muslim']]],
  school: [[['amenity', 'school']], [['amenity', 'kindergarten']]],
  hospital: [
    [['amenity', 'hospital']],
    [['amenity', 'clinic']],
    [['healthcare', 'hospital']],
    [['amenity', 'nursing_home']],
    [['social_facility', 'nursing_home']],
    [['healthcare', 'nursing_home']],
  ],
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

interface ProviderResponse {
  current?: Record<string, number | string | null>
  daily?: Record<string, Array<number | string | null>>
}

interface OSMElement {
  type: string
  id: number
  lat?: number
  lon?: number
  center?: { lat: number; lon: number }
  tags?: Record<string, string>
}

export async function analyzeWeatherVulnerability(
  latitude: number,
  longitude: number,
  radiusKm: number,
  targets: WeatherTargetKey[] = ['hospital', 'health', 'school', 'market'],
): Promise<WeatherAnalysis> {
  const [weatherData, facilitiesResult, populationResult] = await Promise.all([
    fetchWeather(latitude, longitude),
    fetchFacilities(latitude, longitude, radiusKm, targets)
      .then(data => ({ data }))
      .catch(error => ({ error })),
    fetchPopulationEstimate(latitude, longitude, radiusKm)
      .then(data => ({ data }))
      .catch(error => ({ error })),
  ])
  const osmUnavailable = 'error' in facilitiesResult
  const populationUnavailable = 'error' in populationResult
  const populationData = populationUnavailable ? null : populationResult.data
  const osmData = osmUnavailable ? { elements: [] as OSMElement[] } : facilitiesResult.data
  const weather = buildWeather(weatherData)
  const facilities = assessFacilities(
    osmData.elements,
    latitude,
    longitude,
    radiusKm,
    weather.primary,
  )
  const exposed = facilities.filter(facility => severity(facility.risk_level) >= 2).length
  const exposedFacilities = facilities.filter(facility => severity(facility.risk_level) >= 2)
  const facilityCount = facilities.length
  const exposedGroups = [...new Set(exposedFacilities.flatMap(facility => facility.vulnerable_groups))]

  return {
    analysis_area: { latitude, longitude, radius_km: radiusKm },
    retrieved_at: new Date().toISOString(),
    weather,
    primary_risk: weather.primary,
    facilities,
    facility_data_status: osmUnavailable ? 'unavailable' : 'available',
    facility_count: facilityCount,
    exposed_facility_count: exposed,
    population: {
      status: populationData ? 'available' : 'unavailable',
      total_population: populationData?.total_population ?? null,
      area_km2: populationData?.area_km2 ?? null,
      population_density: populationData?.population_density ?? null,
      data_year: populationData?.data_year ?? null,
      data_source: populationData?.data_source ?? null,
      retrieved_at: populationData?.retrieved_at ?? null,
    },
    exposed_groups: exposedGroups,
    recommendations: generateRecommendations(weather, facilities),
    confidence: osmUnavailable || facilityCount === 0 ? 'low' : 'medium',
    data_sources: [
      'Open-Meteo',
      ...(osmUnavailable ? [] : ['OpenStreetMap']),
      ...(populationData ? ['WorldPop Global2 R2025A'] : []),
    ],
    methodology:
      'Weather risk bands and facility vulnerability multipliers are adapted from Module 6. They are screening estimates, not official Nigerian warning thresholds. Confidence describes screening evidence quality, not forecast probability or facility-data completeness.',
    limitations: [
      'Weather observations and forecasts are area-level data and may vary within the selected radius.',
      'Facility locations come from OpenStreetMap; incomplete or outdated coverage is possible.',
      'Facility vulnerability scores are model estimates, not verified impact or operational status.',
      'Rainfall exposure is not a flood map or a confirmed flood event.',
      'Straight-line distance is used; road travel distance and travel time are not available.',
      ...(populationUnavailable
        ? ['WorldPop population estimate could not be retrieved. Population is unavailable, not zero.']
        : ['WorldPop population is a modelled estimate for the full screening area, not a count of people confirmed exposed to the weather hazard. A hazard-footprint overlay is not available.']),
      ...(osmUnavailable
        ? ['OpenStreetMap facility retrieval failed. Weather results are shown without facility analysis; facility exposure is unavailable.']
        : facilityCount === 0
          ? ['OpenStreetMap retrieval succeeded, but no matching mapped facilities were returned in the selected radius. This does not establish that no facilities exist.']
          : []),
    ],
  }
}

async function fetchWeather(latitude: number, longitude: number): Promise<ProviderResponse> {
  const query = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current:
      'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,uv_index',
    daily:
      'temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,weather_code,wind_speed_10m_max,uv_index_max',
    timezone: 'auto',
    forecast_days: '7',
  })
  const response = await fetch(`${OPEN_METEO_URL}?${query}`, {
    signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
  })
  if (!response.ok) throw new Error(`Open-Meteo request failed (${response.status}).`)
  return response.json() as Promise<ProviderResponse>
}

async function fetchFacilities(
  latitude: number,
  longitude: number,
  radiusKm: number,
  targets: WeatherTargetKey[],
) {
  if (!targets.length) return { elements: [] as OSMElement[] }
  const radiusMeters = Math.round(radiusKm * 1000)
  const clauses = [...new Set(targets.flatMap(target =>
    targetTags[target].map(rule => rule.map(([key, value]) => `["${key}"="${value}"]`).join('')),
  ))]
    .map(filters => `nwr(around:${radiusMeters},${latitude},${longitude})${filters};`)
    .join('\n')
  const query = `
    [out:json][timeout:20];
    (${clauses});
    out center tags;
  `
  const data = await apiFetch<{ elements?: OSMElement[] }>('/osm/overpass', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query }),
    signal: AbortSignal.timeout(OSM_TIMEOUT_MS),
  })
  if (!Array.isArray(data.elements)) throw new Error('OpenStreetMap Overpass returned an invalid facility response.')
  return { elements: data.elements }
}

function buildWeather(data: ProviderResponse): WeatherAnalysis['weather'] {
  const current = data.current
  const daily = data.daily
  if (
    !current ||
    !daily ||
    !numberValue(current.temperature_2m) ||
    !numberValue(current.precipitation) ||
    !numberValue(current.wind_speed_10m) ||
    !numberValue(current.uv_index)
  ) {
    throw new Error('Open-Meteo returned incomplete weather data.')
  }

  const currentConditions = {
    temperature_c: current.temperature_2m,
    feels_like_c: numberOrNull(current.apparent_temperature),
    humidity_percent: numberOrNull(current.relative_humidity_2m),
    precipitation_mm: current.precipitation,
    wind_speed_kmh: current.wind_speed_10m,
    uv_index: current.uv_index,
    timestamp: typeof current.time === 'string' ? current.time : null,
  }
  const apparentTemperature = currentConditions.feels_like_c ?? currentConditions.temperature_c
  const risks = weatherRisks(
    currentConditions.temperature_c,
    currentConditions.precipitation_mm,
    currentConditions.wind_speed_kmh,
    currentConditions.uv_index,
    currentConditions.temperature_c,
    apparentTemperature,
    currentConditions.humidity_percent ?? 50,
  )
  const times = daily.time
  const dailyFields = [
    daily.temperature_2m_max,
    daily.temperature_2m_min,
    daily.precipitation_sum,
    daily.precipitation_probability_max,
    daily.wind_speed_10m_max,
    daily.uv_index_max,
  ]
  if (!Array.isArray(times) || dailyFields.some(values => !Array.isArray(values) || values.length < times.length)) {
    throw new Error('Open-Meteo returned an incomplete forecast.')
  }
  const forecast = times.map((date, index) => {
    const maximum = daily.temperature_2m_max![index]
    const minimum = daily.temperature_2m_min![index]
    const rain = daily.precipitation_sum![index]
    const rainChance = daily.precipitation_probability_max![index]
    const wind = daily.wind_speed_10m_max![index]
    const uv = daily.uv_index_max![index]
    if (
      typeof date !== 'string' ||
      !numberValue(maximum) ||
      !numberValue(minimum) ||
      !numberValue(rain) ||
      !numberValue(rainChance) ||
      !numberValue(wind) ||
      !numberValue(uv)
    ) {
      throw new Error('Open-Meteo returned invalid forecast values.')
    }
    const dayRisks = weatherRisks(maximum, rain, wind, uv, minimum)
    const primary = highestRisk(dayRisks)
    return {
      date,
      temperature_max_c: maximum,
      temperature_min_c: minimum,
      precipitation_mm: rain,
      precipitation_probability_percent: rainChance,
      wind_max_kmh: wind,
      uv_max: uv,
      primary_hazard: primary.hazard,
      risk_level: primary.risk_level,
    }
  })

  const primaryCurrent = highestRisk(risks)
  const highestForecast = forecast.reduce<WeatherAnalysis['weather']['forecast'][number] | undefined>(
    (highest, day) =>
      !highest || severity(day.risk_level) > severity(highest.risk_level) ? day : highest,
    undefined,
  )
  const primary =
    highestForecast && severity(highestForecast.risk_level) > severity(primaryCurrent.risk_level)
      ? {
          hazard: highestForecast.primary_hazard,
          risk_level: highestForecast.risk_level,
          basis: 'forecast' as const,
        }
      : { ...primaryCurrent, basis: 'current' as const }

  return { current: currentConditions, risks, forecast, primary }
}

function weatherRisks(
  temperature: number,
  rainfall: number,
  wind: number,
  uv: number,
  minimumTemperature = temperature,
  feelsLike = temperature,
  humidity = 50,
) {
  const heat = calculateHeatIndex(temperature, humidity)
  const coldRiskFromTemperature = coldRisk(minimumTemperature)
  const coldRiskFromFeelsLike = feelsLike < temperature ? coldRisk(feelsLike) : 'minimal'
  return [
    {
      hazard: 'heat',
      risk_level: highestLevel(riskLevel(temperature, [30, 35, 40, 45, 47]), heat >= temperature ? riskLevel(heat, [30, 35, 40, 45, 47]) : 'minimal'),
    },
    { hazard: 'heavy_rain', risk_level: riskLevel(rainfall, [2.5, 15.5, 64.4, 115.5, 204.4]) },
    { hazard: 'strong_wind', risk_level: riskLevel(wind, [20, 40, 60, 90, 120]) },
    { hazard: 'high_uv', risk_level: riskLevel(uv, [3, 6, 8, 11]) },
    { hazard: 'cold', risk_level: highestLevel(coldRiskFromTemperature, coldRiskFromFeelsLike) },
  ]
}

function generateRecommendations(
  weather: WeatherAnalysis['weather'],
  facilities: WeatherFacility[],
): WeatherRecommendation[] {
  const recommendations: WeatherRecommendation[] = []
  const today = weather.forecast[0]
  const rainLevel = highestHazardRisk(weather, 'heavy_rain')
  const heatLevel = highestHazardRisk(weather, 'heat')
  const uvLevel = highestHazardRisk(weather, 'high_uv')
  const windLevel = highestHazardRisk(weather, 'strong_wind')
  const coldLevel = highestHazardRisk(weather, 'cold')

  if (today && (today.precipitation_mm >= 2.5 || today.precipitation_probability_percent >= 30)) {
    recommendations.push({
      code: 'carry_umbrella',
      risk_level: today.risk_level,
      precipitation_probability_percent: today.precipitation_probability_percent,
      precipitation_mm: today.precipitation_mm,
    })
  }
  if (severity(rainLevel) >= 2) {
    recommendations.push({ code: 'rain_watch', risk_level: rainLevel })
  }
  if (severity(rainLevel) >= 3) {
    recommendations.push({ code: 'heavy_rain_safety', risk_level: rainLevel })
  }
  if (severity(heatLevel) >= 2) {
    recommendations.push({
      code: severity(heatLevel) >= 4 ? 'extreme_heat_safety' : 'heat_precautions',
      risk_level: heatLevel,
    })
  }
  if (severity(uvLevel) >= 2) {
    recommendations.push({ code: 'uv_protection', risk_level: uvLevel })
  }
  if (severity(windLevel) >= 3) {
    recommendations.push({ code: 'wind_safety', risk_level: windLevel })
  }
  if (severity(coldLevel) >= 2) {
    recommendations.push({ code: 'cold_precautions', risk_level: coldLevel })
  }
  const highRiskFacilities = facilities.filter(facility => severity(facility.risk_level) >= 3)
  const groupCounts = (group: WeatherVulnerableGroup) =>
    highRiskFacilities.filter(facility => facility.vulnerable_groups.includes(group)).length
  const childrenFacilities = groupCounts('children')
  const healthFacilities = groupCounts('patients')
  const olderAdultFacilities = groupCounts('older_adults')
  const outdoorFacilities = groupCounts('outdoor_workers') + groupCounts('outdoor_travellers')
  if (childrenFacilities > 0) {
    recommendations.push({
      code: 'check_children_facilities',
      risk_level: 'high',
      facility_count: childrenFacilities,
    })
  }
  if (healthFacilities > 0) {
    recommendations.push({
      code: 'check_health_facilities',
      risk_level: 'high',
      facility_count: healthFacilities,
    })
  }
  if (olderAdultFacilities > 0) {
    recommendations.push({
      code: 'check_older_adult_facilities',
      risk_level: 'high',
      facility_count: olderAdultFacilities,
    })
  }
  if (outdoorFacilities > 0) {
    recommendations.push({
      code: 'adapt_outdoor_activities',
      risk_level: 'high',
      facility_count: outdoorFacilities,
    })
  }
  if (!recommendations.length) {
    recommendations.push({ code: 'no_elevated_advisory', risk_level: 'minimal' })
  }
  return recommendations
}

function highestHazardRisk(
  weather: WeatherAnalysis['weather'],
  hazard: string,
): WeatherRiskLevel {
  const currentRisks = weather.risks.filter(risk => risk.hazard === hazard).map(risk => risk.risk_level)
  const forecastRisks = weather.forecast.map(day =>
    weatherRisks(
      day.temperature_max_c,
      day.precipitation_mm,
      day.wind_max_kmh,
      day.uv_max,
      day.temperature_min_c,
    ).find(risk => risk.hazard === hazard)?.risk_level ?? 'minimal',
  )
  return [...currentRisks, ...forecastRisks].reduce(
    (highest, level) => severity(level) > severity(highest) ? level : highest,
    'minimal' as WeatherRiskLevel,
  )
}

function riskLevel(value: number, thresholds: number[]): WeatherRiskLevel {
  return riskLevels[thresholds.filter(threshold => value >= threshold).length]
}

function coldRisk(value: number): WeatherRiskLevel {
  if (value <= -5) return 'extreme'
  if (value <= 0) return 'severe'
  if (value <= 4) return 'high'
  if (value <= 10) return 'moderate'
  if (value <= 15) return 'low'
  return 'minimal'
}

function calculateHeatIndex(temperature: number, humidity: number): number {
  if (temperature < 27) return temperature
  const t = temperature
  const r = humidity
  return (
    -8.784695 +
    1.61139411 * t +
    2.338549 * r -
    0.14611605 * t * r -
    0.012308094 * t * t -
    0.016424828 * r * r +
    0.002211732 * t * t * r +
    0.00072546 * t * r * r -
    0.000003582 * t * t * r * r
  )
}

function highestLevel(left: WeatherRiskLevel, right: WeatherRiskLevel): WeatherRiskLevel {
  return severity(left) >= severity(right) ? left : right
}

function highestRisk(risks: { hazard: string; risk_level: WeatherRiskLevel }[]) {
  return risks.reduce((highest, risk) =>
    severity(risk.risk_level) > severity(highest.risk_level) ? risk : highest,
  )
}

function assessFacilities(
  elements: OSMElement[],
  latitude: number,
  longitude: number,
  radiusKm: number,
  primary: WeatherAnalysis['weather']['primary'],
): WeatherFacility[] {
  const baseScore = severity(primary.risk_level) / 5
  const unique = new Set<string>()
  return elements
    .flatMap(element => {
      const tags = element.tags ?? {}
      const point = element.center ?? element
      if (typeof point.lat !== 'number' || typeof point.lon !== 'number') return []
      const id = `${element.type}:${element.id}`
      if (unique.has(id)) return []
      unique.add(id)
      const distance = haversine(latitude, longitude, point.lat, point.lon)
      if (distance > radiusKm) return []
      const type = facilityType(tags)
      const vulnerability = facilityVulnerability[type] ?? facilityVulnerability.other
      const factor =
        primary.hazard === 'heavy_rain'
          ? vulnerability.rain
          : primary.hazard === 'cold'
            ? vulnerability.cold
            : primary.hazard === 'heat' || primary.hazard === 'high_uv'
              ? vulnerability.heat
          : Math.max(vulnerability.heat, vulnerability.rain, vulnerability.cold)
      const score = Math.round(baseScore * factor * 1000) / 1000
      const groups = vulnerableGroupsByFacility[type] ?? []
      return [{
        id,
        name: tags.name || `Unnamed ${type.replace(/_/g, ' ')}`,
        type,
        latitude: point.lat,
        longitude: point.lon,
        distance_km: Math.round(distance * 100) / 100,
        source: 'OpenStreetMap',
        risk_score: score,
        risk_level: riskLevels[Math.min(5, Math.max(0, [0.15, 0.3, 0.45, 0.6, 0.8].filter(value => score >= value).length))],
        vulnerable_groups: groups,
      }]
    })
    .sort((left, right) => right.risk_score - left.risk_score)
}

function facilityType(tags: Record<string, string>): string {
  if (
    tags.amenity === 'nursing_home' ||
    tags.social_facility === 'nursing_home' ||
    tags.healthcare === 'nursing_home'
  ) return 'nursing_home'
  if (tags.amenity === 'hospital' || tags.healthcare === 'hospital') return 'hospital'
  if (tags.amenity === 'clinic' || tags.healthcare === 'clinic' || tags.amenity === 'doctors') return 'clinic'
  if (tags.amenity === 'kindergarten') return 'kindergarten'
  if (tags.amenity === 'school') return 'school'
  if (tags.amenity === 'marketplace' || tags.shop === 'mall') return 'market'
  if (tags.amenity === 'bus_station' || tags.public_transport === 'station') return 'transport'
  if (tags.amenity === 'place_of_worship') {
    return tags.religion === 'muslim' ? 'mosque' : tags.religion === 'christian' ? 'church' : 'other'
  }
  if (tags.amenity === 'townhall' || tags.amenity === 'government' || tags.building === 'public') return 'public'
  if (tags.amenity === 'community_centre' || tags.amenity === 'social_facility') return 'community'
  if (tags.leisure === 'sports_centre' || tags.leisure === 'stadium' || tags.leisure === 'pitch') return 'sports_facility'
  if (tags.leisure === 'playground') return 'playground'
  if (tags.building === 'construction') return 'construction'
  return 'other'
}

function severity(level: WeatherRiskLevel) {
  return riskLevels.indexOf(level)
}

function numberValue(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function numberOrNull(value: unknown): number | null {
  return numberValue(value) ? value : null
}

function haversine(lat1: number, lon1: number, lat2: number, lon2: number) {
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180
  const deltaLat = toRadians(lat2 - lat1)
  const deltaLon = toRadians(lon2 - lon1)
  const value =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(deltaLon / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value))
}

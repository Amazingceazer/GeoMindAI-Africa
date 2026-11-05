export interface IpLocation {
  latitude: number
  longitude: number
  label: string
}

const IP_GEOLOCATION_URL = 'https://ipapi.co/json/'

export async function locateByIp(): Promise<IpLocation> {
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 10_000)
  try {
    const response = await fetch(IP_GEOLOCATION_URL, { signal: controller.signal })
    if (!response.ok) throw new Error(`IP location service failed (${response.status}).`)
    const data = (await response.json()) as {
      error?: boolean
      reason?: string
      city?: string
      region?: string
      country_name?: string
      latitude?: number
      longitude?: number
    }
    if (
      data.error ||
      typeof data.latitude !== 'number' ||
      typeof data.longitude !== 'number' ||
      !Number.isFinite(data.latitude) ||
      !Number.isFinite(data.longitude) ||
      data.latitude < -90 ||
      data.latitude > 90 ||
      data.longitude < -180 ||
      data.longitude > 180
    ) {
      throw new Error(data.reason || 'The IP location service returned invalid coordinates.')
    }
    const label = [data.city, data.region, data.country_name].filter(Boolean).join(', ')
    return {
      latitude: data.latitude,
      longitude: data.longitude,
      label: label || 'Approximate IP location',
    }
  } finally {
    window.clearTimeout(timeout)
  }
}

export type ReportCategory =
  | 'flooding'
  | 'blocked_drainage'
  | 'erosion'
  | 'pollution'
  | 'damaged_infrastructure'
  | 'other'

export type LocationVisibility = 'private' | 'approximate' | 'exact'

export interface ReportSubmission {
  category: ReportCategory
  description: string
  location: string
  latitude: number | null
  longitude: number | null
  locationVisibility: LocationVisibility
  publicLocation: string
  shareMedia: boolean
  images: File[]
  video: File | null
}

export interface ReportReceipt {
  report_id: string
  status: 'submitted'
  created_at: string
  message: string
  media_count?: number
  notice?: string
}

export interface VerifiedCommunityReport {
  id: string
  category: ReportCategory
  description: string
  location: string
  latitude?: number
  longitude?: number
  location_visibility: LocationVisibility
  created_at: string
  status: 'verified'
  distance_km?: number
  media?: { id: string; media_type: 'image' | 'video'; url: string }[]
}

const API_BASE_URL = (
  import.meta.env.VITE_GEOMINDAI_API_URL || 'http://127.0.0.1:8001'
).replace(/\/$/, '')

async function parseResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let message = `Request failed (${response.status})`

    try {
      const body = await response.json() as { detail?: string }
      if (body.detail) message = body.detail
    } catch {
      // Retain the HTTP status message.
    }

    throw new Error(message)
  }

  return response.json() as Promise<T>
}

export async function submitCommunityReport(
  report: ReportSubmission,
): Promise<ReportReceipt> {
  const body = new FormData()

  body.append('category', report.category)
  body.append('description', report.description)
  body.append('location', report.location)
  body.append('location_visibility', report.locationVisibility)
  body.append('public_location', report.publicLocation)
  body.append('share_media', String(report.shareMedia))

  if (report.latitude !== null && report.longitude !== null) {
    body.append('latitude', String(report.latitude))
    body.append('longitude', String(report.longitude))
  }

  report.images.forEach(file => body.append('images', file))

  if (report.video) {
    body.append('video', report.video)
  }

  const response = await fetch(`${API_BASE_URL}/reports/with-evidence`, {
    method: 'POST',
    headers: { Accept: 'application/json' },
    body,
    signal: AbortSignal.timeout(150000),
  })

  return parseResponse<ReportReceipt>(response)
}

export async function fetchVerifiedCommunityReports(
  latitude: number,
  longitude: number,
  radiusKm: number,
): Promise<{
  evidence_type: 'self_reported'
  reports: VerifiedCommunityReport[]
  count: number
  notice: string
}> {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    radius_km: String(radiusKm),
  })

  const response = await fetch(`${API_BASE_URL}/reports?${params}`, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(15000),
  })

  return parseResponse(response)
}

export type ModuleStatus =
  | 'available'
  | 'partial'
  | 'unavailable'
  | 'error'
  | 'demo'

export type EvidenceType =
  | 'observed'
  | 'modelled'
  | 'estimated'
  | 'contextual'
  | 'sample'
  | 'self_reported'
  | 'unavailable'

export interface ModuleEvidence {
  status: ModuleStatus
  evidence_type: EvidenceType
  provider?: string
  model?: string
  retrieved_at?: string
  spatial_scope?: string
  summary: string
  findings: string[]
  limitations: string[]
  confidence?: 'low' | 'medium' | 'high'
}

export interface UnifiedAssessmentScope {
  location: string
  latitude: number
  longitude: number
  radius_km: number
}

export interface UnifiedAssessmentResponse {
  assessment_id: string
  generated_at: string
  status: 'available' | 'partial' | 'unavailable'
  scope: UnifiedAssessmentScope
  modules: Record<string, ModuleEvidence>
  overall_risk_score: number | null
  overall_risk_level: string | null
  interpretation: string
  guardrails: string[]
}

const API_BASE_URL = (
  import.meta.env.VITE_GEOMINDAI_API_URL || 'http://127.0.0.1:8001'
).replace(/\/$/, '')

export async function createUnifiedAssessment(
  scope: UnifiedAssessmentScope,
  modules: Record<string, ModuleEvidence>,
): Promise<UnifiedAssessmentResponse> {
  const response = await fetch(`${API_BASE_URL}/intelligence/assessments`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ scope, modules }),
    signal: AbortSignal.timeout(20000),
  })

  if (!response.ok) {
    let detail = `Unified assessment request failed (${response.status})`

    try {
      const body = await response.json() as { detail?: string }
      if (body.detail) detail = body.detail
    } catch {
      // Retain the HTTP status message.
    }

    throw new Error(detail)
  }

  return response.json() as Promise<UnifiedAssessmentResponse>
}


export interface PopulationEstimate {
  status: 'available'
  total_population: number
  area_km2: number | null
  population_density: number | null
  data_year: number | null
  data_source: string
  retrieved_at: string
}

export async function fetchPopulationEstimate(
  latitude: number,
  longitude: number,
  radiusKm: number,
): Promise<PopulationEstimate> {
  const response = await fetch(`${API_BASE_URL}/intelligence/population`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      latitude,
      longitude,
      radius_km: radiusKm,
    }),
    signal: AbortSignal.timeout(30000),
  })

  if (!response.ok) {
    throw new Error(`Population estimate unavailable (${response.status}).`)
  }

  return response.json() as Promise<PopulationEstimate>
}

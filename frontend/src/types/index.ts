export type Page = 'landing' | 'experience' | 'dashboard'
export type Risk = 'critical' | 'high' | 'medium' | 'low'
export interface RiskLocation { lat: number; lng: number; label: string; risk: Risk }
export interface FloodSite {
  id: string
  name: string
  type: string
  lat: number
  lng: number
  risk?: Risk
  score?: number
  distance: number
  source: 'OSM' | 'GeoMind sample'
  details?: Record<string, string>
}
export interface ChatMessage { id: number; sender: 'user' | 'bot'; text?: string; source?: string; typing?: boolean }

export type WorkspaceExperience = 'community' | 'professional' | 'organisation'

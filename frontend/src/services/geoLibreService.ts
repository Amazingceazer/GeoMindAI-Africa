import { apiFetch } from './api'

export interface GeoLibreHealth { status: string }
export interface GeoLibreAlgorithm { id: string; name: string; description: string }

export function getGeoLibreHealth() { return apiFetch<GeoLibreHealth>('/health') }
export async function getAlgorithms() { return (await apiFetch<{ algorithms: GeoLibreAlgorithm[] }>('/algorithms')).algorithms }

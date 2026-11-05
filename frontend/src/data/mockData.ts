import type { RiskLocation } from '../types'

export const stats = [
  ['10K+', 'Datasets Analyzed'], ['25K+', 'Reports Generated'], ['50K+', 'Documents Indexed'], ['99.9%', 'Accuracy'],
]
export const riskData: RiskLocation[] = [
  { lat: 9.08, lng: 7.52, label: 'Lugbe · High', risk: 'high' },
  { lat: 9.03, lng: 7.45, label: 'Gwagwalada · High', risk: 'high' },
  { lat: 9.12, lng: 7.48, label: 'Kubwa · High', risk: 'high' },
  { lat: 9.05, lng: 7.42, label: 'Jabi · Medium', risk: 'medium' },
  { lat: 9.02, lng: 7.50, label: 'Lokogoma · Medium', risk: 'medium' },
]
export const knowledgeBase = [
  { keywords: ['flood', 'risk', 'lugbe'], response: '🔍 <strong>Flood Risk in Lugbe:</strong> High (82%)<br />Elevation: 12m · Proximity to river · Heavy rainfall.<br /><strong>Recommendation:</strong> Prioritise drainage infrastructure.' },
  { keywords: ['gwagwalada', 'flood'], response: '🔍 <strong>Gwagwalada:</strong> Flood risk is <span class="text-warning">Medium (54%)</span>.<br />Elevation: 28m · Moderate rainfall.<br /><strong>Recommendation:</strong> Monitor drainage systems.' },
  { keywords: ['land use', 'urban', 'expansion'], response: '📈 <strong>Urban Expansion:</strong> +14% in Kano State (last 6 months).<br />Detected via Landsat time-series analysis.' },
  { keywords: ['elevation', 'terrain'], response: '⛰️ <strong>Elevation Data:</strong> SRTM DEM (30m resolution).<br />Average elevation in Abuja: 45m above sea level.' },
  { keywords: ['population', 'density'], response: '👥 <strong>Population Density:</strong> WorldPop 2025 estimates.<br />Abuja: 1,200 people/km² · Kano: 2,400 people/km².' },
  { keywords: ['school', 'hospital', 'amenity'], response: '🏥 <strong>Proximity Analysis:</strong> Found 7 hospitals within 2km radius.<br />📍 Nearest: Garki Hospital (1.2km).' },
  { keywords: ['report', 'generate'], response: '📄 <strong>Report Generation:</strong> I can generate a PDF report with executive summary, maps, and recommendations. Click "New Report" in the sidebar.' },
]
export const getBotResponse = (query: string) => knowledgeBase.find(item => item.keywords.some(k => query.toLowerCase().includes(k)))?.response ?? "🤔 I'm processing your request. I can help with flood risk, land use, elevation, population, and proximity analysis. Try asking about \"flood risk in Lugbe\" or \"urban expansion\"."

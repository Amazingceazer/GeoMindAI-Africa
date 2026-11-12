import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import * as maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import {
  Activity,
  Building2,
  Check,
  ChevronDown,
  FileUp,
  FolderOpen,
  Home,
  Layers,
  Map as MapIcon,
  MapPin,
  Minus,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { Brand } from '../components/Brand'
import { LanguageSelector } from '../components/LanguageSelector'
import { ThemeToggle } from '../components/ThemeToggle'
import { getGeoLibreHealth } from '../services/geoLibreService'
import { AIChat } from '../components/AIChat'
import {
  analyzeWeatherVulnerability,
  type WeatherAnalysis,
  type WeatherTargetKey,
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
import type {
  AnalysisMode,
  AdditionalAnalysisModules,
  GeoMindContext,
} from '../services/aiService'
import type { Language } from '../i18n'
import type { WorkspaceExperience } from './ExperienceSelectionPage'
import './GeoMindPlannerPage.css'

type PlannerExperience = Exclude<WorkspaceExperience, 'community'>
type PlannerTool = 'select' | 'distance' | 'area' | 'point' | 'line' | 'polygon'
type PlannerCoordinate = [number, number]

type GeoFeature = {
  type: 'Feature'
  geometry: { type: string; coordinates?: unknown } | null
  properties?: Record<string, unknown> | null
}

type GeoFeatureCollection = {
  type: 'FeatureCollection'
  features: GeoFeature[]
}

const BASE_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    'osm-raster': {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution: '© OpenStreetMap contributors',
    },
    'satellite-imagery': {
      type: 'raster',
      tiles: [
        'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2024_3857/default/g/{z}/{y}/{x}.jpg',
      ],
      tileSize: 256,
      maxzoom: 16,
      attribution:
        'Sentinel-2 cloudless 2024 © EOX IT Services GmbH, contains modified Copernicus Sentinel data 2024. CC BY-NC-SA 4.0.',
    },
  },
  layers: [
    {
      id: 'osm-base',
      type: 'raster',
      source: 'osm-raster',
      paint: { 'raster-opacity': 1 },
    },
    {
      id: 'satellite-base',
      type: 'raster',
      source: 'satellite-imagery',
      paint: { 'raster-opacity': 1 },
    },
  ],
}

const copy = {
  en: {
    professional: 'Professional workspace',
    organisation: 'Organisation workspace',
    professionalSub: 'Geospatial analysis and location intelligence',
    organisationSub: 'Institutional planning and programme intelligence',
    workspace: 'WORKSPACE',
    layers: 'Map layers',
    baseMap: 'OpenStreetMap',
    data: 'Your data',
    upload: 'Upload GeoJSON',
    local: 'Files are previewed locally in your browser.',
    noData: 'No dataset loaded',
    remove: 'Remove dataset',
    inspector: 'Location inspector',
    clickMap: 'Select a location on the map to inspect its coordinates.',
    latitude: 'Latitude',
    longitude: 'Longitude',
    processing: 'Processing service',
    checking: 'Checking connection…',
    connected: 'Connected',
    offline: 'Not connected',
    mapReady: 'Map ready',
    loading: 'Loading map…',
    mapError: 'The map could not be initialized.',
    invalid: 'Choose a valid GeoJSON Feature or FeatureCollection.',
    featureCount: 'Features',
    geometry: 'Geometry types',
    home: 'Return home',
    project: 'Current workspace',
    professionalIntro: 'Bring spatial datasets into one workspace and inspect their geographic coverage.',
    organisationIntro: 'Review programme areas and institutional datasets in a shared geospatial workspace.',
    uploadHint: 'Supported format: .geojson or GeoJSON .json',
    noGeometry: 'No geometry summary available',
    close: 'Close',
  },
  ha: {
    professional: 'Wurin aikin ƙwararru',
    organisation: 'Wurin aikin ƙungiya',
    professionalSub: 'Nazarin GIS da bayanan wurare',
    organisationSub: 'Tsare-tsaren cibiyoyi da shirye-shirye',
    workspace: 'WURIN AIKI',
    layers: 'Bayanan taswira',
    baseMap: 'OpenStreetMap',
    data: 'Bayanan ku',
    upload: 'Loda GeoJSON',
    local: 'Ana duba fayil a cikin burauzarku.',
    noData: 'Ba a loda bayanai ba',
    remove: 'Cire bayanai',
    inspector: 'Binciken wuri',
    clickMap: 'Zaɓi wuri a taswira don ganin coordinates.',
    latitude: 'Latitude',
    longitude: 'Longitude',
    processing: 'Sabis ɗin sarrafawa',
    checking: 'Ana duba haɗi…',
    connected: 'An haɗa',
    offline: 'Ba a haɗa ba',
    mapReady: 'Taswira ta shirya',
    loading: 'Ana loda taswira…',
    mapError: 'Ba a iya buɗe taswira ba.',
    invalid: 'Zaɓi ingantaccen GeoJSON Feature ko FeatureCollection.',
    featureCount: 'Adadin bayanai',
    geometry: 'Nau’in geometry',
    home: 'Komawa gida',
    project: 'Wurin aiki na yanzu',
    professionalIntro: 'Loda bayanan GIS don duba wurarensu a taswira.',
    organisationIntro: 'Duba yankunan shirye-shirye da bayanan cibiyoyi a taswira.',
    uploadHint: 'Tsarin da ake tallafawa: .geojson ko .json',
    noGeometry: 'Babu bayanin geometry',
    close: 'Rufe',
  },
  ig: {
    professional: 'Ebe ọrụ ndị ọkachamara',
    organisation: 'Ebe ọrụ nzukọ',
    professionalSub: 'Nyocha GIS na ozi gbasara ebe',
    organisationSub: 'Atụmatụ ụlọ ọrụ na mmemme',
    workspace: 'EBE ỌRỤ',
    layers: 'Akụkụ maapụ',
    baseMap: 'OpenStreetMap',
    data: 'Data gị',
    upload: 'Bulite GeoJSON',
    local: 'A na-ele faịlụ anya n’ime ihe nchọgharị gị.',
    noData: 'Enweghị data ebugoro',
    remove: 'Wepụ data',
    inspector: 'Nyocha ebe',
    clickMap: 'Họrọ ebe na maapụ ka ị hụ coordinates ya.',
    latitude: 'Latitude',
    longitude: 'Longitude',
    processing: 'Ọrụ nhazi data',
    checking: 'Na-enyocha njikọ…',
    connected: 'Ejikọrọ',
    offline: 'Ejikọtaghị',
    mapReady: 'Maapụ dị njikere',
    loading: 'Na-ebu maapụ…',
    mapError: 'Enweghị ike imepe maapụ.',
    invalid: 'Họrọ GeoJSON Feature ma ọ bụ FeatureCollection ziri ezi.',
    featureCount: 'Ọnụọgụ features',
    geometry: 'Ụdị geometry',
    home: 'Laghachi n’ụlọ',
    project: 'Ebe ọrụ ugbu a',
    professionalIntro: 'Tinye data GIS ma nyochaa ebe ha dị na maapụ.',
    organisationIntro: 'Nyochaa mpaghara mmemme na data ụlọ ọrụ na maapụ.',
    uploadHint: 'Ụdị akwadoro: .geojson ma ọ bụ .json',
    noGeometry: 'Enweghị nkọwa geometry',
    close: 'Mechie',
  },
  yo: {
    professional: 'Ibi iṣẹ́ amọ̀ṣẹ́',
    organisation: 'Ibi iṣẹ́ àjọ',
    professionalSub: 'Ìṣàyẹ̀wò GIS àti ìmọ̀ nípa ibi',
    organisationSub: 'Ìṣètò ilé-iṣẹ́ àti àwọn ètò',
    workspace: 'IBI IṢẸ́',
    layers: 'Àwọn àfikún máàpù',
    baseMap: 'OpenStreetMap',
    data: 'Data rẹ',
    upload: 'Gbé GeoJSON wọlé',
    local: 'A ń wo fáìlì náà nínú browser rẹ.',
    noData: 'Kò sí data tí a gbé wọlé',
    remove: 'Yọ data kúrò',
    inspector: 'Ṣàyẹ̀wò ibi',
    clickMap: 'Yan ibi kan lórí máàpù láti rí coordinates rẹ̀.',
    latitude: 'Latitude',
    longitude: 'Longitude',
    processing: 'Iṣẹ́ ìṣètò data',
    checking: 'A ń ṣàyẹ̀wò ìsopọ̀…',
    connected: 'Ó ti sopọ̀',
    offline: 'Kò sopọ̀',
    mapReady: 'Máàpù ti ṣetán',
    loading: 'A ń gbé máàpù wọlé…',
    mapError: 'A kò lè ṣí máàpù náà.',
    invalid: 'Yan GeoJSON Feature tàbí FeatureCollection tó péye.',
    featureCount: 'Iye features',
    geometry: 'Irú geometry',
    home: 'Padà sílé',
    project: 'Ibi iṣẹ́ lọ́wọ́lọ́wọ́',
    professionalIntro: 'Gbé data GIS wọlé kí o sì ṣàyẹ̀wò ibi tí ó wà lórí máàpù.',
    organisationIntro: 'Ṣàyẹ̀wò àwọn agbègbè ètò àti data ilé-iṣẹ́ lórí máàpù.',
    uploadHint: 'Irú fáìlì: .geojson tàbí .json',
    noGeometry: 'Kò sí àlàyé geometry',
    close: 'Pade',
  },
  pcm: {
    professional: 'Professional workspace',
    organisation: 'Organisation workspace',
    professionalSub: 'GIS analysis and location intelligence',
    organisationSub: 'Institutional planning and programme intelligence',
    workspace: 'WORKSPACE',
    layers: 'Map layers',
    baseMap: 'OpenStreetMap',
    data: 'Your data',
    upload: 'Upload GeoJSON',
    local: 'Your file dey preview inside your browser.',
    noData: 'No dataset don load',
    remove: 'Remove dataset',
    inspector: 'Location inspector',
    clickMap: 'Click one place for map to see the coordinates.',
    latitude: 'Latitude',
    longitude: 'Longitude',
    processing: 'Processing service',
    checking: 'Dey check connection…',
    connected: 'Connected',
    offline: 'No connection',
    mapReady: 'Map don ready',
    loading: 'Dey load map…',
    mapError: 'Map no fit start.',
    invalid: 'Choose correct GeoJSON Feature or FeatureCollection.',
    featureCount: 'Features',
    geometry: 'Geometry types',
    home: 'Go back home',
    project: 'Current workspace',
    professionalIntro: 'Bring GIS data enter one workspace and check where e dey.',
    organisationIntro: 'Check programme areas and organisation data for one GIS workspace.',
    uploadHint: 'Supported file: .geojson or GeoJSON .json',
    noGeometry: 'No geometry summary',
    close: 'Close',
  },
}

function normalizeGeoJSON(value: unknown): GeoFeatureCollection | null {
  if (!value || typeof value !== 'object') return null
  const item = value as Record<string, unknown>

  if (item.type === 'FeatureCollection' && Array.isArray(item.features)) {
    const valid = item.features.every(feature => {
      if (!feature || typeof feature !== 'object') return false
      const candidate = feature as Record<string, unknown>
      return candidate.type === 'Feature' &&
        (candidate.geometry === null ||
          (typeof candidate.geometry === 'object' && candidate.geometry !== null))
    })
    return valid ? item as unknown as GeoFeatureCollection : null
  }

  if (item.type === 'Feature' && item.geometry &&
      typeof item.geometry === 'object') {
    return {
      type: 'FeatureCollection',
      features: [item as unknown as GeoFeature],
    }
  }

  return null
}

function getGeometrySummary(data: GeoFeatureCollection): string {
  const counts = new Map<string, number>()
  for (const feature of data.features) {
    const type = feature.geometry?.type ?? 'No geometry'
    counts.set(type, (counts.get(type) ?? 0) + 1)
  }
  return [...counts.entries()]
    .map(([type, count]) => `${type}: ${count}`)
    .join(' · ')
}

function distanceKm(points: PlannerCoordinate[]): number {
  const radius = 6371
  let total = 0

  for (let i = 1; i < points.length; i += 1) {
    const [lat1, lon1] = points[i - 1]
    const [lat2, lon2] = points[i]
    const toRad = (value: number) => value * Math.PI / 180
    const dLat = toRad(lat2 - lat1)
    const dLon = toRad(lon2 - lon1)
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) ** 2

    total += 2 * radius * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  }

  return total
}

function areaSqKm(points: PlannerCoordinate[]): number {
  if (points.length < 3) return 0

  const radius = 6371
  const toRad = (value: number) => value * Math.PI / 180
  let total = 0

  for (let i = 0; i < points.length; i += 1) {
    const current = points[i]
    const next = points[(i + 1) % points.length]
    total +=
      toRad(next[1] - current[1]) *
      (2 + Math.sin(toRad(current[0])) + Math.sin(toRad(next[0])))
  }

  return Math.abs(total * radius * radius / 2)
}

export function GeoMindPlannerPage({
  experience,
  onExperienceChange,
  onHome,
  theme,
  onToggleTheme,
  language,
  onLanguageChange,
}: {
  experience: PlannerExperience
  onExperienceChange: (experience: WorkspaceExperience) => void
  onHome: () => void
  theme: 'dark' | 'light'
  onToggleTheme: () => void
  language: Language
  onLanguageChange: (language: Language) => void
}) {
  const t = copy[language] ?? copy.en
  const mapContainer = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  const [mapReady, setMapReady] = useState(false)
  const [mapError, setMapError] = useState('')
  const [baseMapVisible, setBaseMapVisible] = useState(true)
  const [selectedCoordinate, setSelectedCoordinate] =
    useState<[number, number] | null>(null)
  const [datasetName, setDatasetName] = useState('')
  const [featureCount, setFeatureCount] = useState(0)
  const [geometrySummary, setGeometrySummary] = useState('')
  const [uploadError, setUploadError] = useState('')
  const [processingStatus, setProcessingStatus] =
    useState<'checking' | 'connected' | 'offline'>('checking')

  const [activeTool, setActiveTool] = useState<PlannerTool>('select')
  const activeToolRef = useRef<PlannerTool>('select')
  const [draftCoordinates, setDraftCoordinates] = useState<PlannerCoordinate[]>([])
  const draftCoordinatesRef = useRef<PlannerCoordinate[]>([])
  const [sketches, setSketches] = useState<GeoFeature[]>([])
  const [measurement, setMeasurement] = useState('')
  const [is3D, setIs3D] = useState(true)
  const [terrainEnabled, setTerrainEnabled] = useState(true)
  const [buildingsVisible, setBuildingsVisible] = useState(true)
  const [satelliteVisible, setSatelliteVisible] = useState(true)
  const [chatOpen, setChatOpen] = useState(false)

  const isOrganisation = experience === 'organisation'

  useEffect(() => {
    if (!mapContainer.current) return

    const map = new maplibregl.Map({
      container: mapContainer.current,
      style: BASE_STYLE,
      center: [8.6753, 9.082],
      zoom: isOrganisation ? 5.7 : 5.2,
      pitch: 52,
      bearing: -15,
      minZoom: 2,
      maxZoom: 20,
    })

    mapRef.current = map
    map.addControl(new maplibregl.NavigationControl(), 'top-right')
    map.addControl(new maplibregl.ScaleControl({ maxWidth: 120 }), 'bottom-left')

    map.on('load', () => {
      setMapReady(true)

      map.addSource('terrain-dem', {
        type: 'raster-dem',
        tiles: [
          'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',
        ],
        tileSize: 256,
        maxzoom: 15,
        encoding: 'terrarium',
        attribution: 'Terrain data © AWS Terrain Tiles',
      })

      map.setTerrain({
        source: 'terrain-dem',
        exaggeration: 1.35,
      })

      map.addSource('openfreemap', {
        type: 'vector',
        url: 'https://tiles.openfreemap.org/planet',
      })

      map.addLayer({
        id: 'planner-3d-buildings',
        source: 'openfreemap',
        'source-layer': 'building',
        type: 'fill-extrusion',
        minzoom: 15,
        filter: ['!=', ['get', 'hide_3d'], true],
        paint: {
          'fill-extrusion-color': [
            'interpolate',
            ['linear'],
            ['coalesce', ['get', 'render_height'], 0],
            0, '#b8c5ca',
            30, '#d3c5a8',
            100, '#9baebd',
          ],
          'fill-extrusion-height': [
            'interpolate',
            ['linear'],
            ['zoom'],
            15, 0,
            16, ['coalesce', ['get', 'render_height'], 0],
          ],
          'fill-extrusion-base': [
            'coalesce',
            ['get', 'render_min_height'],
            0,
          ],
          'fill-extrusion-opacity': 0.9,
        },
      })

      map.addSource('planner-sketches', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: [],
        },
      })

      map.addLayer({
        id: 'planner-sketch-fill',
        type: 'fill',
        source: 'planner-sketches',
        filter: ['in', '$type', 'Polygon', 'MultiPolygon'],
        paint: {
          'fill-color': '#55b9a8',
          'fill-opacity': 0.2,
          'fill-outline-color': '#168e80',
        },
      })

      map.addLayer({
        id: 'planner-sketch-line',
        type: 'line',
        source: 'planner-sketches',
        filter: ['in', '$type', 'LineString', 'MultiLineString'],
        paint: {
          'line-color': '#e3a64b',
          'line-width': 3,
        },
      })

      map.addLayer({
        id: 'planner-sketch-points',
        type: 'circle',
        source: 'planner-sketches',
        filter: ['in', '$type', 'Point', 'MultiPoint'],
        paint: {
          'circle-radius': 6,
          'circle-color': '#e3a64b',
          'circle-stroke-color': '#ffffff',
          'circle-stroke-width': 2,
        },
      })
    })

    map.on('click', (event: maplibregl.MapMouseEvent) => {
      const coordinate: PlannerCoordinate = [
        Number(event.lngLat.lat.toFixed(6)),
        Number(event.lngLat.lng.toFixed(6)),
      ]

      const tool = activeToolRef.current

      if (tool === 'select') {
        setSelectedCoordinate(coordinate)
        return
      }

      if (tool === 'point') {
        setSketches(current => [
          ...current,
          {
            type: 'Feature',
            geometry: {
              type: 'Point',
              coordinates: [coordinate[1], coordinate[0]],
            },
            properties: { tool: 'point' },
          },
        ])
        return
      }

      const next = [...draftCoordinatesRef.current, coordinate]
      draftCoordinatesRef.current = next
      setDraftCoordinates(next)
    })

    return () => {
      map.remove()
      mapRef.current = null
      setMapReady(false)
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapReady || !map.getLayer('osm-base')) return
    map.setLayoutProperty(
      'osm-base',
      'visibility',
      baseMapVisible ? 'visible' : 'none',
    )
  }, [baseMapVisible, mapReady])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapReady) return

    const features: GeoFeature[] = [...sketches]

    if (draftCoordinates.length) {
      let geometry: GeoFeature['geometry']

      if (
        (activeTool === 'area' || activeTool === 'polygon') &&
        draftCoordinates.length >= 3
      ) {
        const ring = [
          ...draftCoordinates,
          draftCoordinates[0],
        ].map(([lat, lng]) => [lng, lat])

        geometry = { type: 'Polygon', coordinates: [ring] }
      } else if (draftCoordinates.length >= 2) {
        geometry = {
          type: 'LineString',
          coordinates: draftCoordinates.map(([lat, lng]) => [lng, lat]),
        }
      } else {
        const [lat, lng] = draftCoordinates[0]
        geometry = { type: 'Point', coordinates: [lng, lat] }
      }

      features.push({
        type: 'Feature',
        geometry,
        properties: { temporary: true },
      })
    }

    const source = map.getSource('planner-sketches') as
      | maplibregl.GeoJSONSource
      | undefined

    source?.setData({
      type: 'FeatureCollection',
      features,
    } as never)
  }, [sketches, draftCoordinates, activeTool, mapReady])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapReady || !map.getLayer('satellite-base')) return

    map.setLayoutProperty(
      'satellite-base',
      'visibility',
      satelliteVisible ? 'visible' : 'none',
    )
  }, [satelliteVisible, mapReady])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapReady) return

    map.setTerrain(
      terrainEnabled
        ? { source: 'terrain-dem', exaggeration: 1.35 }
        : null,
    )
  }, [terrainEnabled, mapReady])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapReady || !map.getLayer('planner-3d-buildings')) return

    map.setLayoutProperty(
      'planner-3d-buildings',
      'visibility',
      buildingsVisible ? 'visible' : 'none',
    )
  }, [buildingsVisible, mapReady])

  useEffect(() => {
    let active = true

    getGeoLibreHealth()
      .then(result => {
        if (active) {
          setProcessingStatus(
            result.status?.toLowerCase() === 'ok' ||
            result.status?.toLowerCase() === 'healthy'
              ? 'connected'
              : 'offline',
          )
        }
      })
      .catch(() => {
        if (active) setProcessingStatus('offline')
      })

    return () => {
      active = false
    }
  }, [])

  const removeDataset = () => {
    const map = mapRef.current
    if (map) {
      for (const layer of [
        'uploaded-data-fill',
        'uploaded-data-line',
        'uploaded-data-points',
      ]) {
        if (map.getLayer(layer)) map.removeLayer(layer)
      }
      if (map.getSource('uploaded-data')) map.removeSource('uploaded-data')
    }

    setDatasetName('')
    setFeatureCount(0)
    setGeometrySummary('')
    setUploadError('')
    if (fileInput.current) fileInput.current.value = ''
  }

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setUploadError('')

    try {
      const parsed: unknown = JSON.parse(await file.text())
      const collection = normalizeGeoJSON(parsed)

      if (!collection) {
        throw new Error(t.invalid)
      }

      const map = mapRef.current
      if (!map || !mapReady || !map.isStyleLoaded()) {
        throw new Error(t.loading)
      }

      removeDataset()

      map.addSource('uploaded-data', {
        type: 'geojson',
        data: collection as never,
      })

      map.addLayer({
        id: 'uploaded-data-fill',
        type: 'fill',
        source: 'uploaded-data',
        filter: ['in', '$type', 'Polygon', 'MultiPolygon'],
        paint: {
          'fill-color': '#2f9d8f',
          'fill-opacity': 0.22,
          'fill-outline-color': '#2f9d8f',
        },
      })

      map.addLayer({
        id: 'uploaded-data-line',
        type: 'line',
        source: 'uploaded-data',
        filter: ['in', '$type', 'LineString', 'MultiLineString'],
        paint: {
          'line-color': '#e3a64b',
          'line-width': 2.5,
        },
      })

      map.addLayer({
        id: 'uploaded-data-points',
        type: 'circle',
        source: 'uploaded-data',
        filter: ['in', '$type', 'Point', 'MultiPoint'],
        paint: {
          'circle-radius': 6,
          'circle-color': '#e3a64b',
          'circle-stroke-color': '#ffffff',
          'circle-stroke-width': 1.5,
        },
      })

      setDatasetName(file.name)
      setFeatureCount(collection.features.length)
      setGeometrySummary(getGeometrySummary(collection))
    } catch (error) {
      setUploadError(
        error instanceof Error ? error.message : t.invalid,
      )
    }
  }

  const chooseTool = (tool: PlannerTool) => {
    activeToolRef.current = tool
    draftCoordinatesRef.current = []
    setActiveTool(tool)
    setDraftCoordinates([])
    setMeasurement('')
  }

  const finishDrawing = () => {
    const points = draftCoordinatesRef.current
    const tool = activeToolRef.current

    if (points.length < 2) return
    if ((tool === 'area' || tool === 'polygon') && points.length < 3) return

    let geometry: GeoFeature['geometry']

    if (tool === 'area' || tool === 'polygon') {
      const ring = [
        ...points,
        points[0],
      ].map(([lat, lng]) => [lng, lat])

      geometry = { type: 'Polygon', coordinates: [ring] }
      setMeasurement(`Area: ${areaSqKm(points).toFixed(3)} km²`)
    } else {
      geometry = {
        type: 'LineString',
        coordinates: points.map(([lat, lng]) => [lng, lat]),
      }

      if (tool === 'distance') {
        setMeasurement(`Distance: ${distanceKm(points).toFixed(3)} km`)
      }
    }

    setSketches(current => [
      ...current,
      {
        type: 'Feature',
        geometry,
        properties: { tool },
      },
    ])

    draftCoordinatesRef.current = []
    setDraftCoordinates([])
    activeToolRef.current = 'select'
    setActiveTool('select')
  }

  const clearSketches = () => {
    setSketches([])
    draftCoordinatesRef.current = []
    setDraftCoordinates([])
    setMeasurement('')
  }

  const exportSketches = () => {
    if (!sketches.length) return

    const collection: GeoFeatureCollection = {
      type: 'FeatureCollection',
      features: sketches,
    }

    const blob = new Blob(
      [JSON.stringify(collection, null, 2)],
      { type: 'application/geo+json' },
    )
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'geomind-planner-sketches.geojson'
    anchor.click()
    URL.revokeObjectURL(url)
  }

  const toggle3D = () => {
    const map = mapRef.current
    if (!map) return

    const next = !is3D
    map.easeTo({
      pitch: next ? 55 : 0,
      bearing: next ? -18 : 0,
      duration: 500,
    })
    setIs3D(next)
  }

  const runPlannerAnalysis = async (
    modes: AnalysisMode[],
    requestedPlace?: string,
    requestedRadius?: number,
    requestedCategory?: PollutionCategory,
    requestedModules?: AdditionalAnalysisModules,
  ): Promise<GeoMindContext> => {
    const coordinates = selectedCoordinate ?? [9.082, 8.6753]
    const location = requestedPlace ||
      (selectedCoordinate ? 'Selected map location' : 'Nigeria')
    const radiusKm = requestedRadius ?? 10

    let weatherAnalysis: WeatherAnalysis | undefined
    let pollutionAnalysis: PollutionAnalysis | undefined
    let selectedCategory: PollutionCategory | undefined

    const modules: Record<string, ModuleEvidence> = {}

    const unavailable = (name: string, reason: string): ModuleEvidence => ({
      status: 'unavailable',
      evidence_type: 'unavailable',
      summary: reason,
      findings: [],
      limitations: [
        'This analysis has not been retrieved by the Professional workspace.',
        'Unavailable information must not be interpreted as zero risk or absence of incidents.',
      ],
    })

    for (const mode of modes) {
      if (mode === 'weather') {
        try {
          weatherAnalysis = await analyzeWeatherVulnerability(
            coordinates[0],
            coordinates[1],
            radiusKm,
            ['hospital', 'health', 'school', 'market'] as WeatherTargetKey[],
          )

          modules.weather = {
            status: weatherAnalysis.facility_data_status === 'unavailable'
              ? 'partial'
              : 'available',
            evidence_type: 'modelled',
            provider: weatherAnalysis.data_sources.join(', '),
            retrieved_at: weatherAnalysis.retrieved_at,
            spatial_scope: `${radiusKm} km screening radius`,
            summary:
              `Primary weather risk: ${weatherAnalysis.primary_risk.hazard} ` +
              `(${weatherAnalysis.primary_risk.risk_level}).`,
            findings: [
              `Risk basis: ${weatherAnalysis.primary_risk.basis}`,
              `Weather confidence: ${weatherAnalysis.confidence}`,
              `Mapped facilities: ${weatherAnalysis.facility_count}`,
            ],
            limitations: [
              ...weatherAnalysis.limitations,
              'Weather screening is not a flood hazard map.',
              'Modelled population estimates are not verified population counts.',
            ],
            confidence: weatherAnalysis.confidence,
          }
        } catch (error) {
          modules.weather = {
            ...unavailable(
              'weather',
              'Weather analysis could not retrieve usable evidence.',
            ),
            status: 'error',
            limitations: [
              error instanceof Error ? error.message : 'Weather provider unavailable.',
              'No usable weather evidence was returned.',
            ],
          }
        }
      }

      if (mode === 'pollution') {
        selectedCategory = requestedCategory ?? 'air'

        try {
          pollutionAnalysis = await analyzePollution(
            selectedCategory,
            coordinates[0],
            coordinates[1],
          )

          modules.pollution = {
            status: pollutionAnalysis.status === 'available'
              ? 'available'
              : 'unavailable',
            evidence_type: pollutionAnalysis.status === 'available'
              ? 'modelled'
              : 'unavailable',
            provider: pollutionAnalysis.provider,
            model: pollutionAnalysis.model ?? undefined,
            retrieved_at: pollutionAnalysis.retrieved_at,
            summary: pollutionAnalysis.methodology,
            findings: pollutionAnalysis.metrics.map(metric =>
              `${metric.label}: ${metric.value} ${metric.unit}`,
            ),
            limitations: pollutionAnalysis.limitations,
          }
        } catch (error) {
          modules.pollution = {
            ...unavailable(
              'pollution',
              'Pollution analysis could not retrieve usable evidence.',
            ),
            status: 'error',
            limitations: [
              error instanceof Error ? error.message : 'Pollution provider unavailable.',
            ],
          }
        }
      }

      if (mode === 'flood') {
        modules.flood = unavailable(
          'flood',
          'Flood hazard retrieval is not yet connected to the Professional workspace.',
        )
      }

      if (mode === 'healthcare') {
        modules.healthcare = unavailable(
          'healthcare',
          'Healthcare facility screening is not yet connected to the Professional workspace.',
        )
      }
    }

    if (requestedModules?.agriculture && !weatherAnalysis) {
      try {
        weatherAnalysis = await analyzeWeatherVulnerability(
          coordinates[0],
          coordinates[1],
          radiusKm,
        )
        modules.agriculture = {
          status: 'partial',
          evidence_type: 'contextual',
          provider: weatherAnalysis.data_sources.join(', '),
          retrieved_at: weatherAnalysis.retrieved_at,
          summary:
            `Farm planning context includes weather screening. ` +
            `Primary risk: ${weatherAnalysis.primary_risk.hazard}.`,
          findings: [
            `Weather risk basis: ${weatherAnalysis.primary_risk.basis}`,
          ],
          limitations: [
            'No soil sampling, crop suitability assessment or yield forecast was performed.',
            'No live crop prices or confirmed buyer demand were retrieved.',
          ],
          confidence: weatherAnalysis.confidence,
        }
      } catch {
        modules.agriculture = unavailable(
          'agriculture',
          'Weather context for farm planning could not be retrieved.',
        )
      }
    }

    if (requestedModules?.communityPreparedness) {
      modules.community = unavailable(
        'community',
        'Community preparedness records have not been connected to this workspace.',
      )
    }

    if (requestedModules?.communityReports) {
      modules.community_reports = unavailable(
        'community reports',
        'Verified community report retrieval has not been connected to this workspace.',
      )
    }

    let unifiedAssessment
    let unifiedAssessmentError: string | undefined

    if (Object.keys(modules).length) {
      try {
        unifiedAssessment = await createUnifiedAssessment(
          {
            location,
            latitude: coordinates[0],
            longitude: coordinates[1],
            radius_km: radiusKm,
          },
          modules,
        )
      } catch (error) {
        unifiedAssessmentError = error instanceof Error
          ? error.message
          : 'Unified assessment service unavailable.'
      }
    }

    return {
      location,
      latitude: coordinates[0],
      longitude: coordinates[1],
      radiusKm,
      weatherAnalysis,
      pollutionAnalysis,
      pollutionCategory: selectedCategory,
      mapFeatures: [],
      mapDataSource: 'sample',
      assessmentModules: Object.keys(modules),
      unifiedAssessment,
      unifiedAssessmentError,
    }
  }

  const zoomIn = () => {
    const map = mapRef.current
    if (map) map.zoomIn({ duration: 250 })
  }

  const zoomOut = () => {
    const map = mapRef.current
    if (map) map.zoomOut({ duration: 250 })
  }

  const resetMap = () => {
    mapRef.current?.flyTo({
      center: [8.6753, 9.082],
      zoom: isOrganisation ? 5.7 : 5.2,
      pitch: 0,
      bearing: 0,
      duration: 500,
    })
    setIs3D(false)
  }

  return (
    <main className="geo-planner">
      <header className="gp-topbar">
        <div className="gp-brand">
          <Brand compact onClick={onHome} />
          <span className="gp-divider" />
          <div className="gp-workspace-name">
            <span>{t.workspace}</span>
            <strong>{isOrganisation ? t.organisation : t.professional}</strong>
          </div>
        </div>

        <div className="gp-topbar-actions">
          <div className="gp-experience-switch" aria-label="Planner configuration">
            <button
              type="button"
              className={!isOrganisation ? 'active' : ''}
              aria-pressed={!isOrganisation}
              onClick={() => onExperienceChange('professional')}
            >
              Professional
            </button>
            <button
              type="button"
              className={isOrganisation ? 'active' : ''}
              aria-pressed={isOrganisation}
              onClick={() => onExperienceChange('organisation')}
            >
              Organisation
            </button>
          </div>
          <LanguageSelector language={language} onChange={onLanguageChange} />
          <ThemeToggle theme={theme} onToggle={onToggleTheme} language={language} />
          <button className="gp-home-button" type="button" onClick={onHome} title={t.home}>
            <Home size={17} />
            <span>{t.home}</span>
          </button>
        </div>
      </header>

      <div className="gp-layout">
        <aside className="gp-sidebar">
          <div className="gp-sidebar-heading">
            <div className="gp-section-icon"><FolderOpen size={17} /></div>
            <div>
              <span>{t.project}</span>
              <strong>{isOrganisation ? 'Institutional planning' : 'Spatial analysis'}</strong>
            </div>
          </div>

          <p className="gp-intro">
            {isOrganisation ? t.organisationSub : t.professionalSub}
          </p>

          <section className="gp-panel">
            <div className="gp-panel-title">
              <Layers size={16} />
              <h2>{t.layers}</h2>
            </div>
            <label className="gp-layer-row">
              <span className="gp-layer-swatch gp-swatch-base" />
              <span>{t.baseMap}</span>
              <input
                type="checkbox"
                checked={baseMapVisible}
                onChange={event => setBaseMapVisible(event.target.checked)}
              />
            </label>
            {datasetName ? (
              <div className="gp-layer-row gp-dataset-row">
                <span className="gp-layer-swatch gp-swatch-data" />
                <span className="gp-layer-name" title={datasetName}>{datasetName}</span>
                <button
                  type="button"
                  onClick={removeDataset}
                  title={t.remove}
                  aria-label={t.remove}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ) : (
              <p className="gp-empty-layer">No analysis layers loaded yet.</p>
            )}
          </section>

          <section className="gp-panel">
            <div className="gp-panel-title">
              <FileUp size={16} />
              <h2>{t.data}</h2>
            </div>
            <button
              className="gp-upload-button"
              type="button"
              onClick={() => fileInput.current?.click()}
            >
              <Upload size={16} />
              {t.upload}
            </button>
            <input
              ref={fileInput}
              className="gp-file-input"
              type="file"
              accept=".geojson,.json,application/geo+json,application/json"
              onChange={handleFileChange}
            />
            <p className="gp-upload-hint">{t.uploadHint}</p>
            <p className="gp-local-note">{t.local}</p>

            {uploadError && (
              <p className="gp-error" role="alert">{uploadError}</p>
            )}

            {datasetName && (
              <div className="gp-dataset-summary">
                <div className="gp-dataset-success">
                  <Check size={15} />
                  <strong>{datasetName}</strong>
                </div>
                <div className="gp-stat">
                  <span>{t.featureCount}</span>
                  <strong>{featureCount.toLocaleString()}</strong>
                </div>
                <div className="gp-stat gp-stat-vertical">
                  <span>{t.geometry}</span>
                  <strong>{geometrySummary || t.noGeometry}</strong>
                </div>
              </div>
            )}
          </section>

          <div className="gp-processing-card">
            <div className="gp-processing-heading">
              <Activity size={16} />
              <strong>{t.processing}</strong>
            </div>
            <div className="gp-processing-status">
              <span className={`gp-status-dot ${processingStatus}`} />
              {processingStatus === 'checking'
                ? t.checking
                : processingStatus === 'connected'
                  ? t.connected
                  : t.offline}
            </div>
            <p>GeoLibre service · localhost:8765</p>
          </div>
        </aside>

        <section className="gp-map-section" aria-label="GIS map workspace">
          <div className="gp-map-heading">
            <div>
              <span className="gp-map-kicker">GEOMINDPLANNER</span>
              <h1>{isOrganisation ? t.organisation : t.professional}</h1>
              <p>
                {isOrganisation ? t.organisationIntro : t.professionalIntro}
              </p>
            </div>
            <div className="gp-map-status">
              <span className={`gp-status-dot ${mapReady ? 'connected' : 'checking'}`} />
              {mapReady ? t.mapReady : t.loading}
            </div>
          </div>

          <div className="gp-tools-toolbar">
            <div className="gp-tools-buttons">
              {([
                ['select', 'Select'],
                ['distance', 'Distance'],
                ['area', 'Area'],
                ['point', 'Point'],
                ['line', 'Line'],
                ['polygon', 'Polygon'],
              ] as [PlannerTool, string][]).map(([tool, label]) => (
                <button
                  key={tool}
                  type="button"
                  className={activeTool === tool ? 'active' : ''}
                  aria-pressed={activeTool === tool}
                  onClick={() => chooseTool(tool)}
                >
                  {label}
                </button>
              ))}
              <button
                type="button"
                onClick={finishDrawing}
                disabled={
                  draftCoordinates.length <
                  (activeTool === 'area' || activeTool === 'polygon' ? 3 : 2)
                }
              >
                Finish
              </button>
              <button type="button" onClick={clearSketches}>
                Clear
              </button>
              <button type="button" onClick={exportSketches} disabled={!sketches.length}>
                Export GeoJSON
              </button>
              <button type="button" onClick={toggle3D}>
                {is3D ? '2D view' : '3D perspective'}
              </button>
              <button
                type="button"
                className={satelliteVisible ? 'active' : ''}
                aria-pressed={satelliteVisible}
                onClick={() => setSatelliteVisible(value => !value)}
              >
                Satellite
              </button>
              <button
                type="button"
                className={terrainEnabled ? 'active' : ''}
                aria-pressed={terrainEnabled}
                onClick={() => setTerrainEnabled(value => !value)}
              >
                3D terrain
              </button>
              <button
                type="button"
                className={buildingsVisible ? 'active' : ''}
                aria-pressed={buildingsVisible}
                onClick={() => setBuildingsVisible(value => !value)}
              >
                3D buildings
              </button>
            </div>
            <span className="gp-tool-feedback">
              {measurement ||
                (activeTool === 'select'
                  ? 'Select a feature or map location'
                  : `Active tool: ${activeTool} · Click the map to add vertices`)}
            </span>
          </div>

          <div className="gp-map-frame">
            <div ref={mapContainer} className="gp-map-canvas" />
            {!mapReady && (
              <div className="gp-map-loading">
                <MapIcon size={24} />
                <span>{t.loading}</span>
              </div>
            )}
            {mapError && <div className="gp-map-error">{t.mapError} {mapError}</div>}
            <div className="gp-map-actions">
              <button type="button" onClick={zoomIn} aria-label="Zoom in"><Plus size={17} /></button>
              <button type="button" onClick={zoomOut} aria-label="Zoom out"><Minus size={17} /></button>
              <button type="button" onClick={resetMap} aria-label="Reset map"><RefreshCw size={16} /></button>
            </div>
            <div className="gp-map-hint">
              <MapPin size={14} />
              Click anywhere on the map to inspect coordinates
            </div>
          </div>
        </section>

        <aside className="gp-inspector">
          <div className="gp-inspector-heading">
            <div className="gp-section-icon"><MapPin size={17} /></div>
            <div>
              <span>MAP TOOLS</span>
              <strong>{t.inspector}</strong>
            </div>
          </div>

          <section className="gp-panel gp-inspector-panel">
            <h2>{t.inspector}</h2>
            {selectedCoordinate ? (
              <>
                <p className="gp-coordinate-help">Selected map position</p>
                <div className="gp-coordinate">
                  <span>{t.latitude}</span>
                  <strong>{selectedCoordinate[0].toFixed(6)}</strong>
                </div>
                <div className="gp-coordinate">
                  <span>{t.longitude}</span>
                  <strong>{selectedCoordinate[1].toFixed(6)}</strong>
                </div>
                <button
                  type="button"
                  className="gp-clear-selection"
                  onClick={() => setSelectedCoordinate(null)}
                >
                  <X size={14} /> {t.close}
                </button>
              </>
            ) : (
              <div className="gp-inspector-empty">
                <MapPin size={22} />
                <p>{t.clickMap}</p>
              </div>
            )}
          </section>

          <section className="gp-panel gp-workspace-note">
            <div className="gp-panel-title">
              <Building2 size={16} />
              <h2>{isOrganisation ? 'Institutional context' : 'Analysis context'}</h2>
            </div>
            <p>
              {isOrganisation
                ? 'Use this workspace to organise programme datasets and review geographic coverage. Upload verified data to begin.'
                : 'Upload a GeoJSON dataset to inspect its features and geographic distribution on the map.'}
            </p>
          </section>
        </aside>
      </div>

      <footer className="gp-footer">
        <span>GeoMindAI Africa</span>
        <span>Geospatial intelligence · Human-led decisions</span>
        <span>{datasetName ? '1 local dataset' : 'No local datasets'}</span>
      </footer>

      <AIChat
        open={chatOpen}
        onToggle={() => setChatOpen(current => !current)}
        language={language}
        place={selectedCoordinate ? 'Selected map location' : 'Nigeria'}
        radius={10}
        coordinates={selectedCoordinate ?? [9.082, 8.6753]}
        onAnalysisRequest={runPlannerAnalysis}
      />
    </main>
  )
}

import { useEffect, useRef, useState } from 'react'
import { Crosshair, Layers, Minus, Plus } from 'lucide-react'
import ImageTile from 'ol/ImageTile.js'
import Map from 'ol/Map'
import type Tile from 'ol/Tile.js'
import TileState from 'ol/TileState.js'
import View from 'ol/View'
import TileLayer from 'ol/layer/Tile'
import VectorLayer from 'ol/layer/Vector'
import OSM from 'ol/source/OSM'
import VectorSource from 'ol/source/Vector'
import Feature from 'ol/Feature'
import Point from 'ol/geom/Point'
import Circle from 'ol/geom/Circle'
import { fromLonLat, toLonLat } from 'ol/proj'
import { Circle as CircleStyle, Fill, Stroke, Style } from 'ol/style'
import type { FloodSite, Risk } from '../types'
import { translate, type Language, type TranslationKey } from '../i18n'
import type { AnalysisMode } from '../services/aiService'

const OSM_TILE_TIMEOUT_MS = 12_000

function loadOsmTile(tile: Tile, url: string) {
  if (!(tile instanceof ImageTile)) {
    tile.setState(TileState.ERROR)
    return
  }
  const image = tile.getImage()
  if (!(image instanceof HTMLImageElement)) {
    tile.setState(TileState.ERROR)
    return
  }

  const request = new XMLHttpRequest()
  request.open('GET', url)
  request.responseType = 'blob'
  request.timeout = OSM_TILE_TIMEOUT_MS
  request.onload = () => {
    if (request.status < 200 || request.status >= 300 || !request.response) {
      tile.setState(TileState.ERROR)
      return
    }

    const objectUrl = URL.createObjectURL(request.response)
    const releaseUrl = () => URL.revokeObjectURL(objectUrl)
    image.addEventListener('load', releaseUrl, { once: true })
    image.addEventListener('error', releaseUrl, { once: true })
    image.src = objectUrl
  }
  request.onerror = () => tile.setState(TileState.ERROR)
  request.ontimeout = () => tile.setState(TileState.ERROR)
  request.send()
}

const colors: Record<Risk, string> = {
  critical: '#ef4444',
  high: '#f97316',
  medium: '#eab308',
  low: '#22c55e',
}

const riskLabelKeys: Record<Risk, TranslationKey> = {
  critical: 'riskCritical',
  high: 'riskHigh',
  medium: 'riskMedium',
  low: 'riskLow',
}

export function GeoMap({
  center,
  radius,
  sites,
  selectedSite,
  onSelect,
  onMapClick,
  language,
  mode,
}: {
  center: [number, number]
  radius: number
  sites: FloodSite[]
  selectedSite?: FloodSite
  onSelect: (site: FloodSite) => void
  onMapClick: (coordinates: [number, number]) => void
  language: Language
  mode: AnalysisMode
}) {
  const node = useRef<HTMLDivElement>(null)
  const map = useRef<Map | null>(null)
  const baseLayer = useRef<TileLayer<OSM> | null>(null)
  const source = useRef(new VectorSource())
  const radiusSource = useRef(new VectorSource())
  const centerSource = useRef(new VectorSource())
  const [tilesEnabled, setTilesEnabled] = useState(true)
  const [tilesUnavailable, setTilesUnavailable] = useState(false)

  useEffect(() => {
    if (!node.current) return
    const osmLayer = new TileLayer({
      source: new OSM({ tileLoadFunction: loadOsmTile }),
    })
    const osmSource = osmLayer.getSource()
    const onTileError = () => setTilesUnavailable(true)
    osmSource?.on('tileloaderror', onTileError)
    baseLayer.current = osmLayer
    const instance = new Map({
      target: node.current,
      layers: [
        osmLayer,
        new VectorLayer({ source: radiusSource.current }),
        new VectorLayer({ source: centerSource.current }),
        new VectorLayer({ source: source.current }),
      ],
      view: new View({ center: fromLonLat([center[1], center[0]]), zoom: 11 }),
      controls: [],
    })
    map.current = instance
    return () => {
      osmSource?.un('tileloaderror', onTileError)
      instance.setTarget(undefined)
      map.current = null
      baseLayer.current = null
    }
  }, [])

  useEffect(() => {
    baseLayer.current?.setVisible(tilesEnabled)
  }, [tilesEnabled])

  useEffect(() => {
    if (!map.current) return
    map.current.getView().animate({ center: fromLonLat([center[1], center[0]]), duration: 450 })
  }, [center])

  useEffect(() => {
    if (!selectedSite || !map.current) return
    map.current.getView().animate({
      center: fromLonLat([selectedSite.lng, selectedSite.lat]),
      zoom: 16,
      duration: 350,
    })
  }, [selectedSite])

  useEffect(() => {
    source.current.clear()
    sites.forEach(site => {
      const feature = new Feature({ geometry: new Point(fromLonLat([site.lng, site.lat])), site })
      feature.setStyle(
        new Style({
          image: new CircleStyle({
            radius: 7,
            fill: new Fill({
              color: mode === 'healthcare'
                ? '#3b82f6'
                : mode === 'flood'
                  ? '#64748b'
                  : colors[site.risk ?? 'low'],
            }),
            stroke: new Stroke({ color: '#fff', width: 2 }),
          }),
        }),
      )
      source.current.addFeature(feature)
    })
  }, [sites, mode])

  useEffect(() => {
    radiusSource.current.clear()
    const ring = new Feature(new Circle(fromLonLat([center[1], center[0]]), radius * 1000))
    ring.setStyle(
      new Style({
        fill: new Fill({ color: 'rgba(59,130,246,.12)' }),
        stroke: new Stroke({ color: '#3b82f6', width: 2, lineDash: [8, 8] }),
      }),
    )
    radiusSource.current.addFeature(ring)
  }, [center, radius])

  useEffect(() => {
    map.current?.getView().setZoom(Math.max(9, Math.min(13, 14 - Math.log2(radius))))
  }, [radius])

  useEffect(() => {
    centerSource.current.clear()
    const marker = new Feature(new Point(fromLonLat([center[1], center[0]])))
    marker.setStyle(
      new Style({
        image: new CircleStyle({
          radius: 8,
          fill: new Fill({ color: '#2563eb' }),
          stroke: new Stroke({ color: '#fff', width: 3 }),
        }),
      }),
    )
    centerSource.current.addFeature(marker)
  }, [center])

  useEffect(() => {
    const instance = map.current
    if (!instance) return
    const handler = (event: { pixel: number[]; coordinate: number[] }) => {
      const selectedFeature = instance.forEachFeatureAtPixel(event.pixel, feature => {
        const site = feature.get('site') as FloodSite | undefined
        if (!site) return undefined
        onSelect(site)
        return true
      })
      if (!selectedFeature) {
        const [longitude, latitude] = toLonLat(event.coordinate)
        onMapClick([latitude, longitude])
      }
    }
    instance.on('singleclick', handler)
    return () => {
      instance.un('singleclick', handler)
    }
  }, [onMapClick, onSelect])

  return (
    <div className="relative h-full min-h-0">
      <div ref={node} className="h-full w-full flood-map" />
      {tilesUnavailable && tilesEnabled && (
        <div className="map-tile-warning" role="status">
          <span>{translate('mapTilesUnavailable', language)}</span>
          <button type="button" onClick={() => setTilesEnabled(false)}>
            {translate('mapTilesDisable', language)}
          </button>
        </div>
      )}
      {!tilesEnabled && (
        <div className="map-tile-warning" role="status">
          <span>{translate('mapTilesDisabled', language)}</span>
        </div>
      )}
      <div className="map-tools">
        <button
          type="button"
          aria-label={translate(tilesEnabled ? 'mapTilesDisable' : 'mapTilesEnable', language)}
          aria-pressed={tilesEnabled}
          onClick={() => {
            if (!tilesEnabled) {
              setTilesUnavailable(false)
              baseLayer.current?.getSource()?.refresh()
            }
            setTilesEnabled(enabled => !enabled)
          }}
        >
          <Layers className="h-4 w-4" strokeWidth={2} />
        </button>
        <button
          type="button"
          aria-label={translate('mapZoomIn', language)}
          onClick={() => map.current?.getView().setZoom((map.current?.getView().getZoom() ?? 10) + 1)}
        >
          <Plus className="h-4 w-4" strokeWidth={2} />
        </button>
        <button
          type="button"
          aria-label={translate('mapZoomOut', language)}
          onClick={() => map.current?.getView().setZoom((map.current?.getView().getZoom() ?? 10) - 1)}
        >
          <Minus className="h-4 w-4" strokeWidth={2} />
        </button>
        <button
          type="button"
          aria-label={translate('mapReset', language)}
          onClick={() =>
            map.current?.getView().animate({ center: fromLonLat([center[1], center[0]]), zoom: 11, duration: 350 })
          }
        >
          <Crosshair className="h-4 w-4" strokeWidth={2} />
        </button>
      </div>
      {mode === 'weather' && (
        <div className="map-legend">
          <strong>{translate('weatherRiskLegend', language)}</strong>
          {(['critical', 'high', 'medium', 'low'] as Risk[]).map(risk => (
            <span key={risk}>
              <i style={{ background: colors[risk] }} />
              {translate(riskLabelKeys[risk], language)}
            </span>
          ))}
        </div>
      )}
      {mode === 'flood' && (
        <div className="map-legend">
          <strong>{translate('floodMapUnassessed', language)}</strong>
        </div>
      )}
    </div>
  )
}

# GeoMindAI architecture

GeoMindAI is split into clear layers:

```mermaid
flowchart TD
  UI[React + Vite frontend] --> Services[Frontend data services]
  Services --> OSM[OpenStreetMap tiles + Overpass]
  Services --> Weather[Open-Meteo]
  UI --> Chat[Existing local GeoMind chat]
  GL[GeoLibre FastAPI sidecar] --> OSM[Overpass.ch / OpenStreetMap]
```

The frontend owns presentation, interaction, map rendering, and chat state. The dashboard retrieves OpenStreetMap features through the GeoLibre sidecar /osm/overpass endpoint. Weather context comes from Open-Meteo. The existing dashboard chat remains local; it is not a production RAG or hosted-LLM integration. Flood-risk sample markers remain demo data.

## GeoLibre sidecar integration

The GeoMindAI backend includes a FastAPI sidecar at 127.0.0.1:8765, started from backend/geolibre_server/ using uv run geolibre-server. The dashboard uses its POST /osm/overpass endpoint for server-side Overpass.ch requests. Other endpoints include:

- `GET /health`
- `GET /algorithms`
- `POST /run` (currently returns `501`, intentionally not called by the UI)
- Feature routers for `/whitebox`, `/conversion`, `/raster`, `/vector`, `/postgis`, `/sql`, and `/ml`

The sidecar has explicit localhost CORS and optional `GEOLIBRE_SIDECAR_TOKEN` enforcement. The frontend does not store or expose that token.

## Frontend and external services

The frontend uses React, TypeScript, Vite, Tailwind CSS, and OpenLayers. It manages dashboard presentation, user interaction, map rendering, and analysis results.

OpenStreetMap supplies geographic features and map data. Overpass.ch provides feature queries through the GeoLibre sidecar. Open-Meteo supplies weather context.

## AI capabilities and limitations

The existing dashboard chat can work with dashboard analysis context. Ollama is available for local model experimentation, but its installation does not by itself establish a production LLM or Retrieval-Augmented Generation workflow.

## Security and data quality

Provider credentials and optional sidecar authentication tokens belong in backend environment configuration. Never expose them through frontend environment variables or commit them to Git.

GeoMindAI should distinguish retrieved data, demonstration data, and unavailable information. Risk assessments are decision-support information, not official emergency warnings or substitutes for qualified local authorities.

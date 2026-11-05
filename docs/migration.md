# MVP migration

## Source

The original static application remains at `frontend/geomindAI.html` and is backed up unchanged in `frontend_mvp_backup/`.

## React migration

The active frontend now uses React, Vite, TypeScript, Tailwind CSS, and Leaflet. The existing two-page experience was preserved:

- `LandingPage`: marketing page, navigation, feature cards, autonomous agents, architecture, CTAs
- `DashboardPage`: sidebar, top bar, map, project/import actions, chat toggle
- `GeoMap`: Leaflet Carto dark tiles, Abuja view, risk markers, popups, zoom/fullscreen, location clicks
- `AIChat`: original demo conversation, typing state, local spatial responses, source labels

## Service boundaries

- `services/api.ts`: configurable HTTP client and API errors
- `services/geoLibreService.ts`: actual `/health` and `/algorithms` contracts
- `services/geoService.ts`: demo map data seam
- `services/aiService.ts`: explicit demo-mode AI seam

## Status

Implemented: frontend migration, responsive UI, theme system, incremental MapLibre migration with Leaflet fallback, demo functionality, GeoLibre health status, configurable API base URL, documentation, build scripts.

Demo/mock: risk marker data, chat responses, project creation feedback, file import feedback, AI/RAG behavior.

Planned: GeoMindAI-specific GeoJSON/layer endpoints, authenticated uploads, AI/RAG API, persisted projects and analyses.

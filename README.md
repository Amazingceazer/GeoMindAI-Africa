# GeoMindAI Africa

An AI-powered geospatial intelligence platform combining natural language, spatial data, and analytical tools.

## Current architecture

- Frontend: React, Vite, TypeScript, and Tailwind CSS.
- Mapping: OpenLayers and OpenStreetMap.
- Geospatial backend: FastAPI-based GeoLibre sidecar.
- OpenStreetMap data: Server-side Overpass.ch integration.
- Weather data: Open-Meteo.
- Local AI runtime: Ollama for local model experimentation.
- Dashboard intelligence: Flood risk, weather vulnerability, healthcare access, and related community indicators.

## Repository structure

- `frontend/`: React application.
- `backend/geomind_ai/`: GeoMindAI backend services.
- `backend/geolibre_server/`: GeoLibre FastAPI sidecar.
- `docs/`: Technical documentation.

## Development

Run `npm install` and `npm run dev` from `frontend/`.
Run `uv sync --extra dev` and `uv run geolibre-server` from `backend/geolibre_server/`.
The sidecar listens on `127.0.0.1:8765`.

Copy `.env.example` to `.env` and configure credentials locally. Never commit provider keys or secret environment files.

## Verification

Frontend: `npm run typecheck` and `npm run build`.
Sidecar: `uv run pytest`.

## Data quality and limitations

GeoMindAI must distinguish retrieved information from demonstration data and unavailable information. Risk assessments support decision-making; they are not official emergency warnings or replacements for qualified local authorities.

## Documentation

See `docs/architecture.md`, `docs/migration.md`, and `docs/geolibre-integration.md`.

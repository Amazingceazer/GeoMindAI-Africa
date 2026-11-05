# GeoLibre integration

## Local development

The GeoMindAI project contains its GeoLibre sidecar in:

`backend/geolibre_server/`

Start it with:

`uv sync --extra dev`

`uv run geolibre-server`

The server binds to `127.0.0.1:8765`.

The frontend uses `VITE_API_BASE_URL` and defaults to this address.

## Current frontend calls

- `GET /health` checks whether the sidecar is reachable.
- `POST /osm/overpass` sends OpenStreetMap feature queries through the server-side Overpass.ch provider.
- `GET /algorithms` is available through `getAlgorithms()` for future analysis interfaces.

The dashboard uses the Overpass proxy for geographic feature retrieval. Other geospatial processing routers are available in the sidecar but should not be described as dashboard-integrated unless explicitly connected.

The dashboard must distinguish real retrieved data, demonstration data, and unavailable information.

## Security

Provider credentials belong in the sidecar's local `.env` file.

Never put `OVERPASS_CH_KEY`, `GEOLIBRE_SIDECAR_TOKEN`, or other provider secrets in frontend `VITE_*` variables.

The sidecar supports optional token enforcement and restricted CORS origins.

For production deployment, configure an explicit frontend origin and a secure server-side authentication boundary.

## Testing

From `backend/geolibre_server/`:

- `uv run pytest`
- `curl http://127.0.0.1:8765/health`

A successful health response confirms that the sidecar is running. It does not by itself prove that every provider or optional processing module is available.

# Map implementation audit and migration decision

## Current Leaflet implementation

The MVP currently uses Leaflet `^1.9.4` through a hand-written React component at `frontend/src/components/GeoMap.tsx`.

- Map engine: Leaflet, created in a `useEffect` against a `div` ref.
- Initial camera: `[9.057, 7.495]`, zoom `12` (Abuja).
- Basemap: standard OpenStreetMap light raster tiles at `https://tile.openstreetmap.org/{z}/{x}/{y}.png`, with OpenStreetMap attribution. The initial MVP used CartoDB Dark Matter, which was too dark for the production workspace.
- Data layers: one basemap tile layer and five mock `circleMarker` risk locations from `src/data/mockData.ts` via `geoService.ts`.
- Marker styling: red high risk, orange medium risk, green low risk; 10px radius, 70% fill opacity.
- Popups: HTML label and risk value.
- Controls: custom React zoom-in, zoom-out, and fullscreen buttons; no Leaflet control widgets are used.
- Interaction: map click sends formatted coordinates to the dashboard, which opens the GeoAI chat and submits the location query.
- GeoJSON: no GeoJSON is currently rendered in the MVP.
- Backend/API: no map data endpoint is called. The frontend only has a separate GeoLibre `GET /health` check. Risk data is explicitly mock data.
- Cleanup: the Leaflet instance and event handlers are removed on component cleanup.

## Migration decision

MapLibre GL JS provides a clear technical advantage for the next GeoMindAI phase: native WebGL rendering, vector-tile styling, feature-state interaction, raster-dem terrain, and a better path to large GeoJSON/vector/raster layers. This aligns with GeoMindAI's planned layer, remote-sensing, and spatial-analysis workflows.

The current MVP does not require that power yet, and the existing Carto raster source remains useful. Therefore the migration is incremental: MapLibre is the primary renderer, the current Carto raster tiles are preserved as a non-Google basemap, and Leaflet remains an explicit fallback if MapLibre cannot initialize. Existing controls, markers, popups, fullscreen, camera, and click-to-chat behavior are retained.

No Google Earth imagery or Google APIs are used. A production imagery provider must be selected and licensed separately before adding satellite imagery.

## Implementation status

MapLibre GL JS is now the primary renderer. It uses a clearly light OpenStreetMap raster source through a MapLibre raster source, with no Google imagery or API dependency. Existing Leaflet code is retained as an initialization fallback and is visibly reported when activated. MapLibre is dynamically imported to keep its WebGL bundle out of the initial application chunk.

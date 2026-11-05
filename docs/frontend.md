# Frontend development

```bash
cd frontend
npm install
npm run dev
npm run build
npm run preview
```

Set `VITE_API_BASE_URL` in a local `.env` when GeoLibre is not running at `http://localhost:8765`. Public Vite variables must not contain secrets.

The frontend uses Tailwind utilities plus a small tokenized CSS layer for map-inspired backgrounds, light/dark themes, cards, controls, focus states, and reduced-motion behavior.

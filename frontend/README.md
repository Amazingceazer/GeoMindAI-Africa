
🌍 GeoMind AI

**AI-Native Geospatial Intelligence Platform**

GeoMind AI transforms natural language into geospatial intelligence. Instead of requiring GIS expertise, users simply ask questions such as:

- *"Where is flood risk highest?"*
- *"Which communities are vulnerable to erosion?"*
- *"Find the best location for a hospital."*

GeoMind AI automatically:
- Understands the user's intent using Large Language Models.
- Plans the required spatial analysis.
- Retrieves geospatial datasets.
- Executes GIS workflows.
- Visualizes results on interactive maps.
- Generates decision-ready reports.

---

## 📋 Table of Contents

- [Quick Start](#-quick-start)
- [Project Structure](#-project-structure)
- [Core Architecture](#-core-architecture)
- [Features](#-key-features)
- [Tech Stack](#-tech-stack)
- [Roadmap](#-roadmap)
- [Contributing](#-contributing)
- [License](#-license)

---

## 🚀 Quick Start

### Prerequisites
- Python 3.10+
- Node.js 18+
- Docker (optional)
- PostgreSQL/PostGIS (for production)

### Installation

```bash
# Clone the repository
git clone https://github.com/your-org/geomind-ai.git
cd geomind-ai

# Backend setup
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt

# Frontend setup
cd frontend
npm install
npm run build

# Environment configuration
cp .env.example .env
# Edit .env with your API keys and database credentials

# Run the application
cd ..
python -m uvicorn app.main:app --reload

## React/Vite frontend

The frontend is now a React + Vite + TypeScript application styled with Tailwind CSS.

```bash
cd frontend
npm install
npm run dev
```

The original HTML MVP remains in this directory as `geomindAI.html`, and a complete
historical copy is preserved in `../frontend_mvp_backup/`. The backup is intentionally
kept usable as a static reference version.

### Migration checklist

| Existing feature | React destination | Status |
| --- | --- | --- |
| Landing navigation and launch actions | `src/pages/LandingPage.tsx`, `src/components/Brand.tsx` | migrated |
| Landing stats, feature cards, agents, architecture | `src/pages/LandingPage.tsx`, `src/data/mockData.ts` | migrated |
| Dashboard sidebar and top bar | `src/pages/DashboardPage.tsx` | migrated |
| MapLibre GL map with Carto raster source, Leaflet fallback, risk markers, popups, controls, fullscreen | `src/components/GeoMap.tsx` | migrated incrementally |
| Map click location selection | `src/components/GeoMap.tsx` → `src/components/AIChat.tsx` | migrated |
| Chat history, typing state, Enter/send behavior | `src/components/AIChat.tsx` | migrated |
| Demo spatial responses | `src/services/aiService.ts`, `src/data/mockData.ts` | migrated (demo mode) |
| New project and file import actions | `src/pages/DashboardPage.tsx` | migrated |
| Dashboard section navigation feedback | `src/pages/DashboardPage.tsx` | migrated |

The AI service is explicitly demo-mode and returns the original rule-based responses.
Production model calls should be implemented behind `src/services/aiService.ts` via a
server endpoint; no client-side API key is used or expected.

### Localization status

The React frontend provides an editable translation catalog in `src/i18n.ts` for
English (default), Hausa, Yorùbá, and Nigerian Pidgin. Missing entries fall back to
English. The navigation selector updates the interface immediately and saves guest
preferences in `localStorage`; this frontend has no sign-in/profile preference API,
so it cannot save language choices to authenticated user profiles.

The local assistant receives the selected language and includes limited rule-based
recognition for flood-risk, healthcare-access, and weather questions in the supported
languages. It can start the corresponding map workflow, but this is not a multilingual
LLM: there is no GeoMindAI production model endpoint in this frontend. Translation
content is editable and should be reviewed by fluent Hausa, Yorùbá, and Nigerian Pidgin
speakers before being treated as production-quality localization.

The dashboard offers Flood Risk, Healthcare Distance, and Weather Vulnerability through
one selected analysis mode and a shared Analyze risk action. Facility targets are
collapsible. Healthcare results use distance-based presentation without risk colors or
a risk legend. Weather vulnerability retrieves current weather and the seven-day forecast from
Open-Meteo. Facility locations are queried from OpenStreetMap through the GeoLibre
FastAPI sidecar POST /osm/overpass endpoint, which uses Overpass.ch. The frontend
requires the configured sidecar API endpoint, and the relevant external providers
must be reachable by the services making those requests. Weather bands and facility scores are screening estimates, not official
Nigerian warning thresholds or verified impact assessments. Geographic state
identifiers, coordinates, and analysis parameters remain language-independent.
Weather results also associate mapped facilities with the Module 6 vulnerable groups
(children, patients, older adults, and outdoor workers/travellers) and show the module's
per-facility population-capacity estimates only for facilities with moderate-or-higher
screening scores. These are not live headcounts, census data, or confirmed vulnerable
person totals. A draggable, keyboard-movable recommendation card applies the module's
heat, rain, UV, wind, and cold advisories to current conditions and the seven-day
forecast; it is transparent rule-based screening, not a production AI model or official
warning service.

The assessment sidebar starts collapsed to give the map more room; its control toggler
reveals the area, analysis mode, radius, targets, and run action. The floating
AskGeoMindAI launcher can be dragged or repositioned with the arrow keys. After an
analysis completes, the top bar offers report downloads as PDF, CSV, JSON, or UTF-8
text. PDF reports embed DejaVu Sans for Hausa and Yorùbá characters; exports include
the selected analysis and its current area/radius context.

### GeoMindNews
GeoMindNews reads headlines from Daily Trust, Vanguard Nigeria, ThisDay, Arise News, and
NASA Earth Observatory. A compact preview remains below the dashboard; the navigation
button or preview opens an image-led panel that closes on outside click, Escape, or
when the page is hidden. It refreshes on page load, every five minutes, and on demand;
it filters for recent weather, flood, Earth, and environmental topics, showing up to
14 days of matching headlines with source links. Available RSS image metadata is used
for story thumbnails, with a styled fallback when a feed has no image. News feeds are
fetched directly by the browser, so a publisher outage or missing CORS permission is
reported in the panel and may temporarily leave one region without headlines. The
original publishers host the full articles.

### GeoLibre connection

The inspected GeoLibre FastAPI sidecar runs at `http://127.0.0.1:8765`:

```bash
cd backend/geolibre_server
uv run geolibre-server
```

The dashboard performs a real `GET /health` check and reports whether GeoLibre is
online. The API base is configurable through `VITE_API_BASE_URL` and defaults to
`http://localhost:8765`. Weather Vulnerability uses Open-Meteo for weather data and
the sidecar for OpenStreetMap facility queries. The existing dashboard chat remains
local; the sidecar does not itself provide a production GeoMindAI LLM or RAG service.

See [`docs/architecture.md`](../docs/architecture.md),
[`docs/frontend.md`](../docs/frontend.md), and
[`docs/geolibre-integration.md`](../docs/geolibre-integration.md).

The MapLibre decision and current Leaflet audit are recorded in
[`docs/map-audit.md`](../docs/map-audit.md). No Google Earth imagery or Google
APIs are used.
```

### Quick Demo
1. Visit `http://localhost:8000` in your browser
2. Click "Launch App" to enter the dashboard
3. Click on the map to select a location
4. Ask a question in the chat panel (e.g., "Show flood risk in Lugbe")
5. Explore the interactive map and AI insights

---

## 📁 Project Structure

```
GeoMind AI/
├── .env.example                     # Environment variables template
├── .gitignore                       # Git ignore rules
├── README.md                        # This file
├── LICENSE                          # MIT License
├── requirements.txt                 # Python dependencies
├── pyproject.toml                   # Python project config
├── docker-compose.yml               # Docker orchestration
├── Makefile                         # Common development commands
├── CONTRIBUTING.md                  # Contribution guidelines
│
├── apps/                            # Application entry points
│   ├── dashboard/                   # Main dashboard app
│   │   ├── __init__.py
│   │   ├── main.py
│   │   ├── routes.py
│   │   └── templates/
│   ├── web/                         # Web interface (Next.js)
│   │   ├── pages/
│   │   ├── public/
│   │   └── server.js
│   ├── api/                         # FastAPI REST API
│   │   ├── __init__.py
│   │   ├── main.py
│   │   ├── config.py
│   │   ├── models.py
│   │   ├── routes/
│   │   │   ├── auth.py
│   │   │   ├── datasets.py
│   │   │   ├── agents.py
│   │   │   ├── reports.py
│   │   │   └── chat.py
│   │   ├── services/
│   │   │   ├── geospatial.py
│   │   │   ├── agent_service.py
│   │   │   └── rag_service.py
│   │   └── dependencies.py
│   └── desktop/                     # Electron desktop app
│
├── agents/                          # AI Agent implementations
│   ├── __init__.py
│   ├── base_agent.py                # Abstract base class
│   ├── agent_orchestrator.py        # Agent coordination
│   ├── planner/                     # Workflow planning agent
│   │   ├── planner.py
│   │   ├── intent_parser.py
│   │   └── workflow_builder.py
│   ├── flood/                       # Flood risk analysis agent
│   │   ├── flood_agent.py
│   │   ├── flood_models.py
│   │   └── risk_calculator.py
│   ├── erosion/                     # Erosion analysis agent
│   │   ├── erosion_agent.py
│   │   ├── usle_model.py
│   │   └── sediment_analysis.py
│   ├── agriculture/                 # Agriculture & crop analysis
│   │   ├── agri_agent.py
│   │   ├── ndvi_analysis.py
│   │   └── crop_monitoring.py
│   ├── urban/                       # Urban planning agent
│   │   ├── urban_agent.py
│   │   ├── expansion_analysis.py
│   │   └── infrastructure_planning.py
│   ├── environmental/               # Environmental monitoring
│   │   ├── env_agent.py
│   │   └── ecosystem_health.py
│   ├── report/                      # Report generation agent
│   │   ├── report_agent.py
│   │   ├── report_generator.py
│   │   └── templates/
│   └── downloader/                  # Data retrieval agent
│       ├── downloader_agent.py
│       ├── osm_downloader.py
│       ├── satellite_downloader.py
│       ├── dem_downloader.py
│       └── weather_downloader.py
│
├── geospatial/                      # Geospatial processing engine
│   ├── __init__.py
│   ├── geolibre/                    # Core geospatial library
│   │   ├── core.py
│   │   ├── renderer.py
│   │   ├── layer_manager.py
│   │   ├── styling.py
│   │   └── export.py
│   ├── raster/                      # Raster processing
│   │   ├── processing.py
│   │   ├── analysis.py
│   │   └── transformations.py
│   ├── vector/                      # Vector processing
│   │   ├── processing.py
│   │   ├── analysis.py
│   │   └── geoprocessing.py
│   ├── terrain/                     # Terrain & elevation
│   │   ├── elevation.py
│   │   ├── slope.py
│   │   └── hydrology.py
│   └── processing/                  # Processing pipelines
│       ├── pipeline.py
│       └── steps/
│
├── rag/                             # RAG (Retrieval-Augmented Generation)
│   ├── __init__.py
│   ├── engine.py                    # RAG engine core
│   ├── retriever.py                 # Document retrieval
│   ├── generator.py                 # Response generation
│   ├── documents/                   # Document management
│   │   ├── ingestion.py
│   │   ├── parser.py
│   │   ├── chunking.py
│   │   └── indexer.py
│   ├── embeddings/                  # Embedding generation
│   │   ├── embedder.py
│   │   ├── utils.py
│   │   └── cache.py
│   ├── vector_db/                   # Vector database
│   │   ├── base.py
│   │   ├── pgvector.py
│   │   ├── qdrant.py
│   │   └── milvus.py
│   └── pipelines/                   # RAG pipelines
│       ├── qa_pipeline.py
│       ├── search_pipeline.py
│       └── summarization_pipeline.py
│
├── datasets/                        # Data source integrations
│   ├── __init__.py
│   ├── base.py                      # Dataset base class
│   ├── manager.py                   # Dataset management
│   ├── catalog.py                   # Dataset catalog
│   ├── satellite/                   # Sentinel-2, Landsat
│   │   ├── sentinel.py
│   │   ├── landsat.py
│   │   ├── modis.py
│   │   └── downloader.py
│   ├── elevation/                   # SRTM DEM, Copernicus
│   │   ├── srtm.py
│   │   ├── copernicus.py
│   │   └── nasa.py
│   ├── weather/                     # CHIRPS, ERA5
│   │   ├── chirps.py
│   │   ├── era5.py
│   │   └── openweather.py
│   ├── population/                  # WorldPop, GHSL
│   │   ├── worldpop.py
│   │   ├── ghsl.py
│   │   └── osmnx.py
│   ├── landcover/                   # ESA WorldCover, CORINE
│   │   ├── esa_worldcover.py
│   │   ├── corine.py
│   │   └── globeland.py
│   └── osm/                         # OpenStreetMap
│       ├── overpass.py
│       ├── osm_utils.py
│       └── poi_extractor.py
│
├── reports/                         # Report generation templates
│   ├── __init__.py
│   ├── generator.py
│   ├── exporter.py
│   ├── templates/
│   │   ├── base/
│   │   ├── flood/
│   │   ├── urban/
│   │   └── environmental/
│   └── static/
│
├── ui/                              # UI components & styles
│   ├── __init__.py
│   ├── components/
│   ├── styles/
│   └── widgets/
│
├── frontend/                        # React/Next.js frontend
│   ├── package.json
│   ├── tsconfig.json
│   ├── next.config.js
│   ├── tailwind.config.js
│   ├── public/
│   │   ├── images/
│   │   ├── icons/
│   │   └── fonts/
│   └── src/
│       ├── app/                     # Next.js App Router
│       ├── components/              # React components
│       │   ├── ui/
│       │   ├── maps/
│       │   ├── chat/
│       │   └── dashboard/
│       ├── hooks/                   # Custom hooks
│       ├── store/                   # State management
│       ├── utils/                   # Utilities
│       └── types/                   # TypeScript types
│
├── app/                             # Backend application
│   ├── __init__.py
│   ├── main.py                      # FastAPI entry point
│   ├── config.py                    # Configuration
│   ├── models.py                    # Data models
│   ├── dependencies.py              # Dependency injection
│   ├── routes/                      # API routes
│   │   ├── auth.py
│   │   ├── datasets.py
│   │   ├── agents.py
│   │   ├── reports.py
│   │   ├── chat.py
│   │   ├── maps.py
│   │   └── projects.py
│   ├── services/                    # Business logic
│   │   ├── auth_service.py
│   │   ├── dataset_service.py
│   │   ├── agent_service.py
│   │   ├── report_service.py
│   │   └── geospatial_service.py
│   ├── middleware/                  # Middleware
│   │   ├── auth.py
│   │   ├── cors.py
│   │   ├── logging.py
│   │   └── rate_limit.py
│   ├── models/                      # SQLAlchemy models
│   │   ├── user.py
│   │   ├── project.py
│   │   ├── dataset.py
│   │   ├── analysis.py
│   │   └── report.py
│   ├── schemas/                     # Pydantic schemas
│   │   ├── user.py
│   │   ├── project.py
│   │   ├── dataset.py
│   │   ├── analysis.py
│   │   └── report.py
│   ├── database/                    # Database operations
│   │   ├── connection.py
│   │   ├── migrations/
│   │   └── seeds/
│   └── utils/
│
├── docker/                          # Docker configuration
│   ├── Dockerfile.backend
│   ├── Dockerfile.frontend
│   ├── docker-compose.yml
│   ├── docker-compose.prod.yml
│   ├── nginx.conf
│   └── scripts/
│
└── tests/                           # Test suite
    ├── unit/
    ├── integration/
    ├── e2e/
    ├── fixtures/
    └── conftest.py
```

---

## 🧠 Core Architecture

### Request Flow

```
User Query
    ↓
Chat Interface
    ↓
Planner Agent (Intent Recognition)
    ↓
Dataset Agent (Data Retrieval)
    ↓
GIS Agent (Spatial Analysis)
    ↓
GeoLibre Engine (Processing)
    ↓
Visualization (Map Rendering)
    ↓
Report Agent (PDF Generation)
    ↓
Response/Answer
```

### AI Agents

| Agent | Responsibility |
|-------|----------------|
| **Planner** | Determines workflow, breaks down complex queries |
| **Downloader** | Retrieves datasets from OSM, satellite APIs |
| **GIS Executor** | Runs spatial analysis (buffer, overlay, statistics) |
| **Visualization** | Creates interactive maps and 3D visualizations |
| **Report** | Generates PDF reports with insights |
| **Recommendation** | Suggests actionable decisions |

### GeoLibre Responsibilities

- Rendering (MapLibre GL)
- Layer Management
- Raster Processing
- Vector Processing
- 3D Maps
- Map Styling
- Spatial Operations (GDAL, GeoPandas)
- Export (GeoJSON, Shapefile, GeoTIFF)

### GeoMind Responsibilities

- Authentication & Authorization
- Project Management
- Dashboard & Analytics
- AI Chat Interface
- Agent Orchestration
- Report Generation
- RAG Workspace
- Notifications
- API Gateway
- Team Collaboration

---

## ✨ Key Features

### 🤖 AI Chat
Natural language interface for geospatial analysis.

**Examples:**
- "Find flood-prone communities."
- "Show erosion hotspots."
- "Predict urban growth."

### 🗺️ Interactive Mapping
Powered by GeoLibre with support for:
- Vector layers (GeoJSON, Shapefile)
- Raster layers (GeoTIFF, DEM)
- Satellite imagery (Sentinel-2, Landsat)
- Terrain visualization
- Time series analysis
- 3D visualization

### 📊 Autonomous Agents
- **Flood Agent** - Flood risk assessment and mapping
- **Erosion Agent** - Soil erosion analysis
- **Agriculture Agent** - Crop health monitoring
- **Urban Planning Agent** - Urban expansion analysis
- **Environmental Monitoring Agent** - Ecosystem health
- **Infrastructure Agent** - Asset management

### 📄 Automated Reports
Generate professional PDF reports with:
- Executive summary
- Interactive maps
- Charts and statistics
- AI-generated insights
- Actionable recommendations
- Source citations

### 📚 RAG Workspace
Upload and analyze documents:
- PDF reports
- GeoJSON data
- Shapefiles
- CSV datasets
- Environmental studies
- Government documents

### 🌐 Data Sources
- OpenStreetMap
- Sentinel-2 (ESA)
- Landsat (NASA/USGS)
- SRTM DEM (NASA)
- ESA WorldCover
- CHIRPS Rainfall
- SoilGrids
- HydroSHEDS
- WorldPop

---

## 🛠️ Tech Stack

### Frontend
- **Framework:** Next.js 14, React 18
- **Styling:** TailwindCSS, Framer Motion
- **Maps:** MapLibre GL, Leaflet
- **State:** Zustand, TanStack Query
- **TypeScript:** Type-safe development

### AI & ML
- **LLMs:** OpenAI GPT-4, Claude, Gemini
- **Orchestration:** LangGraph, LangChain
- **RAG:** Vector databases, embeddings
- **Agents:** Custom agent framework

### Geospatial
- **Engine:** GeoLibre (custom)
- **Processing:** GDAL, Rasterio, GeoPandas
- **Database:** PostgreSQL/PostGIS
- **Vector Search:** pgvector, Qdrant

### Backend
- **Framework:** FastAPI (Python)
- **Worker:** Celery, Redis
- **Auth:** JWT, OAuth2
- **Async:** asyncio, httpx

### Deployment
- **Containers:** Docker, Docker Compose
- **Orchestration:** Kubernetes (optional)
- **Cloud:** AWS, GCP, Azure
- **CDN:** Cloudflare

---

## 🗺️ Roadmap

### Phase 1 (Current) - MVP
- [x] Interactive map with basic layers
- [x] AI chat interface
- [x] Sample agents (Flood, Urban)
- [x] RAG document upload
- [x] Basic report generation

### Phase 2 - Q3 2026
- [ ] GeoMind AI Cloud deployment
- [ ] Autonomous GIS agents (full suite)
- [ ] Multi-user workspaces
- [ ] API Platform with SDKs

### Phase 3 - Q4 2026
- [ ] GeoMind Marketplace (data & models)
- [ ] Digital Twins integration
- [ ] Drone analytics pipeline
- [ ] Real-time satellite monitoring

### Phase 4 - 2027
- [ ] Predictive modeling
- [ ] Climate change impact analysis
- [ ] Enterprise SSO & compliance
- [ ] Mobile applications

---

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guide](CONTRIBUTING.md) for details.

### Development Workflow

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Code Style
- Python: Black, isort, flake8
- TypeScript: ESLint, Prettier
- Commit: Conventional Commits

---

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 📞 Contact

- **Website:** [geomind.ai](https://geomind.ai)
- **Email:** team@geomind.ai
- **Twitter:** [@GeoMindAI](https://twitter.com/GeoMindAI)
- **LinkedIn:** [GeoMind AI](https://linkedin.com/company/geomind-ai)

---

## 🙏 Acknowledgments

- OpenStreetMap contributors
- ESA and NASA for satellite data
- The open-source GIS community
- LangChain and LangGraph teams
- All our beta testers and early adopters

---

**Built with ❤️ by the GeoMind AI Team**

*Transforming geospatial data into intelligent decisions through AI.*

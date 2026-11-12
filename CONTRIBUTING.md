# Contributing to GeoMindAI Africa

Thank you for your interest in contributing to GeoMindAI Africa.

GeoMindAI is an evolving AI-powered geospatial intelligence initiative being developed initially in Nigeria, with a long-term ambition to support relevant applications and collaborations across Africa.

We welcome contributions from software developers, AI engineers, GIS and remote-sensing professionals, researchers, students, agricultural and environmental organisations, and community partners.

Our aim is to build technology that is useful, transparent, locally relevant and respectful of the people it serves.

## 1. Ways to contribute

You do not need to be a software developer to contribute. Useful contributions include:

- Frontend and backend engineering.
- GIS, spatial analysis and geospatial data engineering.
- Remote sensing and Earth observation workflows.
- AI, LLM, RAG and evaluation research.
- Data quality assessment and geographic validation.
- Agricultural, environmental and public-health research.
- Documentation, testing, accessibility and user experience.
- Community research, pilot feedback and local knowledge.
- Partnerships, datasets and institutional collaboration.

## 2. Before starting

1. Read the project [README](README.md) to understand the vision, architecture and current development status.
2. Check existing GitHub Issues and Pull Requests to avoid duplicating work.
3. For a substantial feature or architectural change, open an issue first and describe the problem, proposed solution and expected benefit.
4. Ask questions if the scope or an existing workflow is unclear.

Please do not assume that a feature described in the roadmap is already implemented or that every external data service is available in every location.

## 3. Development principles

Contributions should support these project principles:

### Preserve existing workflows
GeoMindAI has existing Community and GeoMindPlanner experiences. Avoid replacing or rebuilding working application areas when a focused integration or improvement is sufficient.

### Keep evidence and limitations visible
Do not present simulated, sample or demonstration information as live data. Make source, timestamp, geographic coverage, assumptions and limitations clear where relevant.

### Keep people in control
AI-generated analysis should support human judgement. Avoid presenting model output as an official warning, guaranteed prediction or professional determination.

### Respect privacy and security
Do not commit credentials, private tokens, local databases, uploaded community evidence or personal information. Treat location data and community submissions carefully.

### Make changes understandable
Prefer focused changes, clear naming, maintainable code and documentation that explains non-obvious behaviour.

## 4. Suggested contribution workflow

1. Fork the repository or create a feature branch if you have repository access.
2. Create a focused branch with a descriptive name, for example:

   ```bash
   git switch -c feat/describe-your-change
   ```

3. Make the smallest coherent change that addresses the issue.
4. Run the relevant checks and tests.
5. Review your changes for accidental files, secrets and unrelated modifications.
6. Commit with a clear message.
7. Open a Pull Request describing the change and linking the relevant issue.

Do not force-push to shared branches or rewrite shared history without agreement from the maintainers.

## 5. Testing and verification

For frontend changes, run these commands from `frontend/`:

```bash
npm run typecheck
npm run build
```

For backend changes, use the test and environment instructions for the specific backend service. Include the commands you ran and the results in your Pull Request.

If a test cannot be run because an external service, dataset or dependency is unavailable, state that clearly. Do not report an unrun test as passing.

## 6. Pull Request checklist

Before submitting a Pull Request, check that:

- [ ] The change addresses an existing issue or explains its purpose.
- [ ] Existing application workflows have been preserved where intended.
- [ ] Type checks, relevant tests and builds have been run.
- [ ] New behaviour and limitations are documented.
- [ ] No credentials, private data, local databases or uploaded evidence are included.
- [ ] Demonstration data is clearly identified.
- [ ] UI changes remain accessible and consistent with the application.
- [ ] The Pull Request explains what changed and how it was tested.

## 7. Data and research contributions

Data and research contributions are especially valuable to a geospatial project.

When proposing a dataset or analytical method, include as much of the following as possible:

- Dataset or source name and responsible organisation.
- Geographic coverage and spatial resolution, where known.
- Collection date, update frequency and temporal coverage.
- Licence and permitted use.
- Known gaps, accuracy limitations and collection methodology.
- Any privacy, consent or governance considerations.
- A proposed method for validation.

Do not upload sensitive personal information or community-submitted evidence to the repository. Confirm that you have permission to share any dataset or material you propose.

## 8. Community reports and sensitive information

Community reporting can involve sensitive locations, personal information and allegations. Contributions to these workflows must consider:

- Informed consent and appropriate privacy controls.
- Data minimisation.
- Secure handling and access controls.
- Moderation and verification procedures.
- Clear distinctions between submitted, reviewed and verified reports.
- Safe handling of images, videos and location metadata.

Do not publish identifiable community information in issues, test fixtures or Pull Requests.

## 9. Collaboration beyond code

Organisations, universities, researchers, NGOs, public institutions and community groups can contribute through:

- Research partnerships.
- Dataset access and licensing discussions.
- Technical review and independent validation.
- User research and field feedback.
- Carefully scoped pilot programmes.
- Agricultural and environmental use-case development.
- Training, knowledge exchange and community engagement.

If you are proposing a partnership, open a GitHub Issue with a concise description of your organisation or area of expertise, the problem you want to explore and the type of collaboration you have in mind. Do not post confidential or sensitive information publicly.

## 10. Communication

Please keep technical discussions respectful, specific and constructive.

When reporting a bug, include the steps to reproduce it, expected behaviour, actual behaviour and relevant error messages. Remove credentials, personal data and other sensitive information before sharing logs or screenshots.

## 11. Recognition

Contributions of code, research, documentation, testing, data expertise and community knowledge all matter. We aim to acknowledge meaningful contributions and build a collaborative environment in which different disciplines can help shape the project.

Thank you for helping make geospatial intelligence more accessible, explainable and relevant to communities in Nigeria and across Africa.

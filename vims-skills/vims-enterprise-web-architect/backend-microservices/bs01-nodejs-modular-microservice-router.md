# Backend Skill 01: Node.js Modular Microservice Router (`bs01-nodejs-modular-microservice-router.md`)
**GitHub Source**: `wshobson/agents (nodejs-backend-patterns)` & `nestjs/agent-skills`

- Structures backend logic into clean Controller → Service → Repository layers under `/api/site-backend/:slug/*`.
- Isolates each business website's data by `site_slug` so 100+ businesses never leak data across tenants.
- Dynamically mounts only the endpoints enabled in that business's `backendProfile`.

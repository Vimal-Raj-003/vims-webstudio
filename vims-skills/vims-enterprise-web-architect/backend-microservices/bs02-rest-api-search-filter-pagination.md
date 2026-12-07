# Backend Skill 02: REST API, Search, Filter & Pagination (`bs02-rest-api-search-filter-pagination.md`)
**GitHub Source**: `wshobson/agents (api-design-principles)`

- Exposes clean JSON REST endpoints (`GET /manifest`, `GET /catalog`, `POST /order`, `POST /booking`, `POST /quote`, `GET /receipt/:ref`, `GET /export.csv`).
- Supports query filtering (`?q=`, `?category=`, `?status=`), consistent HTTP status codes (`200`, `201`, `400`, `409` conflict for double-booked slots), and structured JSON error responses.

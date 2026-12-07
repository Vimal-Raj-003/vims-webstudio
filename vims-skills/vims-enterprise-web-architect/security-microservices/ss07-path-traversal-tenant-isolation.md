# Security Skill 07: Path Traversal & Multi-Tenant Isolation Lock (`ss07-path-traversal-tenant-isolation.md`)
**GitHub Source**: `semgrep/skills (path-traversal)`

- Blocks `..`, `%2e%2e`, encoded slashes, backslashes, and null-byte path attacks on `/hosted/:slug/*` and `/api/site-backend/:slug/*`.
- Resolves canonical filesystem paths and enforces strict per-slug directory sandboxing so Tenant A can never access Tenant B's files or records.

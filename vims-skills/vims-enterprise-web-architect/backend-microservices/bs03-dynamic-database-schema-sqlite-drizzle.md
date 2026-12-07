# Backend Skill 03: Dynamic Database Schema (`bs03-dynamic-database-schema-sqlite-drizzle.md`)
**GitHub Source**: `nack-github/agent-skills (database-design)` & `wshobson/agents (postgresql-table-design)`

- Uses indexed relational tables (`site_catalog_items`, `site_orders`, `site_bookings`, `site_crm_quotes`, `site_analytics`) keyed by `site_slug` with WAL concurrency and foreign-key integrity.
- Automatically seeds initial catalog/service items from the business's analyzed offerings so Cart and Slot Booking work out of the box.

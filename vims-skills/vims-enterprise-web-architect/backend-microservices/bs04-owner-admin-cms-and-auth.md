# Backend Skill 04: Conditional Owner `/admin` CMS & Auth (`bs04-owner-admin-cms-and-auth.md`)
**GitHub Source**: `directus/agent-skills`, `payloadcms/skills`, `better-auth/skills`

- Provisioned **ONLY** when `needsOwnerAdmin === true` (Store/Pharmacy Cart, Slot/Room Booking, or B2B Quote CRM).
- Protected by Owner Access PIN / Session Token (`X-Admin-Pin`) so unauthorized visitors cannot modify stock, prices, or order statuses.
- Adapts tabs automatically to the business's active modules (e.g., showing **Orders & Stock** + **Appointments** together for a Hospital with Pharmacy!).

# Skill 13: Backend REST API for Live Customer Enquiries

## Goal
Connect every generated website's forms to a real Node.js backend API rather than fake client-only alerts.

## Endpoints
1. **`POST /api/site-enquiry/:slug`**:
   - Accepts `{ customerName, customerPhone, customerEmail, subject, preferredDate, message, sourceWidget }`.
   - Validates non-empty name & phone (`>= 7` digits), blocks honeypot spam, stores into SQLite, logs tracking event, and returns `{ ok: true, enquiryId, timestamp }`.
2. **`GET /api/site-enquiries/:slug`**:
   - Returns all stored customer enquiries and summary counts for that business's `/hosted/:slug/admin` Owner Portal.

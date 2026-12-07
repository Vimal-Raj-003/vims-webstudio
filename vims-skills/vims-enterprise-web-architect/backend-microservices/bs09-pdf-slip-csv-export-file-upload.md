# Backend Skill 09: Printable Order/Booking Slip, CSV Export & File Upload (`bs09-pdf-slip-csv-export-file-upload.md`)
**GitHub Source**: `foliojs/pdfkit`, `anthropics/skills (pdf, xlsx)`, `lovell/sharp`

- Generates instant printable A4/A5 Digital Order Invoices & Appointment Slips (`/api/site-backend/:slug/receipt/:ref`).
- Provides 1-click Excel-ready CSV export (`/api/site-backend/:slug/export.csv`) for owners.
- Accepts base64-encoded customer uploads (e.g., Medical Prescription for online pharmacy, CAD/Site photo for contractors) saved safely under local site storage.

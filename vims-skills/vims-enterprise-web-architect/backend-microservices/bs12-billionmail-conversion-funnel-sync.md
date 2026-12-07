# BS-12: BillionMail Conversion Funnel & Real-Time Lead Sync Engine

## Purpose
Links every website's backend actions (Quick Desk enquiries, Time-Slot reservations, B2B RFQs, Cart orders, and verified Razorpay QR/Card payments) with SQLite conversion analytics and BillionMail (`vimal@vimsenterprise.com`) outbound tracking.

## Key Capabilities
1. **Unified Conversion Funnel Tracking**: Logs page views, enquiries, bookings, quotes, cart orders, and verified Razorpay receipts per `site_slug` inside `vims_site_backends.db`.
2. **BillionMail Outbound & Open/Click Sync**: Connects directly to `billionmail.vimsenterprise.com` (`vimal@vimsenterprise.com`) with multipart HTML tracking pixel (`/api/track/open/:id.gif`) and click redirect (`/api/track/click/:id`) so VIMS WebStudio updates `Viewed` / `Not Viewed` status live.

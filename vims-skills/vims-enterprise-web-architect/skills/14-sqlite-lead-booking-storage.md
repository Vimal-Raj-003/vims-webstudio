# Skill 14: SQLite Customer Lead & Booking Storage

## Goal
Persist every customer lead submitted on any generated client website reliably inside `vims_webstudio.db`.

## Schema (`client_enquiries`)
- `id` (`INTEGER PRIMARY KEY AUTOINCREMENT`)
- `site_slug` (`TEXT NOT NULL`)
- `business_id` (`TEXT`)
- `customer_name` (`TEXT NOT NULL`)
- `customer_phone` (`TEXT NOT NULL`)
- `customer_email` (`TEXT`)
- `requirement` (`TEXT`)
- `preferred_date` (`TEXT`)
- `message` (`TEXT`)
- `created_at` (`TEXT DEFAULT CURRENT_TIMESTAMP`)

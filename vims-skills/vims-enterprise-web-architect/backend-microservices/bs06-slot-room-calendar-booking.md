# Backend Skill 06: Slot, Room & Calendar Reservation Engine (`bs06-slot-room-calendar-booking.md`)
**GitHub Source**: `calcom/cal.com`

- Activated for hospitals, clinics, dental/optical centers, salons, spas, hotels, resorts, restaurants, and tours.
- Validates future/today dates, checks `(site_slug, service_name, booking_date, time_slot)` to prevent double-booking (`409 Slot Already Reserved`), and issues confirmed booking reference `#BKG-...`.

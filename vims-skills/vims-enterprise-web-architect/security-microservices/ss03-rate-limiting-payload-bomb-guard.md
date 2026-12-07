# Security Skill 03: API Rate-Limiting & Payload Size Guard (`ss03-rate-limiting-payload-bomb-guard.md`)
**GitHub Source**: `express-rate-limit/express-rate-limit`

- Applies sliding-window token-bucket rate limits per IP + endpoint so attackers cannot flood orders, bookings, or enquiries (`429 Too Many Requests`).
- Enforces strict request body size caps (`6 MB` max with upload, `64 KB` max for text JSON) to prevent memory-exhaustion DoS attacks.

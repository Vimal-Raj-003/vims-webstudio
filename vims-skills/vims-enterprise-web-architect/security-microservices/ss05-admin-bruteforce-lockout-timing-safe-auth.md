# Security Skill 05: Admin Brute-Force Lockout & Timing-Safe Auth (`ss05-admin-bruteforce-lockout-timing-safe-auth.md`)
**GitHub Source**: `better-auth/skills` & `nodejs/crypto (timingSafeEqual)`

- Compares Owner Admin PINs using constant-time `crypto.timingSafeEqual` to defeat side-channel timing attacks.
- Locks out any IP for 15 minutes (`429 Too Many Failed PIN Attempts`) after 5 consecutive wrong PIN attempts on `/admin-update`.

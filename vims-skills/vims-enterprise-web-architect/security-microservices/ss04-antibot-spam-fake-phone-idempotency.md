# Security Skill 04: Anti-Bot, Fake Phone & Duplicate-Order Shield (`ss04-antibot-spam-fake-phone-idempotency.md`)
**GitHub Source**: `arcjet/arcjet-js` & `wshobson/agents`

- Detects honeypot triggers, blocks bogus repeated-digit phone numbers (`0000000000`, `1111111111`, `9999999999`), and blocks SEO link-spam floods in enquiry messages.
- Enforces an idempotency fingerprint window so accidental double-clicks never create duplicate orders or enquiries.

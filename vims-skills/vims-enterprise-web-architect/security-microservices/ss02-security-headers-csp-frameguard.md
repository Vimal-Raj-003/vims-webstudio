# Security Skill 02: HTTP Security Headers & Frameguard (`ss02-security-headers-csp-frameguard.md`)
**GitHub Source**: `helmetjs/helmet` & `addyosmani/agent-skills (security-and-hardening)`

- Injects `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy` on every generated website and API response.
- Blocks clickjacking and MIME-sniffing script execution.

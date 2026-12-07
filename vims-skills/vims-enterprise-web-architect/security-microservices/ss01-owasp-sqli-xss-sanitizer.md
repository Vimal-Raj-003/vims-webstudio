# Security Skill 01: OWASP Top 10, SQLi & XSS Sanitizer (`ss01-owasp-sqli-xss-sanitizer.md`)
**GitHub Source**: `owasp/secure-agent-playbook` & `semgrep/skills (code-security)`

- Recursively strips `<script>`, inline `on*=` event handlers, `javascript:` URIs, null bytes, and prototype-pollution keys (`__proto__`, `constructor`, `prototype`) from all incoming JSON payloads.
- Enforces 100% parameterized SQLite prepared statements across every query so SQL Injection is mathematically impossible.

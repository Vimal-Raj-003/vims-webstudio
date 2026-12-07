# Security Skill 10: Zero Secret Leak & Security Audit Trail Logger (`ss10-zero-secret-leak-security-audit-log.md`)
**GitHub Source**: `getsentry/skills (security-review)` & `gitleaks/gitleaks`

- Guarantees zero API keys, SMTP credentials, or stack traces are ever embedded in client-facing HTML or error responses.
- Logs blocked attacks (XSS attempts, brute-force PIN failures, malicious upload blocks, rate-limit hits, path traversal attempts) into `vims_security_shield.db` (`security_audit_logs`).

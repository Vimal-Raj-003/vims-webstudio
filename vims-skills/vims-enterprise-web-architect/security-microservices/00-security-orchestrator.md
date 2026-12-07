# Master Security Shield Orchestrator (`00-security-orchestrator.md`)

## 1. Strict 4-Vault Isolation Law
- **Vault 1 (`../frontend-microservices/`)**: Frontend UI, Layouts, Palettes, Motion (`vimsSkillEngine.js`).
- **Vault 2 (`../backend-microservices/`)**: Pure Application Backend, DB, Cart, Booking, CRM (`vimsBackendSkillEngine.js`).
- **Vault 3 (`./security-microservices/`)**: Pure Security Hardening, OWASP Defense, Anti-Bot, Auth Lock & Country Privacy (`vimsSecuritySkillEngine.js`).
- Zero folder mingling and zero runtime state collision (`vims_security_shield.db` isolated SQLite audit trail).

## 2. Smart Business-Aware Security Activation
Every website receives foundational OWASP protection (`SS01–SS04, SS07, SS09, SS10`), PLUS conditional business-specific security shields:
- **Admin Brute-Force Lock (`SS05`)**: Activated ONLY when `needsOwnerAdmin === true`.
- **Magic-Byte Upload Malware Scanner (`SS06`)**: Activated ONLY when `hasFileUpload === true` (e.g., Hospital Prescription, Contractor Blueprint).
- **Healthcare HIPAA Privacy Lock / E-Commerce Price Tamper Lock (`SS08`)**: Enforces private medical headers for clinics/hospitals and strict server-side catalog pricing for online stores so attackers cannot modify item prices in browser DevTools.
- **Global Country Privacy Law (`SS09`)**: Automatically adapts legal privacy compliance to `TN/IN (DPDP Act)`, `US (CCPA / HIPAA)`, `DUBAI (UAE PDPL)`, `AU (Australian Privacy Act)`, `UK/EU (GDPR)`.

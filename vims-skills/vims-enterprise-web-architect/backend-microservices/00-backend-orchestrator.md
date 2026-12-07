# Master Backend Feature Orchestrator (`00-backend-orchestrator.md`)

## 1. Strict Folder & Runtime Separation Law
- **Frontend Vault**: Lives exclusively in `../frontend-microservices/` and `engine/vimsSkillEngine.js`.
- **Backend Vault**: Lives exclusively in `./backend-microservices/` and `engine/vimsBackendSkillEngine.js`.
- **Hosting / Deployment**: Strictly EXCLUDED from this vault (handled separately when requested).

## 2. Smart Feature-Based Backend Selection (Never Force One-Size-Fits-All!)
Every business across Tamil Nadu, US, Dubai, Australia, and future global regions MUST be analyzed dynamically before activating backend modules:

1. **Multi-Feature Combination Support (e.g., Hospital + Online Pharmacy)**:
   - If a Hospital/Clinic offers **Consultations ONLY** -> Activate `BS06 (Appointment Slot Booking)` + `BS04 (Appointment Admin)`. Keep `BS05 (Commerce Cart)` OFF.
   - If a Hospital/Clinic ALSO offers **Online Medicines / Pharmacy / Opticals / Health Packages** -> Activate **BOTH** `BS06 (Appointment Slot Booking)` **AND** `BS05 (Medicine E-Commerce Cart)` + `BS09 (Prescription Upload & Receipt)` + `BS04 (Unified Owner /admin)`.
2. **Conditional Admin Rule (`needsOwnerAdmin`)**:
   - Activate `/admin` CMS (`BS04`) **ONLY** when the business manages dynamic products/cart (`BS05`), appointment/room slots (`BS06`), or multi-stage B2B project quotes (`BS07`).
   - For simple informational / visiting-card / local desk businesses (`hasSimpleEnquiryOnly`), keep `/admin` CMS and Cart **OFF** — run lightweight `BS08` + `BS10` validated enquiry & instant alerts only!

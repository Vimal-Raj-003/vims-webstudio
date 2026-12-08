# MS8: 10-Year Senior Full-Stack Reviewer Agent & In-Place Pattern-Locked Editor (`UI-48`, `BS-14`)

## Purpose
Embeds a mandatory **10-Year Senior Full-Stack Website Architect & QA Reviewer Agent** inside VIMS WebStudio with full knowledge of all **102 Skills** (`20 Core .md` + `59 Frontend` + `13 Backend` + `10 Security` + `Universal Razorpay`), ensuring every generated or modified website is audited, auto-corrected, and stamped **Senior Agent Approved** BEFORE it is ever displayed to the user — and giving the user an **In-Place Modification Search/Prompt Bar** below the preview to edit words, headings, items, colors, or contact details while keeping the exact same design pattern, followed by an explicit **User OK Approval Gate** before any email is sent.

---

## Core Architecture
1. **Mandatory Pre-Display Senior Agent Audit & Auto-Fix Loop (`runSeniorArchitectReviewAndAutoFix`)**:
   - Inspects Frontend (Industry-to-Copy match, WCAG AA/AAA color & form contrast, double-star / apostrophe / filename / truncation typography glitches, local `/assets/` binary image dimensions & Hero-vs-Card non-repetition, floating-CTA clearance, 72px 1-row header) AND Backend/Security (SQLite catalog seeding, Cart/Booking/Quote endpoints, Razorpay QR/Card order routes, Google Map embed, Brochure PDF, DPDP/CCPA/PDPL Legal Policy Modal, OWASP headers).
   - Automatically generates fix instructions, mutates `lead` / `siteCustomEdits` / vertical overrides, and re-renders HTML until all checks pass (`approvedBySeniorAgent: true`).
2. **In-Place Pattern-Locked Modification Bar (`POST /api/modify-website`)**:
   - Keeps `themeVariant`, `layoutStyle`, `catalogLayout`, `fontHead`, and overall visual pattern **100% locked** (unless the user explicitly asks to switch layout) while applying natural-language edits (English or Tamil/Tanglish) to headlines, about story, find/replace words, offering titles/descriptions/prices, brand color hex, phone, email, or address.
3. **2-Stage Approval Gate (`Senior Agent OK` → `User OK` → `Send Email`)**:
   - Website is shown only after Senior Agent approval; email delivery is unlocked after the user reviews (and optionally tweaks via the bottom prompt bar) and clicks **✓ OK — Looks Good**.

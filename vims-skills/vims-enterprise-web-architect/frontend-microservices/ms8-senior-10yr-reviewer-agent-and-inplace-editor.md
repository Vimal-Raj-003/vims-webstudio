# MS8: 10-Year Senior Full-Stack Reviewer Agent, Anti-Slop Audit & In-Place Editor (`UI-48`, `UI-53`, `BS-14`)

## Purpose
Embeds a mandatory **10-Year Senior Full-Stack Website Architect & Anti-Slop Design QA Agent** inside VIMS WebStudio with full knowledge of all skills (`20 Core .md` + `Frontend Vault` + `13 Backend` + `10 Security` + `Universal Razorpay`), ensuring every generated or modified website passes both technical checks AND the **`unslop` Anti-Slop Design Audit** BEFORE display — plus providing the pattern-locked In-Place Modification Bar and **2-Stage Approval Gate**.

---

## Core Architecture
1. **Mandatory Pre-Display Senior Agent Audit & `unslop` Auto-Fix Loop (`runSeniorArchitectReviewAndAutoFix`)**:
   - **`unslop` Anti-Slop Design Audit (`FE-14`)**: Flags & auto-fixes generic AI patterns before release:
     - Repetitive AI stock buzzwords (`unleash`, `elevate`, `synergy`, `revolutionize`, `cutting-edge`, `seamless solutions`, `game-changer`)
     - Generic unbranded purple-blue default gradients (`#6366f1 -> #ec4899` unless matched tech)
     - Raw Unicode emoji icons cluttering primary CTA / payment buttons
     - Flat unstyled sections lacking Spectral pigment tokens (`--primary-tint`, `--hairline`), Dimensional Drawing radii (`--r-outer`, `--r-inner`), or `css-doodle` geometric texture depth
     - Cookie-cutter identical card grids missing vertical-locked Niche Craft (`Liquid Glass`, `Anatomy`, `Tegaki/Looseleaf`, or `MapToPoster`)
   - **Full-Stack Technical & Live DOM QA**: Checks industry-to-copy match, WCAG AA/AAA color & form contrast, local `/assets/` binary image dimensions, 72px 1-row header, zero text overlaps, SQLite backend & Razorpay HMAC-SHA256 verification, Google Map + Brochure PDF, Legal Policies modal, and OWASP headers.
   - Automatically applies fixes to `lead` / `siteCustomEdits` and rebuilds before issuing `approvedBySeniorAgent: true`.
2. **In-Place Pattern-Locked Modification Bar (`POST /api/modify-website`)**:
   - Keeps layout archetype, font pairing, and visual craft **100% locked** while applying natural-language edits (English or Tamil/Tanglish) to headlines, about story, find/replace copy, items, pricing, brand color hex, or contact info.
3. **2-Stage Approval Gate (`Senior Agent OK` → `User OK` → `Send Email`)**:
   - Website displays only after Senior Agent approval (`100/100`); client email unlocks after user reviews and clicks **✓ OK — Looks Good**.

# Skill 18: 1-Click Printable Company Profile & Rate Brochure (PDF)

## Goal
Allow B2B buyers, wedding families, and patients to print or save a clean A4 PDF brochure directly from the website.

## Rules
1. **`@media print` Stylesheet**: Hide floating buttons, mobile drawers, and map iframes during print; format header, company story, 6 core offerings, and verified contact details cleanly onto crisp white A4 pages.
2. **Brochure Trigger**: Include a `"Download / Print Brochure (PDF)"` action in the Offerings/Footer bar calling `window.print()` after ensuring all sections are visible.

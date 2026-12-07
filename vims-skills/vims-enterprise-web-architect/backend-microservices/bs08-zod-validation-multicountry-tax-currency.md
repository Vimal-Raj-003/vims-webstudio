# Backend Skill 08: Zod Input Validation & Multi-Country Tax/Currency (`bs08-zod-validation-multicountry-tax-currency.md`)
**GitHub Source**: `colinhacks/zod` & `dinerojs/dinero.js`

- Validates and sanitizes every incoming backend payload (name length, digits-verified phone, email format, honeypot anti-bot check, safe string bounds).
- Resolves global currency, tax label, tax rate, and timezone automatically (`TN/IN: ₹ GST`, `US: $ Sales Tax`, `DUBAI/AE: AED 5% VAT`, `AU: A$ 10% GST`, `UK: £ 20% VAT`, `EU: € VAT`, `SG: S$ 9% GST`, `CA: CA$`, `SA: SAR 15% VAT`).

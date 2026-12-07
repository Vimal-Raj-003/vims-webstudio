# Security Skill 08: Healthcare HIPAA Privacy & E-Commerce Price Integrity (`ss08-medical-hipaa-and-ecommerce-price-integrity.md`)
**GitHub Source**: `microsoft/hve-core` & `trailofbits/skills`

- **Healthcare Sites**: Applies `Cache-Control: private, no-store` and `X-Robots-Tag: noindex` on patient prescriptions, slips, and admin views.
- **E-Commerce Sites**: Ignores client-tampered `unitPrice` values whenever an item exists in `site_catalog_items`, strictly computing totals from verified server-side database prices.

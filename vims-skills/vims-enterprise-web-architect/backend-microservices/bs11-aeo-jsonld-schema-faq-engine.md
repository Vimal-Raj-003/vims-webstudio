# BS-11: AEO & Rich JSON-LD Schema Graph Engine (`coreyhaines31/marketingskills/schema`)

## Purpose
Equips every generated website with Answer Engine Optimization (AEO) and rich Google Structured Data (`@graph` combining industry-specific `LocalBusiness` subtype, `AggregateRating`, `OfferCatalog`, and `FAQPage`) plus auto-generated `/sitemap.xml` and `/robots.txt`.

## Key Capabilities
1. **Multi-Entity JSON-LD `@graph`**: Emits typed schema (`Hotel`, `Restaurant`, `Bakery`, `JewelryStore`, `MedicalClinic`, `Dentist`, `GroceryStore`, `ElectronicsStore`, `HomeAndConstructionBusiness`) with verified address, telephone, geo/locality, and opening hours.
2. **AEO `FAQPage` Graph**: Converts the business's interactive FAQs into machine-readable `Question` / `AcceptedAnswer` entities so Google AI Overviews, ChatGPT Search, and Perplexity cite the business directly.
3. **Automated Indexability**: Serves clean `/hosted/:slug/sitemap.xml` and `/hosted/:slug/robots.txt` per tenant.

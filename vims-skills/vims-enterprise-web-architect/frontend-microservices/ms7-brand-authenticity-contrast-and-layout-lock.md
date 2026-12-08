# MS7: Brand Authenticity, 100% WCAG Contrast & Precision Layout Lock (`UI-45`, `UI-46`, `UI-47`)

## Purpose
Guarantees agency-grade visual quality on 100% of generated websites across every industry and region — eliminating dark-on-dark / white-on-white contrast collisions, sliced/low-res graphic fragments, unrelated stock-photo pollution, Western bakery misclassification of Indian Mithai brands, duplicate copy bloat, uneven grid heights, and floating-button overlaps.

---

## `UI-45` — Brand-Harmonized Surface Palette & 100% WCAG Contrast Lock
1. **Industry-Appropriate Surface Mode**:
   - Food, Traditional Indian Sweets & Mithai (`indian_sweets_mithai`), Bakery, Grocery, Boutique & Silks, Healthcare, Dental & Opticals, Florist, Education, Pet Care, and Legal/Finance MUST default to warm ivory, soft cream, or crisp daylight surfaces (`isDarkSurface = false`) harmonized with the client's extracted `brandHex` (WCAG `>= 4.5:1`).
   - Dark obsidian surfaces (`dark-luxury`) are reserved strictly for Tech/SaaS, Nightlife/Media, or explicit odd-numbered alternate redesign editions (`themeVariant >= 1`).
2. **Zero Contrast Collision Law**:
   - Hero `<h1>`, section `<h2>/<h3>`, review author names, gallery captions, and filter pills MUST bind to theme-aware CSS contrast tokens (`color: var(--text)` or explicit dark-surface overrides) — NEVER bare `text-slate-950` on a dark background or faint `#cbd5e1` on a `#ffffff` card.
   - All `<input>`, `<select>`, and `<textarea>` controls inside white cards or modals MUST explicitly enforce `bg-white text-slate-900 placeholder:text-slate-400` so inherited light text NEVER produces white-on-white invisible form fields.

---

## `UI-46` — Authentic Client Asset, Product Name, Crisp Logo & Zero Stock-Pollution Lock
1. **Binary Image Header & Aspect-Ratio Gate**:
   - Every scraped client image (`PNG`, `JPEG`, `WebP`) is inspected at binary header level before saving to `/assets/`: require `width >= 240px`, `height >= 180px`, aspect ratio `0.42 <= width/height <= 2.65`, and `bytes >= 9500` so sliced wordmark strips (e.g., `"hna"` banner fragments), tiny badges, and 1px spacers are 100% rejected.
2. **Zero Unrelated Stock-Photo Pollution**:
   - Whenever a client's real website yields `>= 4` verified high-resolution product/brand photos, `photoList` (Hero & Visual Gallery) MUST display **100% authentic client photos ONLY** — zero Unsplash fallback stock photos appended into the client's gallery.
3. **Real Product Names & Dedicated `indian_sweets_mithai` Vertical**:
   - Traditional Indian Sweets, Mithai, Mysurpa, Halwa, Laddu & Savories brands MUST classify into `indian_sweets_mithai` (`Sweets & Gifting`), NEVER Western cake/croissant `bakery`.
   - Real scraped product titles (`structuredCards` and clean meaningful photo `alt` product labels from the client's live website) take priority over generic template item titles.
4. **Crisp Official Header Logo & Full Street Address**:
   - Display extracted official logos cleanly at `max-height: 46px; max-width: 175px; object-fit: contain` inside an uncramped container (`padding: 4px 10px`) without squashing horizontal wordmarks into a tiny square.
   - Extract and display the client's full street address + 6-digit PIN / ZIP code (`JSON-LD PostalAddress`, `<address>`, contact/footer address blocks) across the Top Bar, Contact Desk, Footer, and Schema.org graph.

---

## `UI-47` — Crisp Medium Copy, Deduplicated Story, Equal Grid Heights & Zero Floating-CTA Overlap
1. **Crisp Scannable Copy & Strict Paragraph Deduplication**:
   - Cap hero `<h1>` to balanced 2-line display typography (`md:text-[2.45rem] leading-[1.14]`), trim hero lead copy to `<= 210` characters, and deduplicate `aboutParas` via normalized alphanumeric fingerprint matching so identical meta/intro paragraphs NEVER repeat twice.
2. **Pixel-Matched Bento & Section Rhythm**:
   - Bento hero media grids MUST use explicit matched height (`lg:h-[400px] grid-rows-2`) where the primary left showcase spans `row-span-2 h-full` and the two right showcase cards fill `h-full` each — eliminating uneven bottom whitespace holes.
   - Maintain balanced medium vertical section spacing (`py-11 md:py-14`, `space-y-11`) without redundant duplicate hero chip rows.
3. **Zero Floating-CTA Overlap**:
   - Compact the floating quick-action pill (`bottom-3.5 right-3.5`, `px-3.5 py-2`), auto-dock cleanly away from form submit buttons on mobile/desktop, and reserve `pb-20` footer clearance so `Confirm Now` and `↑ Back to Top` are never covered.

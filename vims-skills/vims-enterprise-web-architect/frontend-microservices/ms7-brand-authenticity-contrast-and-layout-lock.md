# MS7: Brand Authenticity, Spectral Harmony, Dimensional Spacing & Texture Lock (`UI-45`, `UI-46`, `UI-47`, `UI-52`)

## Purpose
Guarantees true human-agency polish on 100% of generated websites — using pigment-natural **Spectral (`rvanwijnen/spectral.js` pattern)** color mixing, mathematical **Dimensional Drawing (`enesozturk/dimensional-drawing` pattern)** radius/spacing harmony, pure-CSS **css-doodle** surface textures, hairline specular borders, authentic client imagery, and zero AI slop clutter.

---

## `UI-45` & `UI-52` — Spectral Pigment Harmony & Dimensional Spacing Lock
1. **Spectral Pigment-Natural Palettes (`rvanwijnen/spectral.js` pattern)**:
   - Derive natural pigment tints (`--primary-tint`), deep shaded ink tones (`--primary-deep`), chromatic 1px hairline borders (`--hairline`), and surface specular highlights (`--specular`) via linear-light pigment reflectance mixing from the client's extracted `brandHex` — replacing muddy digital gray-washed gradients.
   - Maintain industry-appropriate surface mode (`indian_sweets_mithai`, Bakery, Silks, Healthcare, Dental, Education, Grocery default to warm cream/ivory `isDarkSurface = false`; dark obsidian reserved for Luxury editions & Tech/Media).
2. **Dimensional Drawing Mathematical Rhythm (`enesozturk/dimensional-drawing` pattern)**:
   - Strict `4px / 8px` spatial unit (`--space-unit: 8px`) and explicit nested radius math (`R_outer = R_inner + padding`, e.g., `--r-outer: 24px`, `--r-inner: 14px`, `--pad-card: 10px`) so inner image corners align concentrically inside outer cards with balanced negative space and zero cramped padding.
3. **Pure-CSS `css-doodle` Geometric Textures & Hairline Micro-Craft**:
   - Render subtle ultra-fast pure-CSS textures (`.vims-tex-grid` architectural grid, `.vims-tex-weave` handloom diagonal grain, `.vims-tex-dots` organic micro-dot paper) paired with 1px hairline dividers (`border-color: var(--hairline)`) and top-edge specular card bevels (`inset 0 1px 0 var(--specular)`).
4. **Zero Contrast Collision & Clean CTA Iconography**:
   - Enforce theme-aware WCAG `>= 4.5:1` tokens across text, headers, review cards, and form inputs (`bg-white text-slate-900 placeholder:text-slate-400`).
   - Replace raw emoji symbols inside primary CTA/payment buttons with crisp inline vector SVGs (`0` emoji clutter in primary buttons).

---

## `UI-46` — Authentic Client Asset, Product Name, Crisp Logo & Zero Stock-Pollution Lock
1. **Binary Image Header & Aspect-Ratio Gate**:
   - Every scraped client image (`PNG`, `JPEG`, `WebP`) is inspected at binary header level before saving to `/assets/`: require `width >= 240px`, `height >= 180px`, aspect ratio `0.42 <= width/height <= 2.65`, and `bytes >= 9500` so sliced wordmark strips, map/COVID flyers, and tiny spacers are 100% rejected.
2. **Zero Unrelated Stock-Photo Pollution**:
   - Whenever a client's real website yields `>= 4` verified high-resolution product/brand photos, `photoList` displays **100% authentic client photos ONLY** — zero off-topic stock pollution.
3. **Real Product Names & Dedicated `indian_sweets_mithai` Vertical**:
   - Traditional Indian Sweets, Mithai, Mysurpa, Halwa, Laddu & Savories brands classify strictly into `indian_sweets_mithai`, NEVER Western bakery.
4. **Crisp Official Header Logo & Full Street Address**:
   - Display extracted official logos cleanly at `max-height: 46px; max-width: 175px; object-fit: contain` inside an uncramped container alongside verified street address + PIN/ZIP code.

---

## `UI-47` — Crisp Medium Copy, Deduplicated Story, Equal Grid Heights & Zero Overlap
1. **Crisp Scannable Copy & Paragraph Deduplication**:
   - Cap hero `<h1>` to balanced 2-line display typography, trim hero lead copy to `<= 210` characters, and deduplicate `aboutParas` cleanly.
2. **Pixel-Matched Bento & GSAP Motion Safety**:
   - Bento hero media grids match row height (`lg:h-[400px] grid-rows-2`), and staggered GSAP/ScrollTrigger reveals + stat counters strictly honor `prefers-reduced-motion: reduce` without blocking initial visibility.
3. **Zero Floating-CTA Overlap**:
   - Clean footer clearance (`pb-20`) with zero corner overlay collisions over submit buttons or back-to-top actions.

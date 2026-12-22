# MS9: Visual Framing, Portrait Face-Safe Cropping, Reduced-Motion & Live Functional QA Lock (`UI-49`, `UI-50`, `BS-15`)

## Purpose
Eliminates every visual, typographic, and runtime flaw before ANY website is shown or approved:
1. **Face-Safe & Head-Safe Image Framing (`UI-49`)**:
   - Every `<img>` inside a card, hero slider, gallery tile, or modal MUST use `object-cover object-[50%_20%]` (portrait/human-safe upper focal point) so faces and heads are NEVER sliced off at the top edge!
   - Strict zero-broken-image lock: every `<img src>` must load cleanly from `/assets/` (`naturalWidth >= 320`, `naturalHeight >= 220`), NEVER relying on lazy-unload or dead remote URLs.
   - Concentric nested border-radius (`R_outer = R_inner + padding`) prevents sharp media corners colliding with rounded cards.
2. **Zero Word Cutoff, Zero Text Overlap, Reduced-Motion & Console Cleanliness (`UI-50`)**:
   - Every rendered page is audited in Live Headless Chrome (both `1440px` desktop and `390px` mobile) for:
     - **Zero text overlap**: no two visible text/button elements have intersecting bounding boxes (`rectA` overlapping `rectB` > 4px).
     - **Zero word truncation / cutoff**: `scrollWidth <= clientWidth + 2` on buttons, badges, and headings.
     - **Verified WCAG AA/AAA Contrast (`>= 4.5:1`)** across computed light, dark, and Liquid Glass surfaces.
     - **Zero JS Console Errors & Graceful `prefers-reduced-motion`:** GSAP ScrollTrigger reveals & stat counters respect `@media (prefers-reduced-motion: reduce)` and degrade cleanly with zero runtime console errors even if external CDN latency occurs.
     - **Zero horizontal overflow (`0px`)** on desktop (`1440px`) and mobile (`390px`).
3. **Live Backend Functional Smoke Test (`BS-15`)**:
   - Executes real checks against backend endpoints (`/api/site-backend/:slug/manifest`, Razorpay key readiness, SQLite catalog sync, and enquiry route availability) before issuing `approvedBySeniorAgent: true`.
   - If ANY image is broken, ANY face/head is cropped, ANY text overlaps/cuts off, ANY contrast fails `< 4.5:1`, ANY JS error fires, or ANY Anti-Slop check fails, approval is strictly held back (`approvedBySeniorAgent: false`) and auto-fixed before release.

# MS9: Visual Framing, Portrait Face-Safe Cropping, Zero Text Overlap & Live Functional QA Lock (`UI-49`, `UI-50`, `BS-15`)

## Purpose
Eliminates every basic visual & functional flaw before ANY website is shown or approved:
1. **Face-Safe & Head-Safe Image Framing (`UI-49`)**:
   - Every `<img>` inside a card, hero slider, gallery tile, or modal MUST use `object-cover object-[50%_20%]` (portrait/human-safe upper focal point) so faces and heads are NEVER sliced off at the top edge!
   - Strict zero-broken-image lock: every `<img src>` must be verified as a loaded, high-resolution local `/assets/` file (`naturalWidth >= 320`, `naturalHeight >= 220`), NEVER relying on lazy-unload or dead remote URLs.
   - Zero extreme container aspect mismatch: hero & cards use balanced `16:10` / `4:3` containers (never extreme `21:9` narrow strips that slice subjects in half).
2. **Zero Word Cutoff, Zero Text Overlap & Verified Color Contrast (`UI-50`)**:
   - Every heading (`h1`, `h2`, `h3`), pill, nav item, card title, and button is measured in Live Headless Chrome for:
     - **Zero text overlap**: no two sibling visible text/button elements have intersecting bounding boxes (`rectA` overlapping `rectB` > 4px).
     - **Zero word truncation / cutoff**: `scrollWidth <= clientWidth + 2` on buttons, badges, and headings (no words awkwardly clipped off-screen).
     - **Verified WCAG AA/AAA Contrast (`>= 4.5:1`)**: computed foreground text color vs real rendered background color (including gradient/overlay backgrounds on dark banners & editorial luxury headers).
     - **Zero horizontal overflow (`0px`)** on both `1440px` desktop and `390px` mobile.
3. **Live Backend Functional Smoke Test (`BS-15`)**:
   - The 10-Year Senior Agent does not just read HTML strings — it executes a real live check against the website's backend endpoints (`/api/site-backend/:slug/manifest`, Razorpay key readiness, SQLite catalog sync, and enquiry route availability) before issuing `approvedBySeniorAgent: true`.
   - If ANY image is broken, ANY face/head is cropped, ANY text overlaps/cuts off, ANY contrast fails `< 4.5:1`, or ANY backend endpoint fails, the Senior Agent **strictly holds back approval** (`approvedBySeniorAgent: false`) and auto-fixes before re-testing!

# Skill 08: Unbreakable 1-Row Header & Mobile Hamburger Drawer

## Goal
Guarantee the header NEVER wraps into 2 or 3 rows on ANY screen width (including 780px Inspector previews and 360px phones).

## Non-Negotiable Rules
1. **Strict Single-Row Lock**: `<header>` inner flex container MUST use `flex items-center justify-between flex-nowrap h-[72px] gap-4`.
2. **Brand Block Cap**: Logo `max-h-[42px] max-w-[150px] shrink-0` + Business Name truncated cleanly (`max-w-[210px] sm:max-w-[260px] truncate`) so long company names never push navigation onto a new line!
3. **Short Clean Menu Labels ONLY**: Never dump raw scraped `<a href>` sentences (like `"Sangam Hotel, Thanjavur"`) into the navbar! Always use crisp 1-word labels: `Home`, `About`, `Services` (or `Rooms` / `Products` / `Menu`), `Gallery`, `Contact`.
4. **Responsive Breakpoint (`lg:flex` vs Mobile `☰` Drawer)**:
   - Desktop (`>= 1024px`): Show single-row horizontal nav links + compact Call CTA.
   - Tablet / Inspector / Mobile (`< 1024px`): Hide horizontal links cleanly (`hidden lg:flex`) and display a crisp **Hamburger Menu Button (`☰`)** that opens a smooth slide-over Drawer with all 5 page links, language toggle, and direct Call/WhatsApp buttons!

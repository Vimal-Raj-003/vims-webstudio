# Microservice 2: Theme, Color Palette & Typography Engine (`ms2-theme-color-typography.md`)

## Registered Design-Token & Visual Style Skills (`#37, #41, #44, #46, #48, #49`)
- `ui-ux-pro-max` (`nextlevelbuilder/ui-ux-pro-max-skill` — 67 UI Styles, 96 Industry Color Palettes, 57 Google Font Pairings)
- `Figma UI Design Tokens` (`figma/mcp-server-guide` & `google-labs-code/stitch-skills/design-md`)
- `design-taste-frontend` (`Leonxlnx/taste-skill` — Soft UI, Glassmorphism, Editorial Minimalist)
- `superdesign-skill` (`superdesigndev/superdesign-skill` — Pre-code token harmony)
- `Glassmorphism / Soft UI / Editorial Luxury / Clean Clinical / Fresh Organic`

## Strict Industry Font + Color Recipe Table (NEVER Cross-Contaminate!)
| Vertical | Heading Font (`--font-head`) | Body Font (`--font-body`) | Surface (`--bg`) | Primary (`--primary`) | Accent (`--accent`) | Visual Surface Mode |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Hotel / Resort** | `Playfair Display` | `Plus Jakarta Sans` | `#FAF8F4` (Warm Ivory) | `#1E3A8A` or `#7C2D12` | `#B45309` (Warm Gold) | Glassmorphic Luxury |
| **Flower Shop / Florist** | `Cormorant Garamond` | `DM Sans` | `#FFF8FA` (Petal Blush) | `#BE185D` (Rose Pink) | `#15803D` (Botanical Leaf) | Soft Botanical Petal UI |
| **Boutique / Silks / Apparels** | `Cormorant Garamond` | `Plus Jakarta Sans` | `#FDF8F6` (Silk Cream) | `#881337` (Royal Maroon) | `#B45309` (Zari Gold) | Editorial Lookbook |
| **Grocery / Supermarket** | `Outfit` | `Plus Jakarta Sans` | `#F6FBF7` (Fresh Mint-White) | `#15803D` (Organic Green) | `#D97706` (Harvest Grain) | Crisp E-Commerce Clean |
| **Bakery / Sweet Stall** | `Fraunces` | `Plus Jakarta Sans` | `#FFFAF3` (Buttercream) | `#9A3412` (Warm Cocoa/Crust) | `#D97706` (Honey Caramel) | Warm Artisan Bakery |
| **Jewellery / Gold** | `Cinzel` | `Plus Jakarta Sans` | `#FCF9F2` (Champagne Ivory) | `#7F1D1D` (Regal Ruby) | `#B45309` (24K Gold) | Heritage Luxury |
| **Hospital / Clinic** | `Plus Jakarta Sans` | `Inter` | `#F4F9FD` (Sterile Ice) | `#0369A1` (Medical Blue) | `#0D9488` (Clinical Teal) | Calm Clinical High-Contrast |
| **Restaurant / Dining** | `Playfair Display` | `DM Sans` | `#FFF9F4` (Warm Parchment) | `#C2410C` (Saffron Spice) | `#B45309` (Brass Accent) | Culinary Warmth |
| **Tech / Startup / Studio** | `Space Grotesk` | `Inter` | `#F5F7FF` (Cool Slate) | `#4338CA` (Electric Indigo) | `#0891B2` (Cyan Pulse) | Modern Aurora Tech |
| **School / College** | `Merriweather` | `Plus Jakarta Sans` | `#F8FAFC` (Campus Paper) | `#1E3A8A` (Academic Navy) | `#D97706` (Honour Gold) | Structured Academic |
| **Salon / Spa / Wellness** | `Cormorant Garamond` | `Outfit` | `#FDF7FA` (Orchid Mist) | `#86198F` (Plum Velvet) | `#BE185D` (Rose Tint) | Luxe Studio Soft UI |
| **Industrial / Builders** | `Sora` | `Plus Jakarta Sans` | `#F4F7FB` (Steel White) | `#1D4ED8` (Cobalt Steel) | `#D97706` (Safety Amber) | Bold Precision Grid |

## Brand Color Respect Rule
If the business's existing website has an authentic extracted `brandHex` that passes WCAG 4.5:1 contrast, harmonize `--primary` with it ONLY when it suits the business's readability; never allow neon yellow/lime text on white backgrounds.

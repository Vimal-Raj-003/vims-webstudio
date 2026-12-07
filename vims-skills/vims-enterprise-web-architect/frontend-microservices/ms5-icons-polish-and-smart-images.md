# Microservice 5: Icons, Human Polish & Exact Item Image Engine (`ms5-icons-polish-and-smart-images.md`)

## Registered Polish, Icon & Anti-Slop Skills (`#38, #39, #42, #43, #45, #47`)
- `Lucide / Phosphor / Heroicons / Tabler Vector Icons` (`#42`) — Crisp inline SVG icons (ZERO emoji icons in nav/cards!)
- `Storybook` (`#38`) & `Relume / Stitch DESIGN.md` (`#39`) — Consistent card/section rhythm
- `frontend-design` (`anthropics/skills` — `#43`), `impeccable` (`pbakaus/impeccable` — `#45`), `baseline-ui` (`ibelick/ui-skills` — `#47`)

## Smart 2-Layer Exact Item Image Matcher (CRITICAL USER MANDATE)
Every generated website MUST display **100% business-accurate, item-specific photographs** stored locally inside `/assets/`:

### Layer 1: Authentic Business Assets First
- Always extract and persist the business's real official logo and verified high-resolution photographs from their existing website first (`photo-1.jpg`, `photo-2.jpg`, ...).

### Layer 2: Item-Matched HD Photography Backfill (When Old Site Has Few/Broken/No Photos)
When a business has no website yet or its old 2000s site has fewer than 6 usable photos, fetch and locally persist **exact item-matched HD photographs** into `/assets/item-*.jpg` tailored to that exact shop's offerings — NEVER generic office/laptop stock photos:
- **Boutique / Silks / Apparels**:
  - Item 1: *Kanchipuram / Banarasi Silk Sarees*
  - Item 2: *Designer Salwar Kameez & Churidars*
  - Item 3: *Festive Embroidered Kurtis*
  - Item 4: *Men's Tailored Cotton & Linen Shirts*
  - Item 5: *Bridal Lehenga & Festive Ethnic Wear*
  - Item 6: *Custom Blouse & Tailoring Studio*
- **Grocery / Supermarket / Provisions**:
  - Item 1: *Pulses, Toor Dal, Moong Dal & Whole Payaru*
  - Item 2: *Aged Ponni & Basmati Rice Bags*
  - Item 3: *Whole Spices, Turmeric, Chilli & Masala*
  - Item 4: *Cold-Pressed Gingelly, Groundnut & Coconut Oil*
  - Item 5: *Premium Cashews, Almonds & Dry Fruits*
  - Item 6: *Farm-Fresh Vegetables & Daily Essentials*
- **Flower Shop / Florist**:
  - Item 1: *Fresh Red & Pastel Rose Bouquets*
  - Item 2: *Traditional Wedding & Temple Flower Garlands*
  - Item 3: *Luxury Orchid & Lily Table Arrangements*
  - Item 4: *Stage & Event Floral Backdrops*
  - Item 5: *Custom Gift Hampers & Floral Boxes*
  - Item 6: *Daily Fresh Loose Blooms & Pooja Flowers*
- **Bakery / Sweet Stall**:
  - Item 1: *Fresh Cream Celebration & Black Forest Cakes*
  - Item 2: *Hot Oven-Baked Veg, Paneer & Egg Puffs*
  - Item 3: *Artisan Croissants, Breads & Buns*
  - Item 4: *Handmade Butter Cookies & Biscuits*
  - Item 5: *Pure Ghee Traditional Sweets & Halwa*
  - Item 6: *Savory Mixture, Murukku & Evening Snacks*
- **Hotel / Jewellery / Hospital / Restaurant / Tech / School / Salon / Industrial**:
  - Each vertical receives its own verified, item-accurate HD photography persisted locally in `/assets/`.

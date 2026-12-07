# Microservice 3: UI Component Libraries Registry (`ms3-ui-component-libraries.md`)

## Registered Component Skills (`#1–#11, #14–#23, #50`)
1. `Shadcn UI` (`shadcn-ui/ui`) — Clean bordered cards, badges, dialogs, tabs
2. `Aceternity UI` (`secondsky/claude-skills/aceternity-ui`) — Radial mouse-tracking spotlight cards, subtle aurora hero glow, bento cards
3. `Magic UI` (`magicuidesign/magicui`) — Infinite smooth customer/specialty marquee, animated stat number ticker, subtle shimmer primary CTA
4. `21st.dev UI` (`21st-dev/skill`) — Crisp modern hero badges, feature pill strips, pricing/pack cards
5. `Origin UI` (`origin-space/originui`) — Clean input groups, search bars, structured filter pills
6. `Cult UI` (`nolly-studio/cult-ui`) — Tactile card headers & micro-badges
7. `Motion Primitives` (`ibelick/motion-primitives`) — Smooth tab & modal transitions
8. `Eldora UI` (`karthikmudunuri/eldoraui`) — Trust ribbon & bento callouts
9. `React Bits` (`DavidHDev/react-bits`) — Subtle interactive counters & tag chips
10. `Hover.dev` — Tactile card lift & image zoom-on-hover cards
11. `Uiverse` (`uiverse-io/galaxy`) — Tactile micro-interaction buttons
12. `Material UI (MUI)` / `DaisyUI` (`saadeghi/daisyui`) — Pack-size pills (`250g`, `500g`, `1kg`), status chips
13. `Radix UI` / `Headless UI` — Accessible keyboard-safe modal dialog, `<details>` FAQ accordions, category tabs
14. `Chakra UI` / `Mantine UI` (`mantinedev/skills`) — Live instant catalog search bar & clean appointment/order form inputs
15. `Ant Design (AntD)` / `HeroUI` / `Flowbite` / `Preline UI` / `HyperUI` / `Park UI` / `Ark UI` / `PrimeReact` — Enterprise specification tables, process steps, and executive footers

## Strict Component Pairing Law (Choose ONLY Matching Components!)
- **Grocery / Supermarket (`ecommerce-pack-card`)**:
  - Uses `Shadcn/Origin` crisp product cards + `Mantine` live instant item search box (`Search Dal, Rice, Oil, Spices...`) + `DaisyUI` pack-weight selector pills (`500g` / `1kg` / `Bulk`) + `Fresh In Stock` badge. NO Spotlight glow or 3D tilt!
- **Boutique / Jewellery (`spotlight-lookbook-card`)**:
  - Uses `Aceternity` subtle radial cursor-spotlight cards + fabric/purity tags (`Pure Zari`, `Designer Cut`, `22K BIS`) + `Magic UI` customer love marquee + `GLightbox` fabric/jewel zoom.
- **Flower Shop / Bakery / Restaurant (`artisan-sensory-card`)**:
  - Uses `Hover.dev` warm tactile showcase cards + freshness tags (`Fresh Cut Today`, `Oven Fresh`, `Chef Signature`) + `Magic UI` specialty ticker strip + occasion/menu filter pills.
- **Hotel / Resort (`suite-hospitality-card`)**:
  - Uses `Shadcn/Origin` room & hall cards + amenity chips + direct front-desk check-in bar + `Radix` detail modal.
- **Hospital / School (`clinical-structured-card`)**:
  - Uses `Radix/Headless` accessible department cards & accordions + `Mantine` clean appointment slot form. Strictly NO marquee distractions!
- **Tech / Industrial (`bento-spec-card`)**:
  - Uses `Aceternity/AntD` technical capability cards + `Magic UI` animated number counters + specification modal.

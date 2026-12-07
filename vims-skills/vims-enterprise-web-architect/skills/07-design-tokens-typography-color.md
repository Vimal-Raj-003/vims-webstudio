# Skill 07: Design Tokens, Color Harmony & Typography

## Goal
Apply disciplined 60-30-10 color balance and optical typography scale like a senior agency art director.

## Rules
1. **60-30-10 Color Ratio**:
   - **60% Neutral Canvas**: Soft warm alabaster (`#FAF8F5`) or crisp porcelain (`#F6F8FC`) — never harsh neon backgrounds.
   - **30% Deep Contrast Surface**: Rich obsidian/navy/espresso (`--dark`) for top bar, dark callouts, and 4-column footer.
   - **10% Brand Primary & Accent**: Extracted client brand hex (`brandHex`, darkened/adjusted if luminance > 0.72 so white button text ALWAYS has >= 4.5:1 WCAG AA contrast!).
2. **Font Pairing**:
   - Luxury / Hospitality / Food: `Playfair Display` or `Cormorant Garamond` headings + `Plus Jakarta Sans` UI/body.
   - Healthcare / Corporate / Industrial: `Space Grotesk` or `Outfit` headings + `Plus Jakarta Sans` body.
3. **Proportional Scale**: H1 `clamp(2.1rem, 3.6vw, 3.2rem)`, H2 `clamp(1.65rem, 2.5vw, 2.25rem)`, Body `15.5px–16.5px` with `1.68` line-height.

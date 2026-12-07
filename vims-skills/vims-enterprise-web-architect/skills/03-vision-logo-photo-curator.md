# Skill 03: Vision Logo & Photo Art Curation

## Goal
Ensure every visual asset on the generated website looks crisp, intentional, and high-resolution.

## Rules
1. **Single Official Logo**: Select the highest-scoring header/brand logo (`naturalWidth >= 28px`, non-social icon). Render inside a clean optical container (`max-height: 44px`, `max-width: 165px`, `object-fit: contain`) so neither wide nor square logos distort the navbar.
2. **Strict Junk Rejection**: Exclude 1px spacers, spinners, social icons, blurred thumbnails (`< 3.2KB`), captcha images, and duplicate URLs.
3. **Role Assignment**:
   - **Hero Visual**: Largest clean horizontal photograph (`bytes` / `area` rank #1).
   - **Offering Cards**: Pair distinct verified photos across cards; if fewer than 3 real photos exist, use clean editorial accent top-bars rather than repeating the same 1 photo 6 times!
   - **HD Gallery**: Display all verified unique business photos with GLightbox zoom.

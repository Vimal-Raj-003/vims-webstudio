# Skill 12: Anti-AI-Slop & Senior Human Craft Checklist

## Goal
Ensure every tiny micro-detail looks inspected by a perfectionist human designer.

## Micro-Detail Rules
1. **Date Pickers Locked to Today**: Set `min="YYYY-MM-DD"` (today's date) on all Check-In / Appointment / Delivery date inputs so users can never pick past years!
2. **Contrast Safety**: Check hex luminance of extracted `brandHex`; if too light (`> 0.72`) or near-white, automatically darken to a rich accessible shade so white text never vanishes.
3. **Card Symmetry**: Use `flex flex-col justify-between h-full` on all grid cards so bottom action rows align horizontally across every row.
4. **Zero Broken Images**: Attach graceful `onerror` handlers on all `<img>` tags so if an asset ever fails, its wrapper collapses cleanly instead of showing a broken-image icon.
5. **Clean Phone Formatting**: Strip duplicate semicolons; format `tel:` links with clean dialable digits and display human-readable spacing.

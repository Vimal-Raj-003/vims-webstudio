# Skill 17: Live Embedded Interactive Map & Business Hours

## Goal
Embed a real interactive map directly inside the Contact & Directions page — not just an external text link.

## Rules
1. **Live Map Iframe**: Render `<iframe src="https://maps.google.com/maps?q=<BusinessName+Address>&t=&z=15&ie=UTF8&iwloc=&output=embed" loading="lazy">` inside a rounded, bordered map frame (`height: 300px`) right inside the Contact section!
2. **Live Operating Status Badge**: Compute local business hours status (`Open Today • 9:00 AM – 9:00 PM` or `24×7 Open` for Hotels/Hospitals) and display a subtle green pulse dot.
3. **Direct Turn-by-Turn Button**: Pair the embedded map with a `"Open in Google Maps App ↗"` button for mobile GPS navigation.

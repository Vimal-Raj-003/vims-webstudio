# Skill 11: Standalone Local Assets Persistence & Favicon

## Goal
Eliminate broken external hotlinks forever by persisting verified client assets locally inside the generated site folder.

## Rules
1. **Local `/assets/` Folder**: During site build, save the verified official logo (`assets/logo.<ext>`) and verified business photos (`assets/photo-1.<ext>` .. `assets/photo-N.<ext>`) directly inside `generated_websites/<slug>/assets/` and serve `/hosted/<slug>/assets/*` with proper MIME types!
2. **Custom Favicon**: Inject `<link rel="icon" href="...">` using the client's verified logo (or a clean generated SVG monogram data-URI matching their brand primary color when no logo exists) so the browser tab ALWAYS shows a crisp brand icon!

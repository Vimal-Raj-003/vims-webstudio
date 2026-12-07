# Skill 20: Automated Headless Chrome Visual QA & Self-Healer

## Goal
Verify every built website in a real headless Chromium viewport before presenting it as Ready.

## Automated Checks
1. **Desktop Viewport (`1280×820`)**:
   - Measure `<header>` height (`must be <= 92px` — proving strict 1-row navbar lock with zero multi-line wrapping!).
   - Verify `overflowPx === 0` (`scrollWidth <= innerWidth`).
   - Verify all rendered `<img>` elements have `naturalWidth > 0`.
2. **Mobile Viewport (`390×844`)**:
   - Verify mobile hamburger button (`#mob-menu-btn`) is visible and horizontal `overflowPx === 0`.
3. **QA Certificate Stamp**: Store `visualQaPassed: true`, `headerHeightPx`, `mobileOverflowPx: 0`, and `skillsAppliedCount: 20` onto `lead.liveAuditData` & `lead.pipelineSteps`.

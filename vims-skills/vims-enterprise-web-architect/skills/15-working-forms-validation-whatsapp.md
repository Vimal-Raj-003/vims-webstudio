# Skill 15: Working Forms, Validation, Spinner & WhatsApp Sync

## Goal
Make every form on the website behave like a real enterprise web application.

## Rules
1. **Inline Field Validation**: Highlight missing name or invalid phone (`< 7` digits) with a clear red border and friendly message — never submit empty forms!
2. **Anti-Spam Honeypot**: Include a hidden `website_hp` field so bots are silently blocked.
3. **Async Loading Spinner & Reference ID**: Disable button with `"Submitting..."` while calling `POST /api/site-enquiry/:slug`, then display the real stored Reference ID (`#ENQ-104`) + timestamp!
4. **Optional 1-Click WhatsApp Bridge**: Format international WhatsApp digits cleanly (`91` TN, `1` US, `971` Dubai, `61` Australia) with pre-composed item/date details.

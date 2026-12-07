# Security Skill 06: Safe File Upload Magic-Byte Malware Scanner (`ss06-safe-upload-magic-byte-scanner.md`)
**GitHub Source**: `sindresorhus/file-type` & `owasp/CheatSheetSeries`

- Verifies true binary file signatures (`FFD8FF` JPEG, `89504E47` PNG, `25504446` PDF, `52494646` WEBP) rather than trusting file extensions.
- Rejects disguised `.exe` (`MZ` header), PHP shells (`<?php`), HTML/JS (`<script`, `<svg`), and oversized payloads before touching disk.

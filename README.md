# Imageinfo — migrated to Manifest V3

Right-click any image → **Get image info** → format, dimensions, file size, MIME type and EXIF data (camera, date, exposure, ISO, aperture).

A Manifest V2 sample extension from Google's archive, migrated to Manifest V3, with five bugs from the original fixed. Full write-up: **[MIGRATION.md](MIGRATION.md)**.

| | |
|---|---|
| `extension/` | MV3 version, load unpacked in `chrome://extensions` |
| `mv2-original/` | original MV2 code, unchanged |
| `docs/mv2-to-mv3.diff` | every change |
| `test-images/` | images used for testing |

## Need the same for your extension?

Manifest V2 is deprecated in Chrome, and the Chrome Web Store no longer accepts MV2 extensions. I migrate them to Manifest V3: service worker, permissions, `declarativeNetRequest`, `chrome.scripting`, tested feature by feature.

## License

Original code © The Chromium Authors (BSD-style license, see file headers), distributed in `GoogleChrome/chrome-extensions-samples` under Apache 2.0 (`LICENSE`). ImageInfo, Binary Ajax and EXIF libraries © Jacob Seidelin, MIT (`extension/NOTICE`). Migration changes © 2026 Matvii Korovin, same licenses.

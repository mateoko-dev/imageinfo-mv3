# Imageinfo: Manifest V2 → V3 migration

**Source:** `Imageinfo` from Google's archived MV2 samples, [`GoogleChrome/chrome-extensions-samples/_archive/mv2/extensions/imageinfo`](https://github.com/GoogleChrome/chrome-extensions-samples/tree/main/_archive/mv2/extensions/imageinfo). Right-click an image → *Get image info* → a window with format, size, dimensions and EXIF data.

**Why it had to change:** Manifest V2 is deprecated in Chrome, and the Chrome Web Store no longer accepts MV2 extensions ([Chrome docs](https://developer.chrome.com/docs/extensions/mv2/devguide)), so an MV2 extension cannot be published or updated.

**Result:** the same features on Manifest V3, plus three bugs from the original fixed. Tested in Chrome for Testing 158.

- `mv2-original/` — the original, unchanged
- `extension/` — the migrated version
- `docs/mv2-to-mv3.diff` — the full diff

## What changed

| # | Area | MV2 (before) | MV3 (after) | Why |
|---|---|---|---|---|
| 1 | Manifest | `manifest_version: 2` | `3` | Required |
| 2 | Background | `background.scripts` (persistent page) | `background.service_worker` | MV3 has no background pages |
| 3 | Context menu | `contextMenus.create({ onclick })` at the top of the script | `create` inside `runtime.onInstalled`, clicks via `contextMenus.onClicked` | A service worker cannot pass `onclick`; it restarts often, and creating the menu on every start throws "duplicate id" |
| 4 | Permissions | `"tabs"`, `"http://*/*"`, `"https://*/*"` in `permissions` | `"contextMenus"` in `permissions`, hosts in `host_permissions`; `"tabs"` removed | Hosts moved to their own key in MV3; `tabs` was never needed (`tabs.getCurrent` and `windows.create` work without it), and it shows users a scary "read your browsing history" warning |
| 5 | Network | `XMLHttpRequest` with `overrideMimeType('text/plain; charset=x-user-defined')` to get bytes as a string | `fetch()` → `ArrayBuffer` → `Uint8Array` | The charset hack is a 2008 workaround; `fetch` is the MV3-era API and also works in service workers |
| 6 | IE code | `document.write()` of a VBScript block, `ActiveXObject` | Removed | Inline script injection is blocked by the MV3 content security policy, and the code was dead anyway |
| 7 | Window URL | `'info.html#' + srcUrl` | `'info.html#' + encodeURIComponent(srcUrl)` | Image URLs containing `#` were cut off |
| 8 | Minimum Chrome | `6.0.0.0` | `102` | MV3 service worker baseline |

`BinaryFile` and `BinaryAjax` keep their old interfaces, so the EXIF parser (`exif.js`, 615 lines) did not need to change.

## Bugs found in the original and fixed

| Bug | Cause | Fix |
|---|---|---|
| Progressive JPEGs show no width or height | The parser looked only for marker `FFC0` (baseline). Progressive JPEGs use `FFC2` | Accept every start-of-frame marker `FFC0–FFCF` except `C4`, `C8`, `CC` |
| A failed download leaves the "Loading…" spinner forever | No error callback was passed | Error state with a message (screenshot below) |
| Zero values are hidden (e.g. `Flash: 0`) | `if (data[key])` treats `0` as missing | Explicit check for `undefined`, `null`, empty string |
| Corrupt JPEG can loop forever | A segment length of `0` never advances the offset | Stop when a segment length is below 2 |
| File size empty on gzip / chunked responses | Size came from `Content-Length` | Size from the downloaded byte count |

Reproduced the progressive JPEG bug by running the original parser on the test image:

```
MV2 original photo.jpg        width 1200  height 800
MV2 original progressive.jpg  width 0     height 0     ← bug
MV3          progressive.jpg  width 1200  height 800
```

## Tests

Loaded `extension/` unpacked in Chrome for Testing 158 (headless, Playwright) and opened the info window for four images served locally:

| Image | Result |
|---|---|
| `test-images/photo.jpg` (baseline JPEG with EXIF) | Format, 1200×800, MIME, 19 314 bytes, all 10 EXIF fields |
| `test-images/progressive.jpg` | Same, dimensions now shown |
| `test-images/pic.png` | Format, 1200×800, MIME, size |
| `missing.jpg` (404) | Error message instead of endless loader |

Service worker registers, the context menu exists after install, no errors on the extension pages.

![Result](docs/mv3-result.png)

## Not changed on purpose

- **Host permissions stay broad** (`http://*/*`, `https://*/*`). The info window downloads the image from whatever site it is on. A narrower option is `optional_host_permissions` with a permission prompt on first use; it adds a click for the user, so it's left as a follow-up.
- **UI and texts** are the original. A migration should change behaviour only where MV3 requires it or where it fixes a bug.

## Migration checklist used

1. Manifest: version, background, permissions vs host permissions, `action` instead of `browser_action`/`page_action` (not used here).
2. Background page → service worker: no DOM, no `window`, no global state that must survive, listeners at the top level, one-time setup in `onInstalled`.
3. Remote and inline code: none allowed; `eval`, `new Function`, injected scripts.
4. `webRequestBlocking` → `declarativeNetRequest` (not used here).
5. `chrome.extension.getBackgroundPage()` / `getViews()` → messaging or storage (not used here).
6. `tabs.executeScript` / `insertCSS` → `chrome.scripting` (not used here).
7. XHR in the background → `fetch`.
8. Test: install, update, worker restart, each feature, error paths.

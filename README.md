# Andiamo in Italia

A countdown to our family trip to Italy, live at **https://italy.gaudian.dev**.

The flight leaves Saturday, May 29, 2027 at 8:20 PM Central (CDT, UTC−5). Everyone sees the same countdown, whatever their time zone.

It's a plain static site with no build step:

| File | What it does |
| --- | --- |
| `index.html` | Page markup and the coastline illustration |
| `styles.css` | All styling |
| `app.js` | Countdown, phrase of the day, home-screen instructions, service worker registration |
| `phrases.js` | Travel phrases with pronunciations. Add or edit them here |
| `manifest.webmanifest`, `icons/` | Makes the site installable as an app (PWA) |
| `sw.js` | Lets the page work offline. **Bump `VERSION` when you change any file** |
| `CNAME` | Custom domain for GitHub Pages |

## Run locally

```powershell
python -m http.server 8080
```

Then open http://localhost:8080.

## Deploy to GitHub Pages

1. Push `main` to GitHub.
2. In the repo, open **Settings → Pages**. Set **Source** to *Deploy from a branch*, then choose `main` and `/ (root)`.
3. Under **Custom domain**, make sure it says `italy.gaudian.dev`. The `CNAME` file fills this in.
4. At your DNS provider for `gaudian.dev`, add this record:

   | Type | Name | Value |
   | --- | --- | --- |
   | CNAME | `italy` | `camgaudian.github.io` |

5. Once DNS resolves, which can take a few minutes up to an hour, tick **Enforce HTTPS** on the Pages settings screen. The service worker and app install need HTTPS.
6. Recommended: verify `gaudian.dev` under your GitHub **account** settings (**Settings → Pages → Add a domain**). This stops anyone else from claiming your subdomains on GitHub Pages.

## Changing things

- **Departure time:** edit `DEPARTURE` at the top of `app.js`, and the visible date in `index.html`.
- **Phrases:** edit `phrases.js`. The CAPITALIZED syllable is the stressed one.
- **Icons:** `icons/icon.svg` is the source. The PNGs are renders of it at 512, 192 and 180 px.

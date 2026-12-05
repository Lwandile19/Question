# Flowers That Never Die

> Unfortunately, this is how I flirt...

Five neon roses, a little question, and heart-shaped fireworks. An interactive love confession with hand-drawn SVG flowers and Canvas particles. The site runs offline and needs only a modern browser.

## Run locally

Clone the repository and open `index.html` in your browser.

```sh
git clone https://github.com/danielolafisoye/FlowersThatNeverDie.git
cd FlowersThatNeverDie
```

If you prefer to serve the site over HTTP, run this from the repository folder with Python 3 installed.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [http://127.0.0.1:8000](http://127.0.0.1:8000) and press **Ctrl+C** in the terminal when you're done.

## Play and record

1. Let the bouquet draw itself. Tap or click a rose or floating heart to make it burst.
2. Tap the heart below the opening message. The bouquet moves up and particles form a heart as the question appears.
3. Choose **Yes ♡** to trigger the fireworks and reveal the final message.

| Shortcut | Action |
| --- | --- |
| **R** | Replay from the beginning |
| **F** | Toggle fullscreen in supported browsers |
| **H** | Hide or show playback controls |

For a Reel or TikTok, use a **9:16** portrait viewport. Hide the utility controls with **H** or the top-right recording icon, replay with **R**, and capture with your device's screen recorder. On a touchscreen, tap the top-right corner to restore the controls. The heart and **Yes ♡** buttons stay available in recording mode.

The site follows your system's reduced-motion preference. Drawing and typing effects appear immediately, and the scenes remain interactive.

## Customize the experience

| File | What to edit |
| --- | --- |
| `index.html` | Opening and final messages, button labels, and SVG colour gradients |
| `bouquet.js` | Petal paths, stem and leaf shapes, rose placement, and drawing timings |
| `styles.css` | Palette, typography, responsive layout, and CSS animations |
| `script.js` | Question text, scene timing, particle counts, and firework effects |

If you change the final message in `index.html`, also update `copy.ending` in `script.js` so the screen reader announcement matches.

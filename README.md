# Hana — Web Developer & AI Engineer Portfolio

A Vite + vanilla HTML/CSS/JavaScript portfolio using GSAP + ScrollTrigger and Lenis. No frontend framework.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL Vite prints (normally `http://localhost:5173`). Designed primarily for desktop Chrome at 1440×900.

## Avatar frame source and limitations

The supplied `turn.mp4.gif` is a 16-frame GIF (358×267 px), not an MP4. Every source frame is exported as WebP in `public/assets/frames/`, and `public/assets/frames.json` records its source frame, estimated gaze angle, and kind. `center.webp` uses source frame 0.

The contact sheets are in the project root:
- `contact-sheet-every-2nd.jpg` — every second source frame, cropped closer to the face.
- `contact-sheet-all.jpg` — all 16 source frames.

The GIF is a short partial gaze sweep, not a complete 360° head-turn recording. It contains frontal, up, upper-right, right, lower-right, down, lower-left and left poses, but no distinct upper-left pose. No separate center→upper→center spoke sequence is present. The exported frame set preserves all 16 source frames; it does not invent extra in-between source images.

The source uses a dithered yellow background rather than a single perfectly flat RGB value. The representative dominant border colour measured from frame 0 is `#FBBD21` (RGB 251, 189, 33), used for the page and canvas wall.

## Replace project / experience placeholders

The three project cards and timeline are starter concepts, clearly labelled as such. Replace their names, descriptions, roles, stacks, years, and experience rows in `index.html` with verified details before publishing. The resume button is currently represented by the hero work CTA because no resume file was supplied.

## Tracking implementation

- Canvas draws only preloaded WebP stills; the GIF is never played or sought in the browser.
- One opaque still is drawn per render tick, with nearest-angle lookup at half-degree steps conceptually represented by nearest frame-angle selection.
- Shortest-path angle easing and a 420°/s speed cap are used.
- `window.runTrackingTest()` runs a deterministic 60-tick, 1/60-second test and prints the selected frame sequence to the console.
- Reduced-motion users get the center still and no Lenis smooth scrolling.

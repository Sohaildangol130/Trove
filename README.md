# Doodle Away

*a free playground to draw!*

A shared paper page, projected on a wall or a big TV, that people doodle on with their hands in
the air. A webcam watches the people in front of it, MediaPipe tracks their hands, and p5.js turns
the movement into felt-tip marker lines. Every finished page goes to the gallery, where you can
watch it being drawn again.

HvA playground project.

> The site root (https://aleeeksanndraa.github.io/gesture-playground/) now opens **Trove**, the house.
> Doodle Away lives at `doodle-away.html`.

> Also in this repo: **[Trove](puzzle-board/)**, a glass puzzle board that visitors add
> photos to from their phones, turned with the same hand tracking.

## Run it

No build step, and everything is in the repo (MediaPipe model, fonts, libraries), so it also works
offline at an exhibition.

- **Mac:** double-click `Start Playground.command`. It starts a small local server and opens Chrome.
  The first time, right-click it and choose Open, because macOS asks about files from the internet.
- **Anywhere:** `python3 -m http.server 8000` in this folder, then open http://localhost:8000/doodle-away.html in Chrome.

The camera only works on `localhost` or over `https`, so always open it through the local server,
not as a file.

- `doodle-away.html`: the wall. Put it on the projector or TV, fullscreen (press F).
- `gallery.html`: the scrapbook gallery. New pages appear live.

## How to play

One or two hands can draw at the same time: one person's two hands, or two people with one hand
each. The tracker never follows more than two hands.

| Gesture | What it does |
| --- | --- |
| ☝️ point with your index finger | draw: the fingertip is the pen (each hand has its own marker colour) |
| ✊ fist, or a relaxed hand | lift the pen to move somewhere else |
| 🖐 open hand | erase |
| 👍 thumbs up on every hand in view, held 1.5 s | save the page to the gallery and start a fresh page |

### The window

Pinch with both hands (thumb on index finger), hands close together, then pull them apart, like
stretching something open. A window tears open in the paper between your hands. Let go and it stays
open. To close it, pinch both hands at the window again and push them together.

Inside the window everything is real: the live camera in full colour, lined up like a mirror, and
every doodle on the page turns into a glossy 3D tube with its own shadow, as if the drawings were
physical objects in the room. Lines you draw while the window is open appear inside it too.

To change colour, rest your fingertip on one of the markers in the tray at the bottom of the page.
How close your hand is to the camera sets the line width a little.

After 90 seconds with nobody in view, the page is saved and a fresh one starts, so the wall can run
unattended. Change this in `js/config.js`.

### Speed

Hand tracking runs on every new camera frame, separately from drawing, on small 640×480 frames
with the GPU. The fingertip goes through a One Euro filter: steady when your hand is slow, close
behind it when you move fast. If tracking misses a frame or two, the line carries on instead of
breaking. Press `D` to see the tracking speed; on a recent laptop it should say GPU and 30+ fps.

### Keys

`F` fullscreen · `C` camera preview · `S` save · `N` save & new page · `X` clear without saving ·
`H` hide the how-to note · `D` speed info · `W` open/close the window. The mouse also draws, for testing.

## How it fits together

```
webcam (640×480) ─► MediaPipe HandLandmarker (max 2 hands, GPU, every camera frame)
        ─► js/gestures.js   classify each hand, keep its identity, One Euro filter on the fingertip
        ─► js/app.js        p5.js wall: markers, eraser, save
        ─► js/store.js      save {PNG, stroke data} ─► gallery.html (scrapbook + replay)
```

The look (paper, pencil frame, marker title, margin doodles) is plain HTML/SVG/CSS in `doodle-away.html`,
`css/style.css` and `js/doodles.js`, so it is easy to restyle. Fonts are Patrick Hand and Gaegu
(SIL Open Font License), in `fonts/`.

Drawings are saved as a PNG plus the raw stroke data (points, width, time). The gallery uses the
stroke data to replay the drawing. `js/render.js` draws strokes the same way on the wall and in
the gallery.

## Online gallery

Out of the box, drawings are stored in the browser on the wall computer (IndexedDB), and
`gallery.html` on the same computer updates live.

To put the gallery online, use a free [Supabase](https://supabase.com) project and host the folder
on any static host (GitHub Pages, Netlify, Vercel):

1. Create a Supabase project. In the SQL editor, run:

   ```sql
   create table drawings (
     id text primary key,
     created_at timestamptz default now(),
     image_path text not null,
     strokes jsonb,
     width int, height int, people int
   );
   alter table drawings enable row level security;
   create policy "anyone can read"   on drawings for select using (true);
   create policy "wall can insert"   on drawings for insert with check (true);
   ```

2. Under Storage, create a **public** bucket called `drawings`, and allow `insert` for the `anon` role.
3. Put the project URL and anon key in `js/config.js`.

The Supabase adapter in `js/store.js` has not been tested against a live project yet.

## Tuning for the space

- `reachMargin` in `js/config.js`: how much of the camera frame covers the page.
- `minBrush` / `maxBrush`: marker width range.
- Gesture thresholds live in `classify()` in `js/gestures.js`, and the smoothing in `OneEuro`
  (`minCutoff` lower = steadier, `beta` higher = less lag). Tune with the real camera and light.
- Put the camera just above or below the projection, at chest height, facing the people.
  Even front light helps tracking more than a better camera.

## Libraries

- [MediaPipe Tasks Vision](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker) 0.10.14
- [p5.js](https://p5js.org) 1.9.4
- Fonts: Patrick Hand, Gaegu (via Fontsource)

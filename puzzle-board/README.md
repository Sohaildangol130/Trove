# Trove: glass puzzle board

*Made of everyone's memories, kept lit by the next person.*

A big shared board, on a laptop, TV or projector, made of glass puzzle pieces. Visitors scan the QR
code on the board with their phone and get their own puzzle piece. They fill it with a photo, draw on
it, add stickers and send it. A second later it pops up big on the board and then settles into the
puzzle. The board can be turned and zoomed with hand gestures in front of the webcam.

HvA playground project. Hand tracking is shared from the repository root (`js/gestures.js`).

## Run it

You need [Node.js](https://nodejs.org) (the LTS download). Nothing to install with npm.

- **Mac:** double-click `Start Puzzle Board.command` (the first time: right-click → Open).
- **Anywhere:** in this folder run `node server.js`, then open http://localhost:8080 in Chrome.

The terminal shows two addresses: the board (`localhost`) and the one for phones, which is also in
the QR code. Press F on the board for fullscreen.

### Getting phones connected

The phone page opens in the browser, no app to install. There are two ways for phones to reach
the laptop:

1. **Same Wi-Fi (simplest, works offline).** Phones on the same network as the laptop can scan
   and send. University Wi-Fi (eduroam) usually blocks phones from reaching a laptop, so at HvA
   turn on your phone's or laptop's **hotspot** and put the laptop and visitors on that, or bring a
   small travel router.
2. **Public link over mobile data.** Install Cloudflare's free tunnel once
   (`brew install cloudflared`), then start with `TUNNEL=1 node server.js`. After a few seconds the
   QR code switches to a `https://….trycloudflare.com` address that works from any phone, on any
   network. No account needed. The address changes every time you restart.

You can also set your own address for the QR code: `PUBLIC_URL=https://example.com node server.js`.

### Where things are saved

Every piece is a JPEG in `data/pieces/`, listed in `data/pieces.json`. To start a fresh board,
stop the server and delete the `data` folder. To keep an old board, rename the folder.

## Online, without the laptop (GitHub Pages + Supabase)

The house and the phone page also run as plain static files on GitHub Pages, with the photos in a
free Supabase project instead of the laptop server:

- house: https://aleeeksanndraa.github.io/gesture-playground/piece-of-home/
- phone: https://aleeeksanndraa.github.io/gesture-playground/piece-of-home/phone.html (the QR code on the house)

Setup, once: create a Supabase project, run `supabase.sql` in its SQL Editor, and put the Project
URL and the publishable (anon) key in `public/js/config.js`. On github.io the pages then use
Supabase (`public/js/api.js`); with the Node server on the laptop nothing changes. New pieces reach
an open house within about 3 seconds. Anyone with the link can add a piece; nobody can change or
delete one from the page (do that in the Supabase dashboard).

## New: the house

Open http://localhost:8080/house for the light version: an almost-house made of small translucent
puzzle pieces that hovers above a glossy floor in a warm haze. Low down the puzzle is nearly
assembled; higher up pieces come loose, tilt away and drift around it, and the whole thing keeps
gently gathering itself. Every piece of home lights up one puzzle piece (the front wall fills first).
The light is iridescent, amber, coral, rose, violet and a little blue, and it shifts as you turn the
house. Step inside and the walls hold still: every photo sits sharp on its puzzle piece in the walls
around you, lit by a flickering, fire-like light.

| | What it does |
| --- | --- |
| 🙌 hold up both open hands (start screen) | registers you as the player and the loose pieces gather into the house. From then on only your hands are followed; people moving behind you are ignored. After 15 s without your hands (`playerReleaseSeconds` in `config.js`) the house goes back to the start for the next person |
| 🖐 sweep an open hand (outside) | the pieces you pass blow away like in a wind and drift back into the house |
| ✊ fist and move (outside) | turn the house |
| 🖐 hold a hand on the ✕ (inside) | with a photo or a QR open, go back to the room; while drawing, finish (there is no round step-in / step-out button any more) |
| ✊✊ two fists, pull them apart (outside) | the camera moves up to the house as your fists separate; far enough apart and you go in. Open a hand halfway and it springs back. Only closed fists do this, not open palms |
| ✊✊ two fists, bring them together (inside) | the opposite: the camera backs off towards the door, then you step out. At a piece (its QR or photo open) the same move pulls the camera back from the piece and returns you to the room; open your hands halfway and it springs back. While drawing, it finishes the drawing |
| 🖐 open hand away from the middle (inside) | look around like a joystick: hold your hand left of the middle and the camera keeps panning left (same for right, up and down), faster the further out your hand is; back to the middle and it stops. Your hand is also the pointer: the piece under it lights up softly. Only an open hand moves the camera |
| ✊ close your fist on a piece and hold it for a second (inside) | the glow fills up, then it opens the piece under your hand. Two closed fists never open a piece (that is the zoom-out move), and a fist still closed from it doesn't count until you open that hand: the camera zooms up to it while the rest of the house fades, and the photo opens, or an empty place shows its own QR code right on the piece (closing plays it all backwards): the photo sent from it lands there, then you can draw on it |
| ☝️ point one finger (drawing) | draw on the new piece; open hand to move without drawing |
| mouse | move to stir, drag to turn, scroll or double-click to step in, scroll inside to look up and down, click a piece to open it, click an empty place inside for its QR, drag to draw |
| `I` or space | step in / out (on the start screen: begin) |
| `B` | back to the start screen / begin |
| `X` / `Shift+X` | add 60 / 300 test pieces (only on screen) |

Font: Montserrat, in `public/type/` (SIL Open Font License).

Photos have a topic (people, animals, food, places, nature, things, moments) chosen on the phone. Outside,
thin threads in the topic's colour tie together pieces about the same thing; they glow brighter as the
house comes apart. New pieces fly in like falling stars. Online, run `supabase.sql` again (or just its
three `alter table` lines) to store topics, chosen places and drawings.

## On the board

The puzzle is not a flat sheet: it bulges towards you like part of a ball, and when you bring two open palms together it
curls all the way up into a sphere. Guide cards on the left of the screen light up for the
gesture you are making; the QR code sits on the right.

| | What it does |
| --- | --- |
| ✋ open hand | just a pointer; nothing moves, a hint under your hand says what to do |
| ✊ fist (grab) | you hold the puzzle like a ball: move your hand and it turns with it, 360° in any direction, no limits; open your hand to let go, grab again to keep turning |
| ✊✊ two fists | pull them apart or push them towards the camera to come closer, bring them together to go back; twist them like a steering wheel to turn the puzzle |
| ☝️ finger circles | draw circles in the air with your index finger and the puzzle swirls round like a whirlpool |
| 👐 two open palms | bring them together to roll the puzzle into a sphere, pull them apart to open the wall |
| drop your hands | everything stays exactly where you left it |
| mouse drag / scroll | turn / zoom (shift-drag to slide) |
| `L` or space | switch wall ↔ sphere |
| `F` | fullscreen |
| `R` | reset the view |
| `C` | show or hide the small camera preview |
| `H` | show or hide the gesture guide |
| `D` | speed info (fps, pieces, draw calls, hand tracking) |
| `X` / `Shift+X` | add 60 / 500 test pieces (only on screen, not saved) |

A ring of small dots sits behind the puzzle (it becomes a shell of dots around the sphere). When a
new piece arrives, the dots next to it light up in the piece's colour.

The board never moves on its own: it stays where the last person left it. If you'd rather have it
drift slowly by itself when nobody is around (and switch between wall and sphere every 50
seconds), set `idleSeconds` in `public/js/config.js`, e.g. to 12.

The question, the idle times and more are in `public/js/config.js`.

## On the phone

1. **Your piece**: the shape you get is the next free spot in the puzzle, so it fits its neighbours.
2. **Make it**: add a photo (camera or library), then
   - ✋ **Move**: drag the photo or a sticker, pinch to zoom and turn;
   - ✏️ **Draw**: 8 colours, 3 sizes, undo;
   - ✨ **Stickers**: tap one to add it.
   The dark area outside the outline is cut off on the board.
3. **Send**: the board shows it big for a few seconds, then it flies into the puzzle.

## How it works

```
phone (phone.html)  ── POST photo ──▶  server.js  ── live event ──▶  board (board.html)
                                         saves to data/
```

- `server.js`: plain Node, no packages. Serves the pages, saves pieces, sends every new piece to
  the board right away (Server-Sent Events), and makes the QR code.
- `public/js/puzzle.js`: the puzzle shapes. Pieces fill a square spiral from the middle, so the
  puzzle grows outwards. Each edge gets a tab that fits the neighbour.
- `public/js/board.js`: the board in three.js. The glass look (curved edge, the picture bending
  under it, shine and bright rim) is drawn by one shader. All pieces share a few big textures, so
  the whole board is ~10 draw calls even with 500+ pieces. With `pieceTexture: 256` a normal
  laptop holds about 1,500 pieces; set it to 128 for more.
- `public/js/hands.js`: webcam + MediaPipe hand tracking. It uses the model, library and gesture
  code from the Doodle Away folder above (`../models`, `../vendor`, `../js/gestures.js`), so keep
  this folder inside the repo.
- `public/js/phone.js`: the phone editor. `public/js/dots.js`: the dotted ring.

Everything (three.js, MediaPipe, the model, the QR code maker) is in the repo, so the board also
runs without internet.

### Later, if you want it online

For an online version (people adding pieces from home, a weekly archive), the server can be swapped
for a hosted database like Supabase: the phone uploads the JPEG to its storage and the board
listens for new rows. The pages wouldn't change much; only the `fetch('/api/…')` calls and the
`EventSource` in `board.js` would.

## Brand

The product is called **Trove** (it used to be Piece of Home, and the house was called stories).
The glass wordmark is `public/img/trove-wordmark.webp`, cut from the brand export. Type is
Instrument Serif (headlines, the count, the tagline, in italic) and Google Sans (everything else),
both self-hosted in `public/type/`. Live links: `/trove/` and `/trove/phone.html`; the old
`/piece-of-home/` links keep working, so printed QR codes stay valid.

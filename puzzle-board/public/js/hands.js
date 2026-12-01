// Hand tracking for the board: webcam → MediaPipe HandLandmarker → gestures.
// The tracking and gesture recognition live in ../js/gestures.js at the repository root.
// With the Node server these live at /vendor, /models and /shared. As static files (GitHub Pages)
// they are three folders up, at the root of the repository.
import { online } from './api.js';
const ROOT = online ? new URL('../../../', import.meta.url).href : '/';
const { FilesetResolver, HandLandmarker } = await import(ROOT + 'vendor/tasks-vision/vision_bundle.mjs');
const { HandTracker, G } = await import(online ? ROOT + 'js/gestures.js' : '/shared/gestures.js');

export { G };

export async function startHands(video, onHands, { maxHands = 2 } = {}) {
  const fileset = await FilesetResolver.forVisionTasks(ROOT + 'vendor/tasks-vision/wasm');
  const opts = delegate => ({
    baseOptions: { modelAssetPath: ROOT + 'models/hand_landmarker.task', delegate },
    runningMode: 'VIDEO',
    // The house looks for more hands than one person has (maxHands 4), so people walking past
    // behind the player can't push the player's own hands out of the tracker. PlayerLock (below)
    // then keeps only the player's.
    numHands: maxHands,
    minHandDetectionConfidence: 0.5, minHandPresenceConfidence: 0.4, minTrackingConfidence: 0.4,
  });
  let lm, delegate;
  try { lm = await HandLandmarker.createFromOptions(fileset, opts('GPU')); delegate = 'GPU'; }
  catch { lm = await HandLandmarker.createFromOptions(fileset, opts('CPU')); delegate = 'CPU'; }

  const stream = await navigator.mediaDevices.getUserMedia({
    video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 60 }, facingMode: 'user' }, audio: false,
  });
  video.srcObject = stream;
  await video.play();

  const tracker = new HandTracker();
  const stats = { delegate, fps: 0, last: 0 };
  const step = () => {
    if (video.readyState >= 2) {
      const now = performance.now();
      const r = lm.detectForVideo(video, now);
      if (stats.last) stats.fps = stats.fps * 0.9 + (1000 / (now - stats.last)) * 0.1;
      stats.last = now;
      const tracks = tracker.update(r.landmarks.map((landmarks, i) => ({ landmarks, hand: (r.handedness || r.handednesses)?.[i]?.[0]?.categoryName })), now);
      onHands(tracks, now);
    }
    schedule();
  };
  const schedule = () => 'requestVideoFrameCallback' in HTMLVideoElement.prototype
    ? video.requestVideoFrameCallback(step) : requestAnimationFrame(step);
  schedule();
  return stats;
}

// One player at a time. Before anything moves, the person registers by holding up both open hands
// for a moment; after that only those two hands are listened to, and everybody else in the camera
// (people walking past or waiting behind) is ignored.
// A player's hand that drops out of view is picked up again only when a new hand looks like it:
// the same side (left / right), about the same size (people farther back have smaller hands in
// the picture) and within arm's reach of where the player was. When none of the player's hands
// have been seen for `releaseMs`, the lock lets go and the next person can register.
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export class PlayerLock {
  constructor({ holdMs = 1200, releaseMs = 15000 } = {}) {
    Object.assign(this, { holdMs, releaseMs, player: null, regKey: null, regSince: 0, progress: 0 });
  }
  get locked() { return !!this.player; }
  release() { this.player = null; this.regKey = null; this.progress = 0; }

  // all: the tracker's visible hands. Returns the player's hands (at most two); [] while nobody is registered.
  update(all, now, isOpen) {
    return this.player ? this.#follow(all, now) : this.#register(all, now, isOpen);
  }

  // Both open hands up, one left and one right, about the same size; the biggest (nearest) pair wins.
  #register(all, now, isOpen) {
    const open = all.filter(t => isOpen(t) && t.scale);
    let best = null;
    for (let i = 0; i < open.length; i++) for (let j = i + 1; j < open.length; j++) {
      const a = open[i], b = open[j];
      if (a.hand && a.hand === b.hand) continue;
      const small = Math.min(a.scale, b.scale), big = Math.max(a.scale, b.scale);
      if (small / big < 0.6) continue;
      if (!best || small > best.small) best = { a, b, small };
    }
    if (!best) { this.regKey = null; this.progress = 0; return []; }
    const key = [best.a.id, best.b.id].sort().join('-');
    if (key !== this.regKey) { this.regKey = key; this.regSince = now; }
    this.progress = Math.min(1, (now - this.regSince) / this.holdMs);
    if (this.progress < 1) return [];
    const slot = t => ({ id: t.id, hand: t.hand, scale: t.scale, x: t.wrist.x, y: t.wrist.y });
    this.player = { slots: [slot(best.a), slot(best.b)], seen: now };
    this.#centre();
    return [best.a, best.b];
  }

  #centre() {
    const s = this.player.slots;
    this.player.cx = (s[0].x + s[1].x) / 2; this.player.cy = (s[0].y + s[1].y) / 2;
    this.player.scale = (s[0].scale + s[1].scale) / 2;
  }

  #follow(all, now) {
    const p = this.player, mine = [], taken = new Set();
    // keep the hands we already know, unless the tracker jumped one of them onto someone else's hand
    for (const s of p.slots) {
      const t = s.id != null && all.find(t => t.id === s.id);
      const r = t && t.scale ? t.scale / s.scale : 0;
      if (t && r > 0.55 && r < 1.8) { mine.push(t); taken.add(t.id); this.#keep(s, t); }
      else s.id = null;
    }
    // pick a lost hand up again: same side, same size, within reach of the player
    for (const s of p.slots) {
      if (s.id != null) continue;
      const reach = Math.max(0.3, p.scale * 10);
      let best = null, bestD = Infinity;
      for (const t of all) {
        if (taken.has(t.id) || !t.scale) continue;
        if (s.hand && t.hand && s.hand !== t.hand) continue;
        const r = t.scale / s.scale, dd = dist(t.wrist, { x: p.cx, y: p.cy });
        if (r < 0.65 || r > 1.6 || dd > reach) continue;
        if (dd < bestD) { best = t; bestD = dd; }
      }
      if (best) { s.id = best.id; mine.push(best); taken.add(best.id); this.#keep(s, best); }
    }
    if (mine.length) { p.seen = now; this.#centre(); }
    else if (now - p.seen > this.releaseMs) this.release();
    return mine;
  }

  #keep(s, t) {
    s.x = t.wrist.x; s.y = t.wrist.y;
    s.scale = s.scale * 0.95 + t.scale * 0.05;   // follows slowly when the player steps closer or back
    if (!s.hand && t.hand) s.hand = t.hand;
  }
}

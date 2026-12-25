/**
 * Every magic number the project district's physics and camera run on.
 */

/** Avatar movement. */
export const ACCEL = 1800; // px/s²
/**
 * Safety clamp, not a target. The drone is a damped first-order system, so what
 * it actually reaches is ACCEL/DAMPING — ~210px/s cruising, ~430px/s boosted.
 * This sits just above the boosted figure, which also makes it the denominator
 * that lets `speedRatio` span its full 0..1 range under boost. Raise it and the
 * engine glow and the speed-zoom both lose their reach.
 */
export const MAX_SPEED = 460; // px/s
export const DAMPING = 8; // per second
export const DRAG_RANGE = 80; // px of pointer travel for a full-tilt virtual stick

/** Boost. Multiplies the accel and *lowers* the damping — see MAX_SPEED. */
export const BOOST_ACCEL_MULT = 1.6;
export const BOOST_DAMPING_MULT = 0.8; // less drag ⇒ higher terminal speed
export const BOOST_RAMP = 7; // per second, easing on the 0..1 boost value
/** Stick magnitude, in DRAG_RANGE units, that counts as flooring it. */
export const BOOST_DRAG_RATIO = 1.6;

/** Camera. */
export const CAMERA_LAG = 8; // per second
/** Seconds of velocity added to the camera target, so the view leads the drone. */
export const LOOK_AHEAD = 0.16;
export const LOOK_AHEAD_MAX = 140; // px, keeps the lead from running away
/** Zoom eases from 1 (idle) to this at full speed — a small sense of rush. */
export const SPEED_ZOOM = 0.94;
/** …and to this at full boost. Blended as a coefficient, never as the ratio. */
export const BOOST_ZOOM = 0.86;
export const ZOOM_LAG = 3; // per second

/**
 * Intro fly-in: the district is framed whole, then the camera settles onto
 * the drone. The zoom it starts from is derived from the viewport rather than fixed,
 * because "the whole world fits" is a different number on every window size.
 */
export const INTRO_DURATION = 1.4; // seconds
export const INTRO_FIT = 0.94; // fraction of the fit-the-world zoom
export const INTRO_ZOOM_MIN = 0.34;
/** Touch any control and the reveal hurries to its end instead of snapping. */
export const INTRO_SKIP_RATE = 4;

/**
 * Impact, fired on a first discovery. Hitstop is a time scale rather than a
 * stopped ticker, so every system downstream of `dt` slows together.
 */
export const SHAKE_DISCOVER = 7; // px, screen space
export const SHAKE_DECAY = 9; // per second
/** rad/s. Keep both below ~70 or they alias into a visible beat at 60fps. */
export const SHAKE_FREQ_A = 42;
export const SHAKE_FREQ_B = 57;
export const SHAKE_EPSILON = 0.08; // px; exp() never reaches zero on its own
export const HITSTOP_DURATION = 0.05; // seconds
export const HITSTOP_SCALE = 0.22;

/** clamp: deltaMS spikes hugely after a tab switch. */
export const MAX_DELTA = 1 / 30;

/**
 * A building lights up from this far away, well before it is interactable.
 * Generous on purpose: this is a portfolio, so the projects have to be legible
 * from the starting position — the reveal is flavour, not a puzzle.
 */
export const REVEAL_RADIUS = 640;

export const MONO_STACK =
  '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace';

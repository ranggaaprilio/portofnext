/**
 * The landing page as a night flight down one street. The camera travels down -Z; each page
 * section has a pose the camera settles into while that section is on screen.
 * Buildings and props stay off to the sides of each pose so the DOM text in
 * the middle stays readable.
 */

export type Vec3 = [number, number, number];

export type Waypoint = {
  /** DOM id of the section this pose belongs to; null = top of the page. */
  section: string | null;
  camera: Vec3;
  target: Vec3;
  /** Drone position in camera space (x right, y up, -z forward). */
  drone: Vec3;
};

export const WAYPOINTS: readonly Waypoint[] = [
  {
    section: null,
    camera: [0, 0, 8],
    target: [0, 0, 0],
    drone: [1.6, 2.5, -7],
  },
  {
    section: "flagship",
    camera: [0, 0.2, -6],
    target: [1, 1, -18],
    drone: [4.6, -2.4, -8],
  },
  {
    section: "about",
    camera: [0, 0.5, -18],
    target: [1.5, 0.5, -32],
    drone: [4.6, -2.4, -8],
  },
  {
    section: "experience",
    camera: [0, 1, -44],
    target: [0, 0.6, -58],
    drone: [4.6, -2.4, -8],
  },
  {
    section: "skills",
    camera: [0, 0, -68],
    target: [0, 0, -84],
    drone: [4.6, -2.4, -8],
  },
];

/** The camera reaches a section's pose when the section top is this far down the viewport. */
export const ARRIVE_VIEWPORT_RATIO = 0.35;

/** The hero's rooftop. The workstation stands on it, so its y is the roof height. */
export const ROOFTOP = { x: 4, y: -3, z: -1.8, width: 9, depth: 5 };

/**
 * One set piece per section, placed up and to the right of that section's pose:
 * the space beside the heading, where no copy runs.
 */
export const PROP_POSITIONS = {
  aiCore: [7.6, 5, -20] as Vec3,
  kiosk: [8.6, 5, -33] as Vec3,
  /** Straddles the flight path, so the camera flies through it to Skills. */
  serverAisle: [0, -3, -48.5] as Vec3,
};

// Lens outlines are superellipses pulled into character by a few numbers.
// Units are centimetres on the average face used by the tracker.
export const SHAPES = {
  round:   { name: 'Round',    w: 2.45, h: 2.35, power: 2,   rim: 0.17, y: 2.35 },
  square:  { name: 'Square',   w: 2.65, h: 2.05, power: 4.2, rim: 0.30, y: 2.45, taper: 0.12 },
  cateye:  { name: 'Cat eye',  w: 2.6,  h: 1.95, power: 3,   rim: 0.28, y: 2.5,  taper: 0.34, lift: 1.25 },
  aviator: { name: 'Aviator',  w: 2.75, h: 2.45, power: 2.5, rim: 0.11, y: 2.1,  taper: 0.3, lift: -0.12, double: true },
  slim:    { name: 'Slim',     w: 2.6,  h: 1.45, power: 3.4, rim: 0.2,  y: 2.3 }
};
export const COLORS = {
  black:    { name: 'Black',    color: '#121314', roughness: 0.18 },
  tortoise: { name: 'Tortoise', color: '#6b3a1c', roughness: 0.2, tortoise: true },
  crystal:  { name: 'Crystal',  color: '#cfe0e4', roughness: 0.08, opacity: 0.55 },
  red:      { name: 'Red',      color: '#b3202c', roughness: 0.2 },
  gold:     { name: 'Gold',     color: '#d3a64f', roughness: 0.22, metalness: 1 }
};
export const LENSES = {
  clear: { name: 'Clear', color: '#ffffff', opacity: 0.08 },
  grey:  { name: 'Grey',  color: '#15181c', opacity: 0.72 },
  brown: { name: 'Brown', color: '#4a2811', opacity: 0.66 },
  blue:  { name: 'Blue',  color: '#17406f', opacity: 0.6 }
};
export const LENS_X = 3.3; // distance of each lens centre from the nose

// Points around one lens. `grow` pushes the outline out, to make the rim.
export function outline(shape, grow = 0, steps = 96) {
  const { w, h, power, taper = 0, lift = 0 } = shape, points = [];
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    let x = Math.sign(c) * Math.pow(Math.abs(c), 2 / power);
    const y = Math.sign(s) * Math.pow(Math.abs(s), 2 / power);
    if (y < 0) x *= 1 + taper * y;                       // narrower towards the cheek
    const corner = Math.max(0, x) ** 2 * Math.max(0, y); // the outer top corner only
    points.push([x * (w + grow), y * (h + grow) + lift * corner]);
  }
  return points;
}

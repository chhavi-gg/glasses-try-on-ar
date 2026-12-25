import * as THREE from 'three';
import { SHAPES, COLORS, LENSES, LENS_X, outline } from './catalogue.js';

const FRONT = 6.35, WRAP = 0.036;
const curve = (x) => FRONT - WRAP * x * x; // glasses follow the curve of the face

function bend(geometry) {
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + curve(p.getX(i)));
  geometry.computeVertexNormals();
  return geometry;
}
const path = (Type, points) => {
  const s = new Type();
  points.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y));
  s.closePath();
  return s;
};

let tortoiseMap;
function tortoise() {
  if (tortoiseMap) return tortoiseMap;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const g = canvas.getContext('2d');
  g.fillStyle = '#a8662c';
  g.fillRect(0, 0, 256, 256);
  let seed = 5;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.filter = 'blur(5px)';
  for (let i = 0; i < 95; i++) {
    g.fillStyle = random() < 0.7 ? '#2a1409' : '#d08a3c';
    g.globalAlpha = 0.65;
    g.beginPath();
    g.ellipse(random() * 256, random() * 256, 8 + random() * 24, 5 + random() * 12, random() * 3, 0, 7);
    g.fill();
  }
  tortoiseMap = new THREE.CanvasTexture(canvas);
  tortoiseMap.wrapS = tortoiseMap.wrapT = THREE.RepeatWrapping;
  tortoiseMap.repeat.set(0.16, 0.16);
  tortoiseMap.colorSpace = THREE.SRGBColorSpace;
  return tortoiseMap;
}

export function buildGlasses({ shape, color, lens }) {
  const s = SHAPES[shape], c = COLORS[color], l = LENSES[lens];
  const group = new THREE.Group();
  const frame = new THREE.MeshPhysicalMaterial({
    color: c.tortoise ? '#ffffff' : c.color, map: c.tortoise ? tortoise() : null,
    roughness: c.roughness, metalness: c.metalness ?? 0, clearcoat: c.metalness ? 0 : 1, clearcoatRoughness: 0.08,
    transparent: Boolean(c.opacity), opacity: c.opacity ?? 1
  });
  const glass = new THREE.MeshPhysicalMaterial({
    color: l.color, transparent: true, opacity: l.opacity, roughness: 0.03, metalness: 0,
    envMapIntensity: 1.6, side: THREE.DoubleSide, depthWrite: false
  });
  const add = (geometry, material) => { const m = new THREE.Mesh(geometry, material); group.add(m); return m; };
  const tube = (points, radius, flat = 1) => {
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), 48, radius, 12);
    if (flat !== 1) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, s.y + (p.getY(i) - s.y) * flat); }
    return add(g, frame);
  };

  for (const side of [-1, 1]) {
    const place = ([x, y]) => [side * (x + LENS_X), y + s.y];
    const rim = path(THREE.Shape, outline(s, s.rim).map(place));
    rim.holes.push(path(THREE.Path, outline(s).map(place)));
    add(bend(new THREE.ExtrudeGeometry(rim, { depth: 0.22, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3 })), frame);
    add(bend(new THREE.ShapeGeometry(path(THREE.Shape, outline(s, 0.03).map(place))).translate(0, 0, 0.1)), glass).renderOrder = 2;

    // Arm: from the hinge, back over the ear, then down behind it.
    const x = LENS_X + s.w + s.rim * 0.6, top = s.y + s.h * 0.45 + (s.lift ?? 0) * 0.45, r = Math.max(0.1, s.rim * 0.5);
    tube([[side * x, top, curve(x) + 0.1], [side * (x + 0.75), top, curve(x) - 0.35], [side * 7.75, top - 0.05, 2], [side * 7.95, 2.7, -2.6], [side * 7.85, 1.5, -4.6], [side * 7.6, 0, -5.6]], r);
  }
  const inner = LENS_X - s.w, by = s.y + s.h * 0.32;
  const reach = inner + s.rim * 0.2;
  tube([[-reach, by, curve(reach) + 0.1], [0, by + 0.28, FRONT + 0.22], [reach, by, curve(reach) + 0.1]], Math.max(0.1, s.rim * 0.55));
  if (s.double) tube([[-1.9, s.y + s.h * 0.86, curve(1.9) + 0.1], [0, s.y + s.h * 0.92, FRONT + 0.2], [1.9, s.y + s.h * 0.86, curve(1.9) + 0.1]], 0.1);
  group.userData.dispose = () => { group.traverse((o) => o.geometry?.dispose()); frame.dispose(); glass.dispose(); };
  return group;
}

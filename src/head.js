// The average face the tracker is built on, plus a simple skull behind it.
// In AR it is drawn invisibly, so it hides the arm on the far side of your head.
import * as THREE from 'three';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';

export async function createHead() {
  const group = new THREE.Group();
  const skin = new THREE.MeshPhysicalMaterial({ color: '#b9c9c3', roughness: 0.55, clearcoat: 0.25, side: THREE.DoubleSide });
  const hidden = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });

  const face = (await new OBJLoader().loadAsync('assets/canonical_face_model.obj')).children[0];
  face.geometry.deleteAttribute('normal');
  face.geometry.deleteAttribute('uv');
  const { mergeVertices } = await import('three/addons/utils/BufferGeometryUtils.js');
  const geometry = mergeVertices(face.geometry);
  geometry.computeVertexNormals();
  group.add(new THREE.Mesh(geometry, skin));

  // Round at the back, and eased forward at the top to meet the forehead.
  const dome = new THREE.SphereGeometry(1, 96, 72), p = dome.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0) {
    p.setZ(i, p.getZ(i) * (0.88 + 0.27 * THREE.MathUtils.smoothstep(p.getY(i), 0.3, 0.56)));
  }
  dome.computeVertexNormals();
  const skull = new THREE.Mesh(dome, skin);
  skull.scale.set(7.35, 10.2, 9.4);
  skull.position.set(0, 2.6, -4.6);
  group.add(skull);

  const extras = new THREE.Group(); // only for the display model
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 6.2, 13, 48), skin);
  neck.position.set(0, -11.5, -4.6);
  extras.add(neck);
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), skin);
    ear.scale.set(0.55, 2.7, 1.5);
    ear.position.set(side * 7.75, 0.6, -3.6);
    ear.rotation.set(-0.15, side * 0.35, 0);
    extras.add(ear);
  }
  group.add(extras);

  return {
    group,
    setInvisible(value) {
      extras.visible = !value;
      group.traverse((o) => { if (o.isMesh) o.material = value ? hidden : skin; });
      group.children.forEach((o) => { o.renderOrder = value ? -1 : 0; });
      skull.scale.x = value ? 7.0 : 7.35;
    }
  };
}

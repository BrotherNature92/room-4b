import * as THREE from 'three';
import type { ActorId } from '../game/types';
import { BOSS_ANCHOR } from './view';

interface Turn {
  rx?: number;
  ry?: number;
  rz?: number;
}

const C = {
  floor: '#d59b64',
  floorSeam: '#bd8250',
  wallLeft: '#c3d7cd',
  wallBack: '#d1e1d7',
  trim: '#f4ead8',
  baseboard: '#eee1cc',
  wood: '#bc7d4d',
  woodDark: '#a76a42',
  deskTop: '#e5a76e',
  deskEdge: '#c48551',
  drawer: '#d99a62',
  ink: '#1c2a2a',
  cream: '#fff8ea',
  paper: '#fff6e6',
  gold: '#f0c257',
  brass: '#d8b57a',
  rug: '#b55e4b',
  rugInner: '#c9705a',
  rugTrim: '#edcfa1',
  dark: '#263b3a',
  darker: '#1b2c2d',
  maroon: '#6b2d3c',
  maroonLight: '#7d3a4b',
  maroonDark: '#4d1f2a',
  chair: '#35595a',
  chairLight: '#4b7576',
  pot: '#b96449',
  leaf: '#5d8f6a',
  leafLight: '#76a67e',
} as const;

function lambert(color: string, opacity?: number): THREE.MeshLambertMaterial {
  return new THREE.MeshLambertMaterial({
    color,
    flatShading: true,
    transparent: opacity !== undefined,
    opacity: opacity ?? 1,
  });
}

function place<T extends THREE.Mesh>(
  mesh: T,
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  turn: Turn = {},
): T {
  mesh.position.set(x, y, z);
  if (turn.rx !== undefined) mesh.rotation.x = turn.rx;
  if (turn.ry !== undefined) mesh.rotation.y = turn.ry;
  if (turn.rz !== undefined) mesh.rotation.z = turn.rz;
  parent.add(mesh);
  return mesh;
}

function box(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  color: string,
  x: number,
  y: number,
  z: number,
  turn: Turn = {},
  opacity?: number,
): THREE.Mesh {
  return place(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lambert(color, opacity)), parent, x, y, z, turn);
}

function cylinder(
  parent: THREE.Object3D,
  radiusTop: number,
  radiusBottom: number,
  height: number,
  radialSegments: number,
  color: string,
  x: number,
  y: number,
  z: number,
  turn: Turn = {},
  opacity?: number,
): THREE.Mesh {
  return place(
    new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, radialSegments), lambert(color, opacity)),
    parent,
    x,
    y,
    z,
    turn,
  );
}

function sphere(
  parent: THREE.Object3D,
  radius: number,
  widthSegments: number,
  heightSegments: number,
  color: string,
  x: number,
  y: number,
  z: number,
  turn: Turn = {},
): THREE.Mesh {
  return place(
    new THREE.Mesh(new THREE.SphereGeometry(radius, widthSegments, heightSegments), lambert(color)),
    parent,
    x,
    y,
    z,
    turn,
  );
}

function cone(
  parent: THREE.Object3D,
  radius: number,
  height: number,
  radialSegments: number,
  color: string,
  x: number,
  y: number,
  z: number,
  turn: Turn = {},
): THREE.Mesh {
  return place(
    new THREE.Mesh(new THREE.ConeGeometry(radius, height, radialSegments), lambert(color)),
    parent,
    x,
    y,
    z,
    turn,
  );
}

function contactShadow(parent: THREE.Object3D, radius: number, x: number, z: number, opacity = 0.13): void {
  const mesh = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 16),
    new THREE.MeshBasicMaterial({ color: '#2f2117', transparent: true, opacity, depthWrite: false }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, 0.012, z);
  parent.add(mesh);
}

function buildWindow(): THREE.Group {
  const win = new THREE.Group();
  win.position.set(-5.05, 2.14, 0.65);
  win.rotation.y = Math.PI / 2;

  box(win, 2.12, 1.4, 0.08, C.trim, 0, 0, 0);
  box(win, 1.82, 1.1, 0.06, '#a9d6e3', 0, 0, 0.05);
  cylinder(win, 0.17, 0.17, 0.03, 10, '#f5d47c', 0.52, 0.25, 0.09, { rx: Math.PI / 2 });
  box(win, 0.44, 0.13, 0.03, '#f6fbf7', -0.36, 0.16, 0.09);
  box(win, 0.27, 0.1, 0.03, '#f6fbf7', -0.08, 0.24, 0.09);
  box(win, 0.28, 0.1, 0.03, '#f6fbf7', 0.65, -0.23, 0.09);
  box(win, 0.06, 1.1, 0.07, C.trim, 0, 0, 0.1);
  box(win, 1.82, 0.06, 0.07, C.trim, 0, 0.04, 0.1);
  box(win, 2.3, 0.12, 0.24, C.trim, 0, -0.78, 0.08);

  return win;
}

function buildPoster(): THREE.Group {
  const poster = new THREE.Group();
  poster.position.set(-0.1, 2.26, -4.3);
  poster.rotation.z = -0.02;

  box(poster, 0.94, 1.22, 0.04, C.ink, 0.05, -0.05, -0.02);
  box(poster, 0.84, 1.1, 0.06, C.paper, 0, 0, 0.01);
  box(poster, 0.42, 0.12, 0.04, C.gold, 0, 0.67, 0.03, { rz: 0.04 });
  box(poster, 0.56, 0.09, 0.035, C.ink, 0, 0.37, 0.05);
  box(poster, 0.6, 0.055, 0.03, '#cfc2ad', 0, 0.23, 0.045);
  box(poster, 0.48, 0.055, 0.03, '#cfc2ad', -0.06, 0.13, 0.045);
  box(poster, 0.68, 0.24, 0.045, '#f4d87c', 0.02, -0.13, 0.055, { rz: -0.07 });
  box(poster, 0.52, 0.05, 0.03, C.ink, 0.02, -0.13, 0.08, { rz: -0.07 });
  box(poster, 0.58, 0.05, 0.03, '#cfc2ad', 0, -0.37, 0.045);

  return poster;
}

function buildMemoBoard(): THREE.Group {
  const memo = new THREE.Group();
  memo.position.set(2.72, 2.3, -4.3);

  box(memo, 1.36, 0.86, 0.07, '#b58756', 0, 0, 0);
  box(memo, 1.44, 0.08, 0.09, '#8e623b', 0, 0.43, 0.01);
  box(memo, 1.44, 0.08, 0.09, '#8e623b', 0, -0.43, 0.01);

  box(memo, 0.6, 0.58, 0.035, '#fff5dc', -0.22, -0.02, 0.055, { rz: 0.04 });
  box(memo, 0.5, 0.065, 0.03, C.ink, -0.22, 0.17, 0.08, { rz: 0.04 });
  box(memo, 0.42, 0.04, 0.03, '#b9aa92', -0.22, 0.02, 0.08, { rz: 0.04 });
  box(memo, 0.34, 0.04, 0.03, '#b9aa92', -0.25, -0.08, 0.08, { rz: 0.04 });

  box(memo, 0.32, 0.56, 0.035, '#fff7e8', 0.37, -0.04, 0.055, { rz: -0.05 });
  box(memo, 0.32, 0.12, 0.04, '#e9633a', 0.37, 0.2, 0.075, { rz: -0.05 });
  box(memo, 0.2, 0.04, 0.03, '#b9aa92', 0.37, 0.0, 0.08, { rz: -0.05 });
  box(memo, 0.2, 0.04, 0.03, '#b9aa92', 0.37, -0.1, 0.08, { rz: -0.05 });
  box(memo, 0.2, 0.04, 0.03, '#b9aa92', 0.37, -0.2, 0.08, { rz: -0.05 });

  sphere(memo, 0.04, 6, 4, '#e9633a', -0.22, 0.27, 0.095);
  sphere(memo, 0.04, 6, 4, C.gold, 0.37, 0.27, 0.095);

  return memo;
}

function buildPlant(): THREE.Group {
  const plant = new THREE.Group();
  plant.position.set(-4.45, 0, 3.35);

  cylinder(plant, 0.24, 0.32, 0.4, 7, C.pot, 0, 0.2, 0);
  cylinder(plant, 0.27, 0.27, 0.07, 7, '#cf7a60', 0, 0.42, 0);
  cone(plant, 0.27, 0.96, 5, C.leaf, 0, 0.98, 0, { rz: 0.08 });
  cone(plant, 0.2, 0.74, 5, C.leafLight, -0.16, 0.86, -0.05, { rz: 0.45 });
  cone(plant, 0.18, 0.66, 5, C.leaf, 0.16, 0.82, 0.08, { rz: -0.42 });

  return plant;
}

function buildBossAlcove(): THREE.Group {
  const boss = new THREE.Group();

  // Dark framed corner panels behind the empty chair.
  box(boss, 3.62, 3.26, 0.08, C.dark, -2.94, 1.66, -4.29);
  box(boss, 3.7, 0.11, 0.16, C.brass, -2.94, 3.28, -4.24);
  box(boss, 0.11, 3.24, 0.16, C.brass, -1.14, 1.65, -4.24);
  box(boss, 1.78, 2.28, 0.09, C.darker, -2.52, 1.5, -4.22);
  box(boss, 1.48, 1.98, 0.1, '#304b49', -2.52, 1.5, -4.18);

  box(boss, 0.08, 3.26, 3.42, C.darker, -5.0, 1.66, -2.76);
  box(boss, 0.16, 0.11, 3.5, C.brass, -4.95, 3.28, -2.76);
  box(boss, 0.16, 3.24, 0.11, C.brass, -4.95, 1.65, -1.02);

  // Raised dais.
  const { x, z } = BOSS_ANCHOR;
  cylinder(boss, 1.24, 1.34, 0.16, 12, '#6f4737', x, 0.08, z);
  cylinder(boss, 1.08, 1.14, 0.08, 12, '#8a5a44', x, 0.19, z);
  const daisTrim = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.04, 4, 20), lambert(C.brass));
  daisTrim.rotation.x = -Math.PI / 2;
  daisTrim.position.set(x, 0.165, z);
  boss.add(daisTrim);

  // Empty high-backed chair, turned toward the room.
  const chair = new THREE.Group();
  chair.position.set(x, 0.23, z);
  chair.rotation.y = Math.PI / 4;

  cylinder(chair, 0.13, 0.17, 0.14, 8, C.maroonDark, 0, 0.07, 0);
  cylinder(chair, 0.07, 0.08, 0.34, 6, '#2b2022', 0, 0.34, 0);
  box(chair, 0.92, 0.17, 0.82, C.maroonDark, 0, 0.57, 0.02);
  box(chair, 0.82, 0.11, 0.7, C.maroon, 0, 0.69, 0.04);

  box(chair, 1.0, 1.42, 0.2, C.maroonDark, 0, 1.3, -0.38);
  box(chair, 0.8, 1.16, 0.08, C.maroonLight, 0, 1.3, -0.27);
  const tuftR: Array<[number, number]> = [
    [-0.18, 1.08],
    [0.18, 1.08],
    [0, 1.3],
    [-0.18, 1.53],
    [0.18, 1.53],
  ];
  for (const [tx, ty] of tuftR) {
    sphere(chair, 0.04, 6, 4, C.maroonDark, tx, ty, -0.22);
  }

  box(chair, 0.16, 0.94, 0.64, C.maroonDark, -0.54, 0.98, -0.16);
  box(chair, 0.16, 0.94, 0.64, C.maroonDark, 0.54, 0.98, -0.16);
  box(chair, 0.2, 0.14, 0.84, C.maroon, -0.56, 0.8, 0.07);
  box(chair, 0.2, 0.14, 0.84, C.maroon, 0.56, 0.8, 0.07);
  box(chair, 0.12, 0.52, 0.12, C.maroonDark, -0.56, 0.54, 0.42);
  box(chair, 0.12, 0.52, 0.12, C.maroonDark, 0.56, 0.54, 0.42);

  box(chair, 1.05, 0.16, 0.28, C.maroonDark, 0, 2.04, -0.38);
  sphere(chair, 0.11, 6, 4, C.maroon, -0.5, 2.12, -0.38);
  sphere(chair, 0.11, 6, 4, C.maroon, 0.5, 2.12, -0.38);

  boss.add(chair);
  return boss;
}

/** Floor, walls, decor, and the empty boss corner. */
export function buildRoom(): THREE.Group {
  const room = new THREE.Group();

  box(room, 10.4, 0.3, 9.0, C.floor, 0, -0.15, 0);
  for (const x of [-3.5, -1.75, 0, 1.75, 3.5]) {
    box(room, 0.035, 0.012, 8.84, C.floorSeam, x, 0.008, 0);
  }
  for (const z of [-2.2, 0.2, 2.6]) {
    box(room, 10.24, 0.012, 0.035, C.floorSeam, 0, 0.009, z);
  }

  // Two cutaway walls meeting at the back corner.
  box(room, 0.24, 3.5, 9.0, C.wallLeft, -5.2, 1.75, 0);
  box(room, 10.4, 3.5, 0.24, C.wallBack, 0, 1.75, -4.5);
  box(room, 0.34, 0.12, 9.14, C.trim, -5.2, 3.56, 0);
  box(room, 10.54, 0.12, 0.34, C.trim, 0, 3.56, -4.5);
  box(room, 0.12, 0.32, 9.0, C.baseboard, -5.06, 0.16, 0);
  box(room, 10.4, 0.32, 0.12, C.baseboard, 0, 0.16, -4.36);

  // Round rug in the centre aisle.
  const rugX = -0.15;
  const rugZ = -0.35;
  cylinder(room, 1.68, 1.68, 0.03, 16, C.rug, rugX, 0.018, rugZ);
  cylinder(room, 1.25, 1.25, 0.036, 16, C.rugInner, rugX, 0.024, rugZ);
  const rugTrim = new THREE.Mesh(new THREE.TorusGeometry(1.47, 0.045, 4, 24), lambert(C.rugTrim));
  rugTrim.rotation.x = -Math.PI / 2;
  rugTrim.position.set(rugX, 0.044, rugZ);
  room.add(rugTrim);

  room.add(buildWindow());
  room.add(buildPoster());
  room.add(buildMemoBoard());
  room.add(buildPlant());
  room.add(buildBossAlcove());

  return room;
}

function buildLaptop(parent: THREE.Object3D, x: number): void {
  const laptop = new THREE.Group();
  laptop.position.set(x, 0.86, 0.02);

  box(laptop, 0.68, 0.045, 0.44, '#e8e4d8', 0, 0.022, 0);

  const lid = new THREE.Group();
  lid.position.set(0, 0.045, 0.17);
  lid.rotation.x = 0.24;
  box(lid, 0.7, 0.46, 0.055, '#315557', 0, 0.23, 0);
  box(lid, 0.58, 0.35, 0.016, '#93c9cb', 0, 0.23, -0.036);
  box(lid, 0.58, 0.35, 0.016, '#93c9cb', 0, 0.23, 0.036);
  box(lid, 0.4, 0.035, 0.02, '#4a7678', -0.03, 0.3, -0.05);
  box(lid, 0.3, 0.035, 0.02, '#4a7678', 0.02, 0.22, -0.05);
  laptop.add(lid);
  parent.add(laptop);
}

function buildMug(parent: THREE.Object3D, x: number, z: number, accent: string): void {
  cylinder(parent, 0.095, 0.082, 0.18, 8, C.cream, x, 0.95, z);
  cylinder(parent, 0.1, 0.096, 0.048, 8, accent, x, 0.97, z);
  cylinder(parent, 0.075, 0.075, 0.014, 8, '#5a3423', x, 1.048, z);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.02, 4, 8), lambert(C.cream));
  handle.position.set(x + 0.11, 0.95, z);
  parent.add(handle);
}

/** One desk, one chair, and the small props on top. */
export function buildStation(actor: ActorId): THREE.Group {
  const station = new THREE.Group();
  const accent = actor === 'dex' ? '#e9633a' : '#2c7a78';

  contactShadow(station, 1.52, 0, 0.02);

  // Desk top and legs.
  box(station, 2.1, 0.05, 0.88, C.deskEdge, 0, 0.755, 0);
  box(station, 2.08, 0.12, 0.84, C.deskTop, 0, 0.8, 0);
  for (const lx of [-0.9, 0.9]) {
    for (const lz of [-0.32, 0.32]) {
      box(station, 0.12, 0.74, 0.12, C.wood, lx, 0.37, lz);
    }
  }

  // Drawer pedestal with fronts visible from both sides.
  box(station, 0.58, 0.58, 0.62, C.drawer, 0.5, 0.47, 0);
  for (const side of [-1, 1]) {
    box(station, 0.46, 0.19, 0.04, '#dca169', 0.5, 0.62, side * 0.33);
    box(station, 0.46, 0.19, 0.04, '#dca169', 0.5, 0.36, side * 0.33);
    sphere(station, 0.038, 6, 4, C.ink, 0.5, 0.62, side * 0.37);
    sphere(station, 0.038, 6, 4, C.ink, 0.5, 0.36, side * 0.37);
  }

  // Desk chair.
  cylinder(station, 0.045, 0.06, 0.42, 6, '#2b3d3e', 0, 0.22, -0.98);
  cylinder(station, 0.32, 0.36, 0.06, 8, '#2b3d3e', 0, 0.04, -0.98);
  box(station, 0.68, 0.07, 0.64, C.chair, 0, 0.44, -0.98);
  box(station, 0.64, 0.11, 0.6, C.chairLight, 0, 0.51, -0.98);
  box(station, 0.66, 0.66, 0.11, C.chair, 0, 0.88, -1.32);
  box(station, 0.52, 0.48, 0.06, C.chairLight, 0, 0.88, -1.25);

  // Laptop and mug.
  buildLaptop(station, actor === 'dex' ? 0.4 : -0.4);
  buildMug(station, actor === 'dex' ? -0.54 : 0.5, -0.12, accent);

  if (actor === 'dex') {
    // Sticky notes and a pencil for Dex.
    box(station, 0.2, 0.014, 0.18, '#f4d87c', -0.7, 0.867, 0.08, { ry: 0.1 });
    box(station, 0.18, 0.014, 0.17, '#f0a98a', -0.52, 0.868, 0.16, { ry: -0.14 });
    box(station, 0.18, 0.014, 0.16, '#b9d7cf', -0.74, 0.869, -0.06, { ry: -0.05 });
    box(station, 0.03, 0.03, 0.42, '#e8b24c', -0.12, 0.872, -0.05, { ry: 0.35 });
  } else {
    // Q3/Q4 folder stack for Vera.
    box(station, 0.46, 0.045, 0.32, '#f6e4c5', 0.72, 0.888, 0.14, { ry: 0.06 });
    box(station, 0.46, 0.045, 0.32, '#efa587', 0.7, 0.933, 0.12, { ry: -0.05 });
    box(station, 0.46, 0.045, 0.32, '#e8c26a', 0.73, 0.978, 0.15, { ry: 0.08 });
    box(station, 0.04, 0.04, 0.34, C.ink, 0.48, 0.873, 0.34, { ry: 0.1 });
  }

  return station;
}

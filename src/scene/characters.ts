import * as THREE from 'three';
import { CHARACTERS } from '../game/characters';
import type { ActionId, ActorId } from '../game/types';

export type DexExpression = 'idle' | 'smug' | 'happy' | 'focused' | 'snippy';
export type VeraExpression = 'idle' | 'stern' | 'soft' | 'focused';
export type CharacterExpression = DexExpression | VeraExpression;

type Point3 = [number, number, number];

export interface CharacterRig {
  actor: ActorId;
  root: THREE.Group;
  body: THREE.Group;
  ring: THREE.Mesh;
  marker: THREE.Mesh;
  hitbox: THREE.Mesh;
  lastActionId?: ActionId;
  actionStart: number;
  setExpression: (expression: CharacterExpression) => void;
}

function lambert(color: string): THREE.MeshLambertMaterial {
  return new THREE.MeshLambertMaterial({ color, flatShading: true });
}

function basic(color: string, opacity = 1, transparent = false): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({ color, opacity, transparent, depthWrite: !transparent });
}

function add(parent: THREE.Object3D, mesh: THREE.Mesh, x: number, y: number, z: number): THREE.Mesh {
  mesh.position.set(x, y, z);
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
): THREE.Mesh {
  return add(parent, new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lambert(color)), x, y, z);
}

function cylinder(
  parent: THREE.Object3D,
  radiusTop: number,
  radiusBottom: number,
  height: number,
  segments: number,
  color: string,
  x: number,
  y: number,
  z: number,
): THREE.Mesh {
  return add(
    parent,
    new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments), lambert(color)),
    x,
    y,
    z,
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
): THREE.Mesh {
  return add(
    parent,
    new THREE.Mesh(new THREE.SphereGeometry(radius, widthSegments, heightSegments), lambert(color)),
    x,
    y,
    z,
  );
}

function limb(
  parent: THREE.Object3D,
  from: Point3,
  to: Point3,
  radiusTop: number,
  radiusBottom: number,
  color: string,
): THREE.Mesh {
  const start = new THREE.Vector3(...from);
  const end = new THREE.Vector3(...to);
  const direction = end.clone().sub(start);
  const length = direction.length();
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusTop, radiusBottom, length, 6),
    lambert(color),
  );
  mesh.position.copy(start).addScaledVector(direction, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  parent.add(mesh);
  return mesh;
}

/** A seated low-poly actor facing local +z. */
export function buildCharacter(actor: ActorId): CharacterRig {
  const isDex = actor === 'dex';
  const skin = isDex ? '#e8b48d' : '#8a5a3c';
  const skinShade = isDex ? '#d39a76' : '#764a30';
  const accent = CHARACTERS[actor].accent;
  const accentsDark = isDex ? '#c04a27' : '#1f5e5c';
  const pants = '#2e4c4e';
  const hair = isDex ? '#3d2a24' : '#2b2438';

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // Seated lower body and torso.
  box(body, 0.56, 0.22, 0.48, pants, 0, 0.61, 0.08);
  box(body, 0.19, 0.16, 0.46, pants, -0.15, 0.6, 0.32);
  box(body, 0.19, 0.16, 0.46, pants, 0.15, 0.6, 0.32);
  box(body, 0.15, 0.34, 0.13, pants, -0.15, 0.35, 0.54);
  box(body, 0.15, 0.34, 0.13, pants, 0.15, 0.35, 0.54);

  cylinder(body, 0.27, 0.34, 0.72, 6, accent, 0, 0.98, 0);
  // Shoulder shoulder pads add a chunky low-poly silhouette.
  sphere(body, 0.13, 6, 4, accentsDark, -0.32, 1.2, 0.01);
  sphere(body, 0.13, 6, 4, accentsDark, 0.32, 1.2, 0.01);

  // Arms resting on the desk.
  limb(body, [-0.32, 1.2, 0.02], [-0.31, 0.97, 0.44], 0.09, 0.072, accent);
  limb(body, [0.32, 1.2, 0.02], [0.31, 0.97, 0.44], 0.09, 0.072, accent);
  sphere(body, 0.085, 6, 4, skin, -0.31, 0.955, 0.47);
  sphere(body, 0.085, 6, 4, skin, 0.31, 0.955, 0.47);

  // Neck and shirt front.
  cylinder(body, 0.095, 0.105, 0.16, 6, skin, 0, 1.42, 0.0);
  if (isDex) {
    box(body, 0.19, 0.28, 0.05, '#fff7e8', 0, 1.19, 0.24);
    box(body, 0.075, 0.075, 0.055, '#2f6f73', 0.01, 1.31, 0.275);
    box(body, 0.065, 0.26, 0.05, '#2f6f73', 0.025, 1.15, 0.28);
    // A crooked tie tip.
    box(body, 0.09, 0.08, 0.05, '#2f6f73', 0.06, 1.0, 0.275);
  } else {
    box(body, 0.19, 0.27, 0.05, '#fff6e4', 0, 1.2, 0.24);
    box(body, 0.07, 0.22, 0.05, accentsDark, -0.13, 1.22, 0.255);
    box(body, 0.07, 0.22, 0.05, accentsDark, 0.13, 1.22, 0.255);
    sphere(body, 0.042, 6, 4, '#f3dfb4', 0, 1.25, 0.285);
  }

  // Head.
  const head = new THREE.Group();
  head.position.set(0, 1.68, 0.01);
  // Turn the face a little toward the isometric camera so expressions read at phone size.
  head.rotation.y = isDex ? -0.78 : 0.78;
  body.add(head);

  sphere(head, 0.31, 8, 6, skin, 0, 0, 0);
  sphere(head, 0.06, 6, 4, skinShade, 0, -0.04, 0.305);
  sphere(head, 0.085, 6, 4, skin, -0.305, -0.01, 0);
  sphere(head, 0.085, 6, 4, skin, 0.305, -0.01, 0);

  if (isDex) {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.33, 8, 4, 0, Math.PI * 2, 0, Math.PI * 0.55),
      lambert(hair),
    );
    cap.position.set(0, 0.05, -0.055);
    head.add(cap);
    box(head, 0.38, 0.14, 0.16, hair, -0.03, 0.215, 0.195);
    box(head, 0.16, 0.12, 0.12, hair, -0.22, 0.08, 0.17);
  } else {
    const bob = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 6), lambert(hair));
    bob.position.set(0, 0.01, -0.075);
    bob.scale.set(1.03, 1.0, 0.82);
    head.add(bob);
    box(head, 0.13, 0.46, 0.24, hair, -0.3, -0.09, 0.12);
    box(head, 0.13, 0.46, 0.24, hair, 0.3, -0.09, 0.12);
    box(head, 0.5, 0.14, 0.14, hair, 0, 0.2, 0.23);
    box(head, 0.055, 0.17, 0.06, '#e6ded2', -0.12, 0.22, 0.29);
    // Pearl earring.
    sphere(head, 0.055, 6, 4, '#fff7e8', -0.325, -0.11, 0.07);
  }

  // Eyes, brows, and mouth.
  const eyeMat = basic('#1c2a2a');
  const eyeGeo = new THREE.SphereGeometry(0.04, 6, 4);
  const eyeL = add(head, new THREE.Mesh(eyeGeo, eyeMat), -0.115, -0.005, 0.295);
  const eyeR = add(head, new THREE.Mesh(eyeGeo, eyeMat), 0.115, -0.005, 0.295);

  const browMat = lambert('#1c2a2a');
  const browGeo = new THREE.BoxGeometry(0.15, 0.034, 0.04);
  const browL = add(head, new THREE.Mesh(browGeo, browMat), -0.115, 0.095, 0.288);
  const browR = add(head, new THREE.Mesh(browGeo, browMat), 0.115, 0.095, 0.288);

  const mouth = add(head, new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.034, 0.04), eyeMat), 0, -0.12, 0.29);
  mouth.rotation.z = 0.02;

  if (!isDex) {
    // Gold glasses with temple arms.
    const gold = lambert('#e8b24c');
    const ringGeo = new THREE.TorusGeometry(0.095, 0.017, 4, 10);
    add(head, new THREE.Mesh(ringGeo, gold), -0.115, 0, 0.33);
    add(head, new THREE.Mesh(ringGeo, gold), 0.115, 0, 0.33);
    add(head, new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.022, 0.03), gold), 0, 0.01, 0.33);
    add(head, new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.022, 0.24), gold), -0.235, 0.005, 0.23);
    add(head, new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.022, 0.24), gold), 0.235, 0.005, 0.23);
  }

  // Selection ring at the character's feet.
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.58, 0.72, 28),
    new THREE.MeshBasicMaterial({ color: '#ffe0a0', transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, 0.05, 0);
  ring.visible = false;
  root.add(ring);

  // Floating diamond over the selected character.
  const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.115, 0), basic('#f0c257'));
  marker.position.set(0, 2.28, 0);
  marker.visible = false;
  root.add(marker);

  // Generous invisible hit area for finger taps and mouse clicks.
  const hitbox = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 2.25, 1.05),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }),
  );
  hitbox.position.set(0, 1.14, 0);
  hitbox.userData.actor = actor;
  root.add(hitbox);

  const setExpression = (expression: CharacterExpression): void => {
    let leftBrow = 0.08;
    let rightBrow = -0.08;
    let browLift = 0;
    let eyeHeight = 1;
    let mouthRoll = 0.02;
    let mouthWidth = 1;
    let mouthHeight = 1;
    let mouthX = 0;

    switch (expression) {
      case 'smug':
        leftBrow = 0.18;
        rightBrow = -0.18;
        browLift = 0.02;
        eyeHeight = 0.55;
        mouthRoll = 0.28;
        mouthWidth = 0.95;
        mouthX = 0.025;
        break;
      case 'happy':
        leftBrow = 0.14;
        rightBrow = -0.14;
        browLift = 0.02;
        eyeHeight = 0.8;
        mouthRoll = 0;
        mouthWidth = 1.15;
        mouthHeight = 1.5;
        break;
      case 'focused':
        leftBrow = 0;
        rightBrow = 0;
        browLift = -0.025;
        eyeHeight = 0.55;
        mouthRoll = 0;
        mouthWidth = 0.85;
        mouthHeight = 0.7;
        break;
      case 'snippy':
        leftBrow = -0.3;
        rightBrow = 0.3;
        browLift = -0.01;
        eyeHeight = 0.5;
        mouthRoll = -0.3;
        mouthWidth = 0.95;
        break;
      case 'stern':
        leftBrow = -0.28;
        rightBrow = 0.28;
        browLift = -0.015;
        eyeHeight = 0.45;
        mouthRoll = -0.24;
        mouthWidth = 0.92;
        break;
      case 'soft':
        leftBrow = 0.15;
        rightBrow = -0.15;
        browLift = 0.025;
        eyeHeight = 0.9;
        mouthRoll = 0.1;
        mouthWidth = 1.08;
        break;
      default:
        break;
    }

    browL.rotation.z = leftBrow;
    browR.rotation.z = rightBrow;
    browL.position.y = 0.095 + browLift;
    browR.position.y = 0.095 + browLift;
    eyeL.scale.y = eyeHeight;
    eyeR.scale.y = eyeHeight;
    mouth.rotation.z = mouthRoll;
    mouth.scale.set(mouthWidth, mouthHeight, 1);
    mouth.position.x = mouthX;
  };

  setExpression('idle');

  return { actor, root, body, ring, marker, hitbox, actionStart: -Infinity, setExpression };
}

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ACTION_BY_ID } from '../game/actions';
import { ACTOR_IDS, CHARACTERS, actorName } from '../game/characters';
import type { ActionId, ActorId, GameState } from '../game/types';
import {
  buildCharacter,
  type CharacterExpression,
  type CharacterRig,
} from '../scene/characters';
import { buildRoom, buildStation } from '../scene/room';
import {
  ACTOR_ANCHORS,
  BOSS_ANCHOR,
  CHARACTER_LOCAL_Z,
  facingRotation,
  fitOrthoBounds,
  pixelRatioFor,
} from '../scene/view';

interface OfficeSceneProps {
  state: GameState;
  inspected: ActorId;
  onInspect: (actor: ActorId) => void;
}

const Y_AXIS = new THREE.Vector3(0, 1, 0);

function expressionFor(actor: ActorId, actionId: ActionId | undefined): CharacterExpression {
  if (actor === 'dex') {
    switch (actionId) {
      case 'dex-mug':
      case 'dex-label':
        return 'smug';
      case 'dex-glare':
        return 'snippy';
      case 'dex-work':
        return 'focused';
      case 'dex-chat':
      case 'dex-favor':
        return 'happy';
      default:
        return 'idle';
    }
  }

  switch (actionId) {
    case 'vera-complaint':
    case 'vera-glare':
      return 'stern';
    case 'vera-work':
      return 'focused';
    case 'vera-chat':
    case 'vera-favor':
      return 'soft';
    default:
      return 'idle';
  }
}

export function OfficeScene({ state, inspected, onInspect }: OfficeSceneProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef(state);
  const inspectedRef = useRef(inspected);
  const onInspectRef = useRef(onInspect);
  const [failed, setFailed] = useState(false);

  stateRef.current = state;
  inspectedRef.current = inspected;
  onInspectRef.current = onInspect;

  useEffect(() => {
    const stage = stageRef.current;
    const mount = mountRef.current;
    if (!stage || !mount) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setFailed(true);
      return;
    }
    setFailed(false);

    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const canvas = renderer.domElement;
    canvas.className = 'scene-canvas';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute(
      'aria-label',
      `Low-poly isometric view of Room 4B with ${actorName('dex')} at the left desk, ${actorName('vera')} at the right desk, and the empty boss chair at the back.`,
    );
    mount.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-6, 6, 4.5, -4.5, 0.1, 80);
    const target = new THREE.Vector3(0, 0.92, -0.35);
    camera.position.copy(target).addScaledVector(new THREE.Vector3(1, 1, 1).normalize(), 26);
    camera.lookAt(target);

    // Flat, soft lighting: one key light, one cool fill, and a warm hemisphere.
    scene.add(new THREE.HemisphereLight('#fffaf0', '#796b5f', 1.9));
    const key = new THREE.DirectionalLight('#fff1d6', 2.0);
    key.position.set(5, 9, 7);
    scene.add(key);
    const fill = new THREE.DirectionalLight('#cfe6e3', 0.75);
    fill.position.set(-6, 4, -4);
    scene.add(fill);

    scene.add(buildRoom());

    const rigs = {} as Record<ActorId, CharacterRig>;
    const hitboxes: THREE.Mesh[] = [];
    const labelAnchors: Record<string, THREE.Vector3> = {
      boss: new THREE.Vector3(BOSS_ANCHOR.x, 3.1, BOSS_ANCHOR.z),
    };

    for (const actor of ACTOR_IDS) {
      const anchor = ACTOR_ANCHORS[actor];
      const other = ACTOR_ANCHORS[actor === 'dex' ? 'vera' : 'dex'];
      const rotation = facingRotation(anchor, other);

      const station = buildStation(actor);
      station.position.set(anchor.x, 0, anchor.z);
      station.rotation.y = rotation;
      scene.add(station);

      const rig = buildCharacter(actor);
      rig.root.position.set(0, 0, CHARACTER_LOCAL_Z);
      rig.lastActionId = stateRef.current.lastActions[actor];
      station.add(rig.root);
      rigs[actor] = rig;
      hitboxes.push(rig.hitbox);

      const toWorld = (y: number): THREE.Vector3 =>
        new THREE.Vector3(0, y, CHARACTER_LOCAL_Z)
          .applyAxisAngle(Y_AXIS, rotation)
          .add(new THREE.Vector3(anchor.x, 0, anchor.z));
      labelAnchors[`${actor}-tag`] = toWorld(2.5);
    }

    let viewWidth = 1;
    let viewHeight = 1;

    const resize = (): void => {
      const rect = stage.getBoundingClientRect();
      viewWidth = Math.max(1, rect.width);
      viewHeight = Math.max(1, rect.height);
      const bounds = fitOrthoBounds(viewWidth / viewHeight);
      camera.left = bounds.left;
      camera.right = bounds.right;
      camera.top = bounds.top;
      camera.bottom = bounds.bottom;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(pixelRatioFor(window.devicePixelRatio || 1));
      renderer.setSize(viewWidth, viewHeight, false);
    };

    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(stage);
    window.addEventListener('resize', resize);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const actorAt = (event: PointerEvent | MouseEvent): ActorId | null => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      scene.updateMatrixWorld(true);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitboxes, false);
      return hits.length > 0 ? (hits[0].object.userData.actor as ActorId) : null;
    };

    const handleClick = (event: MouseEvent): void => {
      const actor = actorAt(event);
      if (actor) onInspectRef.current(actor);
    };
    const handlePointerMove = (event: PointerEvent): void => {
      canvas.style.cursor = actorAt(event) ? 'pointer' : 'default';
    };

    canvas.addEventListener('click', handleClick);
    canvas.addEventListener('pointermove', handlePointerMove);

    const projected = new THREE.Vector3();
    const layoutLabels = (): void => {
      const overlay = stage.querySelector('.scene-overlay');
      if (!overlay) return;
      overlay.querySelectorAll<HTMLElement>('[data-anchor]').forEach((label) => {
        const key = label.dataset.anchor;
        const anchor = key ? labelAnchors[key] : undefined;
        if (!anchor) return;
        projected.copy(anchor).project(camera);
        let top = (-projected.y * 0.5 + 0.5) * viewHeight;
        let left = (projected.x * 0.5 + 0.5) * viewWidth;
        if (label.classList.contains('scene-bubble')) {
          // Stack the action bubble above the name tag with a clear gap at every stage size.
          top -= 36;
          // Keep wide bubbles inside the stage on narrow phones.
          const halfWidth = label.offsetWidth / 2;
          left = Math.min(Math.max(left, halfWidth + 4), Math.max(halfWidth + 4, viewWidth - halfWidth - 4));
        }
        label.style.left = `${left.toFixed(1)}px`;
        label.style.top = `${top.toFixed(1)}px`;
      });
    };

    const clock = new THREE.Clock();
    let frame = 0;

    const animate = (): void => {
      frame = requestAnimationFrame(animate);
      const time = clock.getElapsedTime();
      const now = performance.now();
      const current = stateRef.current;
      const selectedActor = inspectedRef.current;

      ACTOR_IDS.forEach((actor, index) => {
        const rig = rigs[actor];
        const actionId = current.lastActions[actor];
        rig.setExpression(expressionFor(actor, actionId));

        if (rig.lastActionId !== actionId) {
          rig.lastActionId = actionId;
          rig.actionStart = actionId ? now : -Infinity;
        }

        let bounce = 0;
        let lean = 0;
        const actionAge = (now - rig.actionStart) / 1000;
        if (actionAge >= 0 && actionAge < 0.65) {
          const pulse = Math.sin((actionAge / 0.65) * Math.PI);
          bounce = pulse * 0.13;
          lean = pulse * (actor === 'dex' ? 0.07 : -0.055);
        }

        rig.body.position.y = Math.sin(time * 1.7 + index * 1.9) * 0.012 + bounce;
        rig.body.rotation.x = lean;

        const selected = selectedActor === actor;
        rig.ring.visible = selected;
        rig.marker.visible = selected;
        if (selected) {
          const pulse = 0.5 + 0.5 * Math.sin(time * 3);
          rig.ring.scale.setScalar(1 + pulse * 0.05);
          (rig.ring.material as THREE.MeshBasicMaterial).opacity = 0.75 + pulse * 0.25;
          rig.marker.position.y = 2.28 + Math.sin(time * 3) * 0.07;
          rig.marker.rotation.y = time * 1.6;
        }
      });

      renderer.render(scene, camera);
      layoutLabels();
    };

    animate();

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('click', handleClick);
      canvas.removeEventListener('pointermove', handlePointerMove);

      scene.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          materials.forEach((material) => material.dispose());
        }
      });
      renderer.dispose();
      canvas.remove();
    };
  }, []);

  const tickKey = (state.day - 1) * 8 + state.shift;

  return (
    <div className="scene-stage" ref={stageRef}>
      <div className="scene-mount" ref={mountRef} />
      {failed ? (
        <div className="scene-fallback" role="status">
          <strong>3D view needs WebGL.</strong>
          <span>The game still works. Use the {actorName('dex')} and {actorName('vera')} tabs below to inspect them.</span>
        </div>
      ) : (
        <div className="scene-overlay">
          {ACTOR_IDS.map((actor) => (
            <button
              key={actor}
              type="button"
              className={`scene-tag ${inspected === actor ? 'is-selected' : ''}`}
              data-anchor={`${actor}-tag`}
              aria-label={`Inspect ${actorName(actor)}`}
              aria-pressed={inspected === actor}
              onClick={() => onInspect(actor)}
            >
              <span className="scene-tag-dot" style={{ background: CHARACTERS[actor].accent }} aria-hidden="true" />
              {actorName(actor)}
            </button>
          ))}

          {ACTOR_IDS.map((actor) => {
            const actionId = state.lastActions[actor];
            if (!actionId) return null;
            return (
              <div
                key={`${actor}-${tickKey}-${actionId}`}
                className={`scene-bubble scene-bubble--${actor}`}
                data-anchor={`${actor}-tag`}
                aria-hidden="true"
              >
                <span className="scene-bubble-dot" style={{ background: CHARACTERS[actor].accent }} />
                {ACTION_BY_ID[actionId].label}
              </div>
            );
          })}

          <div className="scene-boss-hint" data-anchor="boss">
            <strong>THE BOSS CHAIR</strong>
            <span>
              Empty for now.
              <br />
              It will matter later.
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

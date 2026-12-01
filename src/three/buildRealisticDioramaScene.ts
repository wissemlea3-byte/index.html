import * as THREE from 'three';
import type { Label3D, PhenomenonId } from '../data/bookContent';
import { PHENOMENON_MEDIA } from '../data/phenomenonMedia';
import type { GeologicalTextures } from './proceduralTextures';
import {
  addContactShadow,
  createForceArrow,
  disposeGroupResources,
  type PhenomenonSceneHandle,
} from './sceneHelpers';

const BOARD_W = 9.6;
const BOARD_H = 5.4; // Exact 16:9 matching the photorealistic 3D diorama renders

/**
 * Converts normalized 2D image coordinates (xPct 0..100, yPct 0..100)
 * into 3D world space directly on the sculpted relief surface.
 */
function pctToBoard(xPct: number, yPct: number, z = 0.45): [number, number, number] {
  const x = (xPct / 100 - 0.5) * BOARD_W;
  const y = (0.5 - yPct / 100) * BOARD_H;
  return [x, y, z];
}

/**
 * Generates accurate 3D world-space label anchors aligned precisely
 * with the photorealistic 3D relief diorama features.
 */
export function getRealistic3DLabels(id: PhenomenonId): Label3D[] {
  const media = PHENOMENON_MEDIA[id];
  return media.pins.map((pin, idx) => {
    const [x, y, z] = pctToBoard(pin.xPct, pin.yPct, 0.72);
    const accent = pin.color === 'rose' ? 'crimson' : pin.color;
    return {
      id: `real-${id}-${idx}`,
      text: pin.text,
      position: [x, y, z],
      accent,
    };
  });
}

/**
 * Builds a smooth grayscale 3D relief heightmap from the loaded photorealistic image
 * so mountains, volcanoes, tsunami crests, and strata pop outward in true 3D depth.
 */
function buildReliefHeightTexture(img: HTMLImageElement, maxAnisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 144;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Smooth the source luminance to avoid noisy spikes while preserving macroscopic 3D forms
  ctx.filter = 'blur(2.5px)';
  ctx.drawImage(img, 0, 0, w, h);
  ctx.filter = 'none';

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  for (let y = 0; y < h; y++) {
    // Subtle studio vignette edge falloff so diorama edges sit flush in the museum frame
    const ny = (y / (h - 1)) * 2 - 1;
    const edgeY = Math.max(0, 1 - Math.pow(Math.abs(ny), 6));
    for (let x = 0; x < w; x++) {
      const nx = (x / (w - 1)) * 2 - 1;
      const edgeX = Math.max(0, 1 - Math.pow(Math.abs(nx), 6));
      const edgeMask = edgeX * edgeY;

      const idx = (y * w + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      // Luminance + gentle central volume lift for rich museum relief curvature
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      const centerLift = Math.max(0, 1 - (nx * nx * 0.42 + ny * ny * 0.42)) * 0.35;
      const elev = Math.min(1, (lum * 0.72 + centerLift) * edgeMask);
      const val = Math.round(elev * 255);
      data[idx] = val;
      data[idx + 1] = val;
      data[idx + 2] = val;
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(imgData, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

const _hotColor = new THREE.Color(0xfef08a);
const _coolColor = new THREE.Color(0xdc2626);

/**
 * Builds a Photorealistic 3D Relief Diorama in Three.js combining:
 * 1) High-resolution depth-displaced photorealistic museum render on a beveled dark-slate plinth
 * 2) Real-time interactive 3D physical effects (shockwaves, lava, smoke, arrows, convection, tremors)
 *    driven directly by the student's interactive slider and playback controls.
 */
export function buildRealisticDioramaScene(
  id: PhenomenonId,
  textures: GeologicalTextures,
  maxAnisotropy: number,
): PhenomenonSceneHandle {
  const group = new THREE.Group();
  const ownedTextures: THREE.Texture[] = [];

  const media = PHENOMENON_MEDIA[id];

  // Ground shadow below museum slab
  addContactShadow(group, textures, -3.15, 11.8, 5.2);

  // Subtle tilt-back museum display presentation group (can shake or breathe slightly)
  const displayRig = new THREE.Group();
  displayRig.rotation.x = -0.08;
  group.add(displayRig);

  // Thick dark obsidian museum display frame / plinth behind the 3D relief
  const frameBack = new THREE.Mesh(
    new THREE.BoxGeometry(BOARD_W + 0.34, BOARD_H + 0.34, 0.36),
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.45,
      metalness: 0.35,
    }),
  );
  frameBack.position.z = -0.22;
  frameBack.castShadow = true;
  frameBack.receiveShadow = true;
  displayRig.add(frameBack);

  // Warm antique-gold inner museum trim border
  const goldTrim = new THREE.Mesh(
    new THREE.BoxGeometry(BOARD_W + 0.12, BOARD_H + 0.12, 0.08),
    new THREE.MeshStandardMaterial({
      color: 0xd4a548,
      roughness: 0.28,
      metalness: 0.82,
    }),
  );
  goldTrim.position.z = -0.04;
  displayRig.add(goldTrim);

  // High-resolution sculpted 3D relief surface carrying the photorealistic diorama image
  const reliefGeo = new THREE.PlaneGeometry(BOARD_W, BOARD_H, 112, 64);
  const baseReliefPos = Float32Array.from(reliefGeo.attributes.position.array);

  const reliefMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.48,
    metalness: 0.06,
    displacementScale: 0.48,
    bumpScale: 0.045,
  });

  const reliefMesh = new THREE.Mesh(reliefGeo, reliefMat);
  reliefMesh.position.z = 0.01;
  reliefMesh.receiveShadow = true;
  displayRig.add(reliefMesh);

  // Load the photorealistic 3D image texture + synthesize its smooth 3D relief displacement map
  const loader = new THREE.TextureLoader();
  loader.load(media.imageSrc, (colorTex) => {
    colorTex.colorSpace = THREE.SRGBColorSpace;
    colorTex.anisotropy = maxAnisotropy;
    colorTex.needsUpdate = true;
    ownedTextures.push(colorTex);

    reliefMat.map = colorTex;

    const img = colorTex.image as HTMLImageElement | undefined;
    if (img && img.width > 0) {
      const heightTex = buildReliefHeightTexture(img, maxAnisotropy);
      ownedTextures.push(heightTex);
      reliefMat.displacementMap = heightTex;
      reliefMat.bumpMap = heightTex;
    }
    reliefMat.needsUpdate = true;
  });

  // Dynamic accent light that illuminates the sculpted 3D relief surface
  const accentLight = new THREE.PointLight(0xff8c3a, 2.4, 12, 1.7);
  accentLight.position.set(0, -0.4, 2.4);
  displayRig.add(accentLight);

  // ================= LIVE 3D INTERACTIVE PHENOMENON EFFECTS LAYER =================
  const fxGroup = new THREE.Group();
  displayRig.add(fxGroup);

  type FxUpdater = (elapsed: number, delta: number, paramValue: number) => void;
  let updateFx: FxUpdater = () => {};

  switch (id) {
    case 'earthquake-waves': {
      // Glowing underground Focus orb + expanding 3D seismic shockwaves + vertical epicenter line + seismograph needle trace
      const [fx, fy] = pctToBoard(43, 68, 0.52);
      const [ex, ey] = pctToBoard(46, 28, 0.56);
      const [sx, sy] = pctToBoard(81, 56, 0.58);

      const focusOrb = new THREE.Mesh(
        new THREE.SphereGeometry(0.19, 18, 18),
        new THREE.MeshStandardMaterial({
          color: 0xff4500,
          emissive: 0xff2d00,
          emissiveIntensity: 2.0,
          roughness: 0.2,
        }),
      );
      focusOrb.position.set(fx, fy, 0.55);
      fxGroup.add(focusOrb);

      const epicRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.28, 0.04, 10, 28),
        new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.9 }),
      );
      epicRing.rotation.x = Math.PI * 0.36;
      epicRing.position.set(ex, ey, 0.58);
      fxGroup.add(epicRing);

      const rings: THREE.Mesh[] = [];
      for (let i = 0; i < 4; i++) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.45, 0.032, 10, 42),
          new THREE.MeshBasicMaterial({
            color: i % 2 === 0 ? 0xfacc15 : 0xf97316,
            transparent: true,
            opacity: 0.85,
          }),
        );
        ring.position.set(fx, fy, 0.56);
        fxGroup.add(ring);
        rings.push(ring);
      }

      // Animated glowing red seismograph stylus needle tip on the brass drum
      const needleDot = new THREE.Mesh(
        new THREE.SphereGeometry(0.07, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0xef4444 }),
      );
      needleDot.position.set(sx, sy, 0.62);
      fxGroup.add(needleDot);

      updateFx = (elapsed, _delta, depthKm) => {
        const depthNorm = THREE.MathUtils.clamp((depthKm - 8) / 52, 0, 1);
        const curFy = THREE.MathUtils.lerp(ey - 0.85, fy - 0.35, depthNorm);
        const surfaceShake = 1 - depthNorm * 0.72;

        focusOrb.position.y = curFy;
        focusOrb.scale.setScalar(0.95 + Math.sin(elapsed * 9) * 0.22);

        rings.forEach((ring, i) => {
          const ph = (elapsed * 0.72 + i * 0.25) % 1;
          ring.position.y = curFy;
          ring.scale.setScalar(0.3 + ph * 4.4);
          (ring.material as THREE.MeshBasicMaterial).opacity = (1 - ph) * 0.88;
        });

        epicRing.scale.setScalar(0.85 + Math.sin(elapsed * 12) * 0.28 * surfaceShake);
        needleDot.position.x = sx + Math.sin(elapsed * 24) * 0.24 * surfaceShake;
        needleDot.position.y = sy + Math.cos(elapsed * 8) * 0.08;

        // Realistic physical ground tremor proportional to shallow focus intensity
        displayRig.position.x = Math.sin(elapsed * 28) * 0.045 * surfaceShake;
        displayRig.position.y = Math.cos(elapsed * 24) * 0.025 * surfaceShake;
        accentLight.position.set(fx, curFy, 1.8);
        accentLight.intensity = 2.0 + Math.sin(elapsed * 10) * 0.9;
      };
      break;
    }

    case 'tsunami-effects': {
      // Surging 3D sea-spray mist droplets + blue directional surge arrows + seafloor fault shockwave
      const [wx, wy] = pctToBoard(36, 36, 0.56);
      const [fx, fy] = pctToBoard(28, 72, 0.52);

      const surgeArrow = createForceArrow(0x38bdf8, 1.4);
      surgeArrow.position.set(wx - 0.8, wy + 0.1, 0.62);
      fxGroup.add(surgeArrow);

      const upliftArrow = createForceArrow(0xfacc15, 0.95);
      upliftArrow.rotation.z = Math.PI / 2;
      upliftArrow.position.set(fx, fy - 0.35, 0.58);
      fxGroup.add(upliftArrow);

      const sprayDrops: THREE.Mesh[] = [];
      const dropGeo = new THREE.SphereGeometry(0.085, 8, 8);
      for (let i = 0; i < 18; i++) {
        const drop = new THREE.Mesh(
          dropGeo,
          new THREE.MeshStandardMaterial({
            color: 0xe0f2fe,
            emissive: 0x38bdf8,
            emissiveIntensity: 0.45,
            transparent: true,
            opacity: 0.85,
          }),
        );
        fxGroup.add(drop);
        sprayDrops.push(drop);
      }

      accentLight.color.setHex(0x38bdf8);

      updateFx = (elapsed, _delta, mag) => {
        const magNorm = THREE.MathUtils.clamp((mag - 4) / 5, 0.15, 1);
        const surge = Math.sin(elapsed * 2.4) * 0.35 * magNorm;
        surgeArrow.position.x = wx - 0.65 + surge;
        surgeArrow.scale.setScalar(0.8 + magNorm * 0.45);
        upliftArrow.position.y = fy - 0.35 + Math.abs(Math.sin(elapsed * 3.2)) * 0.35 * magNorm;

        sprayDrops.forEach((d, i) => {
          const ph = (elapsed * (0.65 + magNorm * 0.55) + i / sprayDrops.length) % 1;
          const x = wx - 0.6 + ph * (2.2 * magNorm + 0.8);
          const y = wy + Math.sin(ph * Math.PI) * (0.65 + magNorm * 0.5) - ph * 0.4 + ((i % 3) - 1) * 0.25;
          d.position.set(x, y, 0.62 + Math.sin(ph * Math.PI) * 0.35);
          d.scale.setScalar((1 - ph * 0.5) * (0.7 + magNorm * 0.6));
        });

        displayRig.position.x = Math.sin(elapsed * 18) * 0.028 * magNorm;
      };
      break;
    }

    case 'fault-rupture': {
      // Opposing compression arrows + fiery fault plane energy flare + seismic shock rings
      const [cx, cy] = pctToBoard(52, 54, 0.56);

      const leftArrow = createForceArrow(0xef4444, 1.35);
      leftArrow.position.set(-4.2, -0.1, 0.65);
      fxGroup.add(leftArrow);

      const rightArrow = createForceArrow(0xef4444, 1.35);
      rightArrow.rotation.y = Math.PI;
      rightArrow.position.set(4.2, -0.1, 0.65);
      fxGroup.add(rightArrow);

      const slipUpArrow = createForceArrow(0xfacc15, 1.0);
      slipUpArrow.rotation.z = 1.02;
      slipUpArrow.position.set(cx - 0.45, cy - 0.2, 0.64);
      fxGroup.add(slipUpArrow);

      const shockRings: THREE.Mesh[] = [];
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.42, 0.032, 10, 36),
          new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.9 }),
        );
        ring.position.set(cx, cy, 0.62);
        fxGroup.add(ring);
        shockRings.push(ring);
      }

      updateFx = (elapsed, _delta, stressPct) => {
        const s = THREE.MathUtils.clamp(stressPct / 100, 0.1, 1);
        const push = Math.sin(elapsed * 3.8) * 0.22 * s;
        leftArrow.position.x = -4.3 + s * 0.55 + push;
        rightArrow.position.x = 4.3 - s * 0.55 - push;

        const cycle = (elapsed * 0.48) % 1;
        slipUpArrow.position.x = cx - 0.45 + cycle * 0.35 * s;
        slipUpArrow.position.y = cy - 0.3 + cycle * 0.55 * s;

        shockRings.forEach((ring, i) => {
          const ph = (elapsed * (0.65 + s * 0.45) + i * 0.33) % 1;
          ring.scale.setScalar(0.3 + ph * (3.6 * s + 0.6));
          (ring.material as THREE.MeshBasicMaterial).opacity = (1 - ph) * 0.9 * s;
        });

        displayRig.position.x = Math.sin(elapsed * 26) * 0.03 * s * (cycle > 0.5 ? 1 : 0.2);
        accentLight.position.set(cx, cy, 1.8);
        accentLight.intensity = 1.8 + s * 2.0;
      };
      break;
    }

    case 'rock-folds': {
      // Live physical vertex wave buckling of the photorealistic folded strata + opposing compression arrows!
      const leftArrow = createForceArrow(0xf59e0b, 1.35);
      leftArrow.position.set(-4.3, -0.35, 0.68);
      fxGroup.add(leftArrow);

      const rightArrow = createForceArrow(0xf59e0b, 1.35);
      rightArrow.rotation.y = Math.PI;
      rightArrow.position.set(4.3, -0.35, 0.68);
      fxGroup.add(rightArrow);

      updateFx = (elapsed, _delta, foldPct) => {
        const amp = THREE.MathUtils.clamp(foldPct / 100, 0, 1);
        const breathe = 0.76 + 0.24 * Math.sin(elapsed * 1.5);
        const k = amp * breathe;

        // Smoothly buckle & compress the sculpted relief vertices horizontally & vertically
        const pos = reliefGeo.attributes.position as THREE.BufferAttribute;
        const shorten = 1 - k * 0.08;
        for (let i = 0; i < pos.count; i++) {
          const bx = baseReliefPos[i * 3];
          const by = baseReliefPos[i * 3 + 1];
          const foldY = Math.sin((bx / BOARD_W) * Math.PI * 3.1) * 0.22 * k;
          const foldZ = Math.cos((bx / BOARD_W) * Math.PI * 3.1) * 0.16 * k;
          pos.setXYZ(i, bx * shorten, by + foldY, foldZ);
        }
        pos.needsUpdate = true;

        leftArrow.position.x = -4.45 + k * 0.6;
        rightArrow.position.x = 4.45 - k * 0.6;
      };
      break;
    }

    case 'continental-drift': {
      // Glowing matching fossil/rock evidence arcs + drifting divergence arrows + rift magma sparks
      const [sax, say] = pctToBoard(34, 52, 0.62);
      const [afx, afy] = pctToBoard(76, 48, 0.62);
      const [rx, ry] = pctToBoard(56, 52, 0.56);

      const leftDrift = createForceArrow(0x34d399, 1.2);
      leftDrift.rotation.y = Math.PI;
      leftDrift.position.set(rx - 0.55, ry + 0.5, 0.68);
      fxGroup.add(leftDrift);

      const rightDrift = createForceArrow(0xf59e0b, 1.2);
      rightDrift.position.set(rx + 0.55, ry + 0.5, 0.68);
      fxGroup.add(rightDrift);

      // Glowing matching golden rings on South America & Africa fossil zones
      const ringGeo = new THREE.TorusGeometry(0.32, 0.035, 10, 28);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.9 });
      const saRing = new THREE.Mesh(ringGeo, ringMat);
      saRing.position.set(sax, say, 0.62);
      const afRing = new THREE.Mesh(ringGeo, ringMat);
      afRing.position.set(afx, afy, 0.62);
      fxGroup.add(saRing, afRing);

      // Curved glowing 3D evidence bridge connecting matching coastlines/fossils
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(sax, say, 0.62),
        new THREE.Vector3((sax + afx) / 2, (say + afy) / 2 + 0.6, 1.25),
        new THREE.Vector3(afx, afy, 0.62),
      );
      const bridgeMesh = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 32, 0.03, 8, false),
        new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.72 }),
      );
      fxGroup.add(bridgeMesh);

      // Glowing traveling orb along the matching fossil evidence arc
      const guideOrb = new THREE.Mesh(
        new THREE.SphereGeometry(0.1, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0xffffff }),
      );
      fxGroup.add(guideOrb);

      updateFx = (elapsed, _delta, maSlider) => {
        const t = THREE.MathUtils.clamp(maSlider / 200, 0, 1);
        const shift = Math.sin(elapsed * 2.2) * 0.2 + t * 0.45;
        leftDrift.position.x = rx - 0.55 - shift;
        rightDrift.position.x = rx + 0.55 + shift;

        const pulse = 0.88 + Math.sin(elapsed * 4.5) * 0.18;
        saRing.scale.setScalar(pulse);
        afRing.scale.setScalar(pulse);

        const orbT = (elapsed * 0.45) % 1;
        curve.getPoint(orbT, guideOrb.position);
        reliefMat.displacementScale = 0.36 + t * 0.24;
      };
      break;
    }

    case 'ocean-ridge': {
      // Rising incandescent magma bubbles from the underwater rift + spreading arrows pushing seafloor apart
      const [rx, ry] = pctToBoard(48, 52, 0.55);

      const leftSpread = createForceArrow(0xf8fafc, 1.25);
      leftSpread.rotation.y = Math.PI;
      leftSpread.position.set(rx - 0.75, ry + 0.35, 0.68);
      fxGroup.add(leftSpread);

      const rightSpread = createForceArrow(0xf8fafc, 1.25);
      rightSpread.position.set(rx + 0.75, ry + 0.35, 0.68);
      fxGroup.add(rightSpread);

      const embers: THREE.Mesh[] = [];
      const emberGeo = new THREE.SphereGeometry(0.09, 10, 10);
      for (let i = 0; i < 16; i++) {
        const ember = new THREE.Mesh(
          emberGeo,
          new THREE.MeshStandardMaterial({
            color: 0xfef08a,
            emissive: 0xf97316,
            emissiveIntensity: 1.8,
          }),
        );
        fxGroup.add(ember);
        embers.push(ember);
      }

      updateFx = (elapsed, _delta, rateCm) => {
        const speed = 0.4 + (rateCm / 14) * 1.1;
        const spread = ((elapsed * speed * 0.35) % 0.65);
        leftSpread.position.x = rx - 0.75 - spread;
        rightSpread.position.x = rx + 0.75 + spread;

        embers.forEach((em, i) => {
          const ph = (elapsed * speed * 0.55 + i / embers.length) % 1;
          const diag = ((i % 7) - 3) * 0.38;
          em.position.set(
            rx - 0.35 + diag * 0.55 + Math.sin(elapsed * 4 + i) * 0.12,
            ry - 0.75 + diag * 0.35 + ph * 1.65,
            0.56 + Math.sin(ph * Math.PI) * 0.38,
          );
          em.scale.setScalar((1 - ph * 0.6) * 1.05);
        });
        accentLight.intensity = 2.2 + Math.sin(elapsed * 6) * 0.7;
      };
      break;
    }

    case 'convection-currents': {
      // Two luminous counter-rotating 3D convection particle loops aligned directly with the glowing mantle cells!
      const [lx, ly] = pctToBoard(33, 62, 0.56);
      const [rx, ry] = pctToBoard(67, 62, 0.56);

      interface ConvOrb {
        mesh: THREE.Mesh;
        cx: number;
        cy: number;
        dir: 1 | -1;
        offset: number;
      }
      const orbs: ConvOrb[] = [];
      const orbGeo = new THREE.SphereGeometry(0.115, 12, 12);

      ([
        { cx: lx, cy: ly, dir: 1 as const },
        { cx: rx, cy: ry, dir: -1 as const },
      ]).forEach((cell) => {
        for (let i = 0; i < 14; i++) {
          const mat = new THREE.MeshStandardMaterial({
            color: 0xfef08a,
            emissive: 0xf97316,
            emissiveIntensity: 1.5,
          });
          const mesh = new THREE.Mesh(orbGeo, mat);
          fxGroup.add(mesh);
          orbs.push({
            mesh,
            cx: cell.cx,
            cy: cell.cy,
            dir: cell.dir,
            offset: (i / 14) * Math.PI * 2,
          });
        }
      });

      const leftTopArrow = createForceArrow(0xf8fafc, 1.05);
      leftTopArrow.rotation.y = Math.PI;
      leftTopArrow.position.set(-0.55, 0.95, 0.65);
      fxGroup.add(leftTopArrow);

      const rightTopArrow = createForceArrow(0xf8fafc, 1.05);
      rightTopArrow.position.set(0.55, 0.95, 0.65);
      fxGroup.add(rightTopArrow);

      updateFx = (elapsed, _delta, tempC) => {
        const speed = 0.55 + ((tempC - 400) / 1200) * 1.55;
        orbs.forEach((o) => {
          const theta = o.dir * elapsed * speed + o.offset;
          const x = o.cx + Math.cos(theta) * 1.32;
          const y = o.cy + Math.sin(theta) * 0.85;
          o.mesh.position.set(x, y, 0.58 + Math.sin(theta) * 0.16);

          const heat = THREE.MathUtils.clamp(1 - Math.abs(x) / 3.4, 0.1, 1);
          const mat = o.mesh.material as THREE.MeshStandardMaterial;
          mat.color.copy(_coolColor).lerp(_hotColor, heat);
          mat.emissive.copy(mat.color);
          mat.emissiveIntensity = 0.8 + heat * 1.3;
        });

        const slide = (elapsed * speed * 0.25) % 0.55;
        leftTopArrow.position.x = -0.55 - slide;
        rightTopArrow.position.x = 0.55 + slide;
      };
      break;
    }

    case 'plate-types': {
      // Glowing 3D focus frame + floating spotlight beam highlighting Oceanic (1), Continental (2), or Mixed (3)
      const centers = [
        pctToBoard(24, 42, 0.62),
        pctToBoard(49, 46, 0.62),
        pctToBoard(74, 52, 0.62),
      ];
      const colors = [0x38bdf8, 0xf59e0b, 0x34d399];

      const highlightRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.18, 0.048, 12, 48),
        new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.92 }),
      );
      highlightRing.rotation.x = Math.PI * 0.22;
      fxGroup.add(highlightRing);

      updateFx = (elapsed, delta, selectedType) => {
        const idx = THREE.MathUtils.clamp(Math.round(selectedType) - 1, 0, 2);
        const [tx, ty, tz] = centers[idx];
        highlightRing.position.x = THREE.MathUtils.damp(highlightRing.position.x, tx, 7, delta);
        highlightRing.position.y = THREE.MathUtils.damp(highlightRing.position.y, ty, 7, delta);
        highlightRing.position.z = tz + Math.sin(elapsed * 2.5) * 0.08;
        highlightRing.rotation.z = elapsed * 0.4;
        (highlightRing.material as THREE.MeshBasicMaterial).color.setHex(colors[idx]);
        accentLight.color.setHex(colors[idx]);
        accentLight.position.set(highlightRing.position.x, highlightRing.position.y, 2.1);
      };
      break;
    }

    case 'subduction-zone': {
      // Animated diving oceanic flow orbs + Benioff quake rings + rising magma droplets + billowing 3D volcanic smoke!
      const [tx, ty] = pctToBoard(52, 52, 0.56);
      const [vx, vy] = pctToBoard(75, 28, 0.62);

      const slabOrbs: THREE.Mesh[] = [];
      const orbGeo = new THREE.SphereGeometry(0.09, 10, 10);
      for (let i = 0; i < 8; i++) {
        const m = new THREE.Mesh(
          orbGeo,
          new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            emissive: 0x0284c7,
            emissiveIntensity: 1.3,
          }),
        );
        fxGroup.add(m);
        slabOrbs.push(m);
      }

      const magmaOrbs: THREE.Mesh[] = [];
      for (let i = 0; i < 6; i++) {
        const m = new THREE.Mesh(
          orbGeo,
          new THREE.MeshStandardMaterial({
            color: 0xfef08a,
            emissive: 0xea580c,
            emissiveIntensity: 1.7,
          }),
        );
        fxGroup.add(m);
        magmaOrbs.push(m);
      }

      const smokePuffs: THREE.Mesh[] = [];
      const puffGeo = new THREE.DodecahedronGeometry(0.18, 1);
      for (let i = 0; i < 8; i++) {
        const p = new THREE.Mesh(
          puffGeo,
          new THREE.MeshStandardMaterial({
            color: 0x94a3b8,
            roughness: 0.95,
            transparent: true,
            opacity: 0.72,
          }),
        );
        fxGroup.add(p);
        smokePuffs.push(p);
      }

      const quakeRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.26, 0.03, 10, 28),
        new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.9 }),
      );
      quakeRing.position.set(tx + 0.8, ty - 0.55, 0.6);
      fxGroup.add(quakeRing);

      updateFx = (elapsed, _delta, rateCm) => {
        const rate = 0.35 + (rateCm / 12) * 0.9;

        slabOrbs.forEach((o, i) => {
          const t = (elapsed * rate * 0.45 + i / slabOrbs.length) % 1;
          if (t < 0.45) {
            const u = t / 0.45;
            o.position.set(THREE.MathUtils.lerp(-3.2, tx, u), ty + 0.08, 0.58);
          } else {
            const u = (t - 0.45) / 0.55;
            o.position.set(
              THREE.MathUtils.lerp(tx, tx + 2.2, u),
              THREE.MathUtils.lerp(ty + 0.08, ty - 1.35, u),
              0.58,
            );
          }
        });

        magmaOrbs.forEach((m, i) => {
          const ph = (elapsed * rate * 0.55 + i / magmaOrbs.length) % 1;
          m.position.set(
            vx + Math.sin(elapsed * 4 + i) * 0.08,
            THREE.MathUtils.lerp(ty - 1.2, vy, ph),
            0.62,
          );
          m.scale.setScalar(0.8 + Math.sin(ph * Math.PI) * 0.45);
        });

        smokePuffs.forEach((p, i) => {
          const ph = (elapsed * rate * 0.45 + i / smokePuffs.length) % 1;
          p.position.set(
            vx + ph * 0.45 + Math.sin(elapsed * 2 + i) * 0.14,
            vy + 0.15 + ph * 1.45,
            0.66 + ph * 0.35,
          );
          p.scale.setScalar(0.55 + ph * 1.5);
          (p.material as THREE.MeshStandardMaterial).opacity = (1 - ph) * 0.72;
        });

        const qPh = (elapsed * 1.2) % 1;
        quakeRing.scale.setScalar(0.35 + qPh * 2.1);
        (quakeRing.material as THREE.MeshBasicMaterial).opacity = (1 - qPh) * 0.92;
      };
      break;
    }

    case 'volcano-comparison': {
      // Left effusive smooth glowing lava streams vs Right violent explosive ash puffs + parabolic bombs!
      const [effX, effY] = pctToBoard(34, 30, 0.6);
      const [expX, expY] = pctToBoard(73, 30, 0.62);

      const lavaDrops: THREE.Mesh[] = [];
      const dropGeo = new THREE.SphereGeometry(0.085, 10, 10);
      for (let i = 0; i < 12; i++) {
        const d = new THREE.Mesh(
          dropGeo,
          new THREE.MeshStandardMaterial({
            color: 0xfacc15,
            emissive: 0xf97316,
            emissiveIntensity: 1.8,
          }),
        );
        fxGroup.add(d);
        lavaDrops.push(d);
      }

      const bombs: { mesh: THREE.Mesh; vx: number; vy: number; phase: number }[] = [];
      const bombGeo = new THREE.DodecahedronGeometry(0.085, 0);
      for (let i = 0; i < 10; i++) {
        const b = new THREE.Mesh(
          bombGeo,
          new THREE.MeshStandardMaterial({
            color: 0xfef08a,
            emissive: 0xff3b00,
            emissiveIntensity: 2.0,
          }),
        );
        fxGroup.add(b);
        bombs.push({
          mesh: b,
          vx: ((i % 5) - 2) * 0.65,
          vy: 1.55 + (i % 3) * 0.45,
          phase: i / 10,
        });
      }

      const ashPuffs: THREE.Mesh[] = [];
      const ashGeo = new THREE.DodecahedronGeometry(0.22, 1);
      for (let i = 0; i < 10; i++) {
        const p = new THREE.Mesh(
          ashGeo,
          new THREE.MeshStandardMaterial({
            color: i % 2 === 0 ? 0x64748b : 0x94a3b8,
            roughness: 0.95,
            transparent: true,
            opacity: 0.8,
          }),
        );
        fxGroup.add(p);
        ashPuffs.push(p);
      }

      updateFx = (elapsed, _delta, gasPct) => {
        const power = THREE.MathUtils.clamp(gasPct / 100, 0.15, 1);

        // Smooth downhill effusive lava drops on left
        lavaDrops.forEach((d, i) => {
          const t = (elapsed * 0.45 + i / lavaDrops.length) % 1;
          const branch = i % 2 === 0 ? -1 : 1;
          d.position.set(
            effX + branch * t * 1.45,
            effY - t * 1.05,
            0.58 + (1 - t) * 0.15,
          );
          d.scale.setScalar(0.85 + Math.sin(t * Math.PI) * 0.3);
        });

        // Violent explosive bombs on right
        bombs.forEach((b) => {
          const t = (elapsed * (0.62 + power * 0.5) + b.phase) % 1;
          const x = expX + b.vx * t * (0.7 + power * 0.7);
          const y = expY + b.vy * power * t - 2.6 * t * t;
          b.mesh.position.set(x, y, 0.64 + Math.sin(t * Math.PI) * 0.55);
          b.mesh.rotation.x += 0.12;
          b.mesh.visible = y > expY - 1.1;
        });

        // Towering billowing ash cloud on right
        ashPuffs.forEach((p, i) => {
          const ph = (elapsed * (0.45 + power * 0.45) + i / ashPuffs.length) % 1;
          p.position.set(
            expX + Math.sin(elapsed * 2.4 + i * 1.7) * 0.35 * ph,
            expY + 0.15 + ph * (1.25 + power * 0.95),
            0.66 + ph * 0.42,
          );
          p.scale.setScalar(0.55 + ph * (1.25 + power * 0.65));
          (p.material as THREE.MeshStandardMaterial).opacity = (1 - ph) * 0.82;
        });

        accentLight.position.set(expX, expY - 0.8, 1.8);
        accentLight.intensity = 2.0 + Math.sin(elapsed * 12) * 0.9 * power;
      };
      break;
    }

    case 'himalayas-collision': {
      // Opposing continental collision arrows + subtle real-time mountain crest uplift + drifting snow mist
      const leftIndia = createForceArrow(0xf59e0b, 1.35);
      leftIndia.position.set(-4.0, -0.35, 0.68);
      fxGroup.add(leftIndia);

      const rightAsia = createForceArrow(0x34d399, 1.35);
      rightAsia.rotation.y = Math.PI;
      rightAsia.position.set(4.0, -0.35, 0.68);
      fxGroup.add(rightAsia);

      const snowMotes: THREE.Mesh[] = [];
      const moteGeo = new THREE.SphereGeometry(0.06, 8, 8);
      for (let i = 0; i < 16; i++) {
        const m = new THREE.Mesh(
          moteGeo,
          new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.72 }),
        );
        fxGroup.add(m);
        snowMotes.push(m);
      }

      accentLight.color.setHex(0x93c5fd);

      updateFx = (elapsed, _delta, collisionPct) => {
        const p = THREE.MathUtils.clamp(collisionPct / 100, 0.1, 1);
        const push = Math.sin(elapsed * 2.5) * 0.22;
        leftIndia.position.x = -4.1 + p * 0.75 + push;
        rightAsia.position.x = 4.1 - p * 0.75 - push;

        // Dynamically scale the 3D mountain relief height with the collision progress slider!
        reliefMat.displacementScale = 0.18 + p * 0.56;

        snowMotes.forEach((m, i) => {
          const ph = (elapsed * 0.35 + i / snowMotes.length) % 1;
          m.position.set(
            -2.0 + ph * 4.2,
            0.55 + Math.sin(ph * Math.PI * 2 + i) * 0.55,
            0.72 + Math.cos(i) * 0.2,
          );
          (m.material as THREE.MeshBasicMaterial).opacity = Math.sin(ph * Math.PI) * 0.7;
        });
      };
      break;
    }

    case 'andes-mountains': {
      // Nazca subduction orbs + pulsing rising magma chambers + active Andes volcanic steam wisps
      const [mx, my] = pctToBoard(69, 55, 0.58);
      const [px1, py1] = pctToBoard(46, 22, 0.62);
      const [px2, py2] = pctToBoard(73, 35, 0.62);

      const nazcaArrow = createForceArrow(0x38bdf8, 1.3);
      nazcaArrow.position.set(-3.4, -0.3, 0.66);
      fxGroup.add(nazcaArrow);

      const magmaOrbs: THREE.Mesh[] = [];
      const orbGeo = new THREE.SphereGeometry(0.095, 10, 10);
      for (let i = 0; i < 6; i++) {
        const m = new THREE.Mesh(
          orbGeo,
          new THREE.MeshStandardMaterial({
            color: 0xfef08a,
            emissive: 0xf97316,
            emissiveIntensity: 1.75,
          }),
        );
        fxGroup.add(m);
        magmaOrbs.push(m);
      }

      const steamPuffs: { mesh: THREE.Mesh; bx: number; by: number; offset: number }[] = [];
      const steamGeo = new THREE.DodecahedronGeometry(0.16, 1);
      [
        [px1, py1],
        [px2, py2],
      ].forEach(([bx, by], pIdx) => {
        for (let s = 0; s < 4; s++) {
          const p = new THREE.Mesh(
            steamGeo,
            new THREE.MeshStandardMaterial({
              color: 0xcbd5e1,
              transparent: true,
              opacity: 0.65,
            }),
          );
          fxGroup.add(p);
          steamPuffs.push({ mesh: p, bx, by, offset: (pIdx * 0.35 + s / 4) % 1 });
        }
      });

      updateFx = (elapsed, _delta, growthPct) => {
        const g = THREE.MathUtils.clamp(growthPct / 100, 0.15, 1);
        reliefMat.displacementScale = 0.22 + g * 0.52;
        nazcaArrow.position.x = -3.45 + Math.sin(elapsed * 2.8) * 0.25;

        magmaOrbs.forEach((m, i) => {
          const ph = (elapsed * (0.4 + g * 0.4) + i / magmaOrbs.length) % 1;
          m.position.set(
            mx + Math.sin(elapsed * 3.5 + i) * 0.15,
            my - 0.65 + ph * 1.45,
            0.62,
          );
          m.scale.setScalar(0.8 + Math.sin(ph * Math.PI) * 0.45);
        });

        steamPuffs.forEach((sp) => {
          const ph = (elapsed * 0.48 + sp.offset) % 1;
          sp.mesh.position.set(
            sp.bx + ph * 0.55,
            sp.by + 0.1 + ph * 1.05,
            0.68 + ph * 0.25,
          );
          sp.mesh.scale.setScalar(0.55 + ph * 1.3);
          (sp.mesh.material as THREE.MeshStandardMaterial).opacity = (1 - ph) * 0.68 * g;
        });
      };
      break;
    }
  }

  return {
    group,
    cameraPosition: [0.35, 1.35, 9.15],
    cameraTarget: [0, -0.08, 0.1],
    update: (elapsed, delta, paramValue) => {
      // Gentle living museum diorama float & breathing
      displayRig.rotation.y = Math.sin(elapsed * 0.45) * 0.045;
      updateFx(elapsed, delta, paramValue);
    },
    dispose: () => {
      disposeGroupResources(group, new Set([textures.contactShadow]));
      ownedTextures.forEach((t) => t.dispose());
    },
  };
}

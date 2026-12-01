import * as THREE from 'three';
import type { GeologicalTextures } from '../proceduralTextures';
import {
  addContactShadow,
  createDetailedHouse,
  createDetailedTree,
  createForceArrow,
  disposeGroupResources,
  type PhenomenonSceneHandle,
} from '../sceneHelpers';

/**
 * 1. Earthquake Waves, Focus (البؤرة), Epicenter (المركز السطحي), and 3D Seismograph
 */
export function buildEarthquakeWavesScene(
  textures: GeologicalTextures,
  sharedTex: Set<THREE.Texture>,
): PhenomenonSceneHandle {
  const group = new THREE.Group();
  addContactShadow(group, textures, -2.55, 11.5, 7.2);

  // Semi-transparent cutaway Earth crust block so student sees underground Focus & Waves clearly!
  const crustBlock = new THREE.Mesh(
    new THREE.BoxGeometry(6.6, 3.0, 3.8),
    new THREE.MeshStandardMaterial({
      map: textures.strata,
      roughness: 0.86,
      metalness: 0.04,
      transparent: true,
      opacity: 0.86,
    }),
  );
  crustBlock.position.set(-0.5, -0.95, 0);
  crustBlock.receiveShadow = true;
  group.add(crustBlock);

  // Top surface lawn + road
  const surfaceTop = new THREE.Mesh(
    new THREE.BoxGeometry(6.64, 0.14, 3.84),
    new THREE.MeshStandardMaterial({ map: textures.land, roughness: 0.84 }),
  );
  surfaceTop.position.set(-0.5, 0.56, 0);
  surfaceTop.receiveShadow = true;
  group.add(surfaceTop);

  const road = new THREE.Mesh(
    new THREE.BoxGeometry(6.66, 0.03, 0.65),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 }),
  );
  road.position.set(-0.5, 0.645, 0.85);
  group.add(road);

  // Epicenter target ring on surface
  const epiRing = new THREE.Mesh(
    new THREE.RingGeometry(0.18, 0.36, 32),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide }),
  );
  epiRing.rotation.x = -Math.PI / 2;
  epiRing.position.set(-0.5, 0.665, 0);
  group.add(epiRing);

  // Glowing Focus (Hypocenter / البؤرة) inside crust
  const focusSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 20, 20),
    new THREE.MeshStandardMaterial({
      color: 0xff3b30,
      emissive: 0xff2d20,
      emissiveIntensity: 1.6,
      roughness: 0.2,
    }),
  );
  focusSphere.position.set(-0.5, -1.2, 0.45);
  group.add(focusSphere);

  // Vertical dashed shaft connecting Focus -> Epicenter (الامتداد الشاقولي)
  const verticalShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 1.85, 8),
    new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.78 }),
  );
  verticalShaft.position.set(-0.5, -0.3, 0.45);
  group.add(verticalShaft);

  // Expanding 3D Seismic Wave Rings (concentric front-facing & horizontal rings)
  const waveRings: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.55, 0.035, 10, 40),
      new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xfacc15 : 0xf97316,
        transparent: true,
        opacity: 0.85,
      }),
    );
    ring.position.set(-0.5, -1.2, 1.94); // Front face wave propagation
    group.add(ring);
    waveRings.push(ring);
  }

  // Surface Wave Rings spreading outward from Epicenter
  const surfRings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const sRing = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.4, 36),
      new THREE.MeshBasicMaterial({
        color: 0xef4444,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.75,
      }),
    );
    sRing.rotation.x = -Math.PI / 2;
    sRing.position.set(-0.5, 0.67, 0);
    group.add(sRing);
    surfRings.push(sRing);
  }

  // Surface buildings (closer to epicenter shakes more!)
  const houses: { mesh: THREE.Group; baseX: number; baseZ: number; dist: number }[] = [];
  const houseSpecs = [
    { x: -0.55, z: -0.55, wall: 0xf1f5f9, roof: 0xdc2626, s: 1.05 },
    { x: 0.35, z: -0.45, wall: 0xfef3c7, roof: 0xb45309, s: 0.92 },
    { x: -1.6, z: -0.65, wall: 0xe2e8f0, roof: 0x0369a1, s: 0.88 },
    { x: -2.65, z: -0.3, wall: 0xfde68a, roof: 0x047857, s: 0.85 },
    { x: 1.45, z: -0.6, wall: 0xe2e8f0, roof: 0x475569, s: 0.9 },
  ];
  houseSpecs.forEach((h) => {
    const hm = createDetailedHouse(h.wall, h.roof, h.s);
    hm.position.set(h.x, 0.63, h.z);
    group.add(hm);
    houses.push({
      mesh: hm,
      baseX: h.x,
      baseZ: h.z,
      dist: Math.hypot(h.x - -0.5, h.z),
    });
  });

  // Trees around village
  [
    [-2.9, 0.25],
    [-1.95, 0.15],
    [1.8, 0.1],
    [0.95, -1.25],
    [-1.1, -1.35],
  ].forEach(([tx, tz], idx) => {
    const t = createDetailedTree(0.85 + (idx % 3) * 0.12);
    t.position.set(tx, 0.63, tz);
    group.add(t);
  });

  // Detailed 3D Seismograph Station mounted on side plinth (right side)
  const seismoGroup = new THREE.Group();
  seismoGroup.position.set(3.9, -0.3, 0);

  const seismoBase = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.24, 1.9),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.38, metalness: 0.72 }),
  );
  seismoBase.position.y = 0.12;
  seismoBase.castShadow = true;
  seismoGroup.add(seismoBase);

  // Rotating paper drum
  const drum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.46, 1.15, 28),
    new THREE.MeshStandardMaterial({ map: textures.seismoPaper, roughness: 0.55 }),
  );
  drum.position.set(0.18, 0.78, 0);
  drum.rotation.x = Math.PI / 2;
  drum.castShadow = true;
  seismoGroup.add(drum);

  // Brass support pillar & pendulum arm + red stylus pen
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a548,
    roughness: 0.22,
    metalness: 0.88,
  });
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.25, 12), brassMat);
  pillar.position.set(-0.62, 0.86, -0.55);
  seismoGroup.add(pillar);

  const armPivot = new THREE.Group();
  armPivot.position.set(-0.62, 1.32, -0.55);
  const armBeam = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.05, 0.05), brassMat);
  armBeam.position.set(0.42, 0, 0.55);
  armPivot.add(armBeam);

  const heavyMass = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 14), brassMat);
  heavyMass.position.set(0.56, 0, 0.55);
  armPivot.add(heavyMass);

  const stylus = new THREE.Mesh(
    new THREE.ConeGeometry(0.035, 0.22, 8),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3 }),
  );
  stylus.rotation.x = Math.PI;
  stylus.position.set(0.82, -0.1, 0.55);
  armPivot.add(stylus);
  seismoGroup.add(armPivot);
  group.add(seismoGroup);

  return {
    group,
    cameraPosition: [1.5, 4.1, 8.6],
    cameraTarget: [0.3, -0.1, 0],
    update: (elapsed, delta, depthKm) => {
      // Depth range 8km (shallow -> huge surface shake) to 60km (deep -> mild surface shake)
      const depthNorm = THREE.MathUtils.clamp((depthKm - 8) / 52, 0, 1);
      const focusY = THREE.MathUtils.lerp(-0.25, -2.05, depthNorm);
      focusSphere.position.y = focusY;

      const shaftLen = Math.max(0.2, 0.62 - focusY);
      verticalShaft.scale.y = shaftLen / 1.85;
      verticalShaft.position.y = focusY + shaftLen / 2;

      const surfaceIntensity = 1.0 - depthNorm * 0.72;

      // Pulse focus
      const fPulse = 1 + Math.sin(elapsed * 8) * 0.16;
      focusSphere.scale.setScalar(fPulse);

      // Expand 3D seismic rings from focus
      waveRings.forEach((ring, idx) => {
        const phase = (elapsed * 0.72 + idx * 0.25) % 1;
        ring.position.y = focusY;
        const sc = 0.25 + phase * 4.1;
        ring.scale.setScalar(sc);
        (ring.material as THREE.MeshBasicMaterial).opacity = (1 - phase) * 0.9;
      });

      // Expand epicenter surface rings
      surfRings.forEach((sRing, idx) => {
        const phase = (elapsed * 0.8 + idx * 0.33) % 1;
        const sc = 0.35 + phase * (3.6 + surfaceIntensity * 2.2);
        sRing.scale.setScalar(sc);
        (sRing.material as THREE.MeshBasicMaterial).opacity = (1 - phase) * 0.85 * surfaceIntensity;
      });

      // Shake surface houses based on distance to epicenter & focus depth
      houses.forEach((h, i) => {
        const atten = Math.max(0.18, 1 - h.dist * 0.24) * surfaceIntensity;
        const freq = 18 + i * 2.3;
        h.mesh.position.x = h.baseX + Math.sin(elapsed * freq) * 0.08 * atten;
        h.mesh.rotation.z = Math.sin(elapsed * freq * 0.9) * 0.12 * atten;
      });

      // Animate seismograph drum rotation & pen needle oscillation
      drum.rotation.z -= delta * 0.75;
      armPivot.rotation.y = Math.sin(elapsed * 22) * 0.14 * surfaceIntensity;
    },
    dispose: () => disposeGroupResources(group, sharedTex),
  };
}

/**
 * 2. Earthquake Effects & Tsunami (آثار الزلازل وأمواج التسونامي)
 */
export function buildTsunamiEffectsScene(
  textures: GeologicalTextures,
  sharedTex: Set<THREE.Texture>,
): PhenomenonSceneHandle {
  const group = new THREE.Group();
  addContactShadow(group, textures, -1.65, 11, 6.8);

  // Sea floor (left side) with rising fault block
  const seaFloor = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 1.0, 4.4),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.88 }),
  );
  seaFloor.position.set(-2.2, -1.0, 0);
  group.add(seaFloor);

  // Uplifting submerged fault slab causing tsunami
  const faultSlab = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.75, 4.2),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.82 }),
  );
  faultSlab.position.set(-3.1, -0.78, 0);
  group.add(faultSlab);

  // Coastal landmass (right side)
  const coastBlock = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 1.75, 4.4),
    new THREE.MeshStandardMaterial({ map: textures.strata, roughness: 0.88 }),
  );
  coastBlock.position.set(2.2, -0.62, 0);
  coastBlock.receiveShadow = true;
  group.add(coastBlock);

  const coastTop = new THREE.Mesh(
    new THREE.BoxGeometry(4.42, 0.14, 4.42),
    new THREE.MeshStandardMaterial({ map: textures.land, roughness: 0.84 }),
  );
  coastTop.position.set(2.2, 0.3, 0);
  coastTop.receiveShadow = true;
  group.add(coastTop);

  // Ground fissure crack along the coastal road
  const fissure = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.2, 2.8),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.95 }),
  );
  fissure.position.set(0.95, 0.32, 0.5);
  fissure.rotation.y = 0.22;
  group.add(fissure);

  // Dynamic vertex-deforming 3D Tsunami Water Surface
  const waveGeo = new THREE.PlaneGeometry(5.2, 4.35, 44, 14);
  waveGeo.rotateX(-Math.PI / 2);
  const basePos = Float32Array.from(waveGeo.attributes.position.array);
  const waveMat = new THREE.MeshStandardMaterial({
    map: textures.ocean,
    color: 0x0ea5e9,
    roughness: 0.16,
    metalness: 0.12,
    transparent: true,
    opacity: 0.9,
  });
  const waveMesh = new THREE.Mesh(waveGeo, waveMat);
  waveMesh.position.set(-2.05, 0.12, 0);
  group.add(waveMesh);

  // White foam crest riding the tsunami peak
  const foamBar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.18, 4.2, 12),
    new THREE.MeshStandardMaterial({ color: 0xf0f9ff, roughness: 0.35 }),
  );
  foamBar.rotation.x = Math.PI / 2;
  foamBar.position.set(-2.0, 0.9, 0);
  group.add(foamBar);

  // Resilient modern anti-seismic building (solid concrete + deep base)
  const strongBldg = new THREE.Group();
  const sBase = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.16, 1.0),
    new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.4 }),
  );
  sBase.position.y = 0.08;
  strongBldg.add(sBase);

  const sBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 1.35, 0.84),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45, metalness: 0.15 }),
  );
  sBody.position.y = 0.82;
  sBody.castShadow = true;
  strongBldg.add(sBody);

  // Diagonal seismic cross-braces on resilient tower
  const braceMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3, metalness: 0.5 });
  const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.32, 0.04), braceMat);
  b1.position.set(0, 0.82, 0.43);
  b1.rotation.z = 0.55;
  const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.32, 0.04), braceMat);
  b2.position.set(0, 0.82, 0.43);
  b2.rotation.z = -0.55;
  strongBldg.add(b1, b2);
  strongBldg.position.set(2.95, 0.37, -0.85);
  group.add(strongBldg);

  // Fragile unreinforced house (tilts & cracks dramatically during quake)
  const fragileHouse = createDetailedHouse(0xfdba74, 0x9a3412, 1.15);
  fragileHouse.position.set(2.05, 0.37, 0.9);
  group.add(fragileHouse);

  const coastalHouse2 = createDetailedHouse(0xfef08a, 0xdc2626, 0.92);
  coastalHouse2.position.set(1.45, 0.37, -0.95);
  group.add(coastalHouse2);

  return {
    group,
    cameraPosition: [0.6, 3.8, 8.2],
    cameraTarget: [0.1, 0.1, 0],
    update: (elapsed, _delta, magnitude) => {
      const magNorm = THREE.MathUtils.clamp((magnitude - 4) / 5, 0.12, 1);

      // Seafloor fault uplift cycle
      const cycle = (elapsed * 0.42) % 1;
      const uplift = Math.sin(Math.min(cycle * 3.5, 1) * Math.PI) * 0.42 * magNorm;
      faultSlab.position.y = -0.78 + uplift;

      // Traveling tsunami wave crest moving from left (-2.4) toward shoreline (+0.4)
      const crestX = THREE.MathUtils.lerp(-2.3, 0.35, cycle);
      const crestAmp = (0.35 + 1.25 * magNorm) * Math.sin(cycle * Math.PI);

      const posAttr = waveGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < posAttr.count; i++) {
        const bx = basePos[i * 3];
        const bz = basePos[i * 3 + 2];
        const distToCrest = bx - crestX;
        const gaussian = Math.exp(-(distToCrest * distToCrest) / 0.55);
        const ripple = Math.sin(bx * 2.5 - elapsed * 3.2 + bz * 0.6) * 0.05;
        posAttr.setY(i, gaussian * crestAmp + ripple);
      }
      posAttr.needsUpdate = true;
      waveGeo.computeVertexNormals();

      foamBar.position.x = -2.05 + crestX;
      foamBar.position.y = 0.18 + crestAmp;
      foamBar.scale.setScalar(0.5 + magNorm * 0.75);

      // Fissure widens with magnitude
      fissure.scale.x = 0.6 + magNorm * 1.4;

      // Resilient tower barely sways; fragile house tilts and shakes strongly
      strongBldg.rotation.z = Math.sin(elapsed * 14) * 0.025 * magNorm;
      fragileHouse.rotation.z = -0.18 * magNorm + Math.sin(elapsed * 18) * 0.14 * magNorm;
      fragileHouse.rotation.x = Math.cos(elapsed * 16) * 0.08 * magNorm;
      coastalHouse2.rotation.z = Math.sin(elapsed * 16 + 1) * 0.1 * magNorm;
    },
    dispose: () => disposeGroupResources(group, sharedTex),
  };
}

/**
 * 3. Fault Rupture & Seismic Origin (تشكل الفالق وانطلاق الأمواج)
 */
export function buildFaultRuptureScene(
  textures: GeologicalTextures,
  sharedTex: Set<THREE.Texture>,
): PhenomenonSceneHandle {
  const group = new THREE.Group();
  addContactShadow(group, textures, -1.9, 10.5, 6.2);

  // Left block (footwall) shaped with angled 62° fault face via ExtrudeGeometry
  const extrudeSettings: THREE.ExtrudeGeometryOptions = {
    depth: 3.0,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
  };

  const leftShape = new THREE.Shape();
  leftShape.moveTo(-3.2, -1.3);
  leftShape.lineTo(0.45, -1.3);
  leftShape.lineTo(-0.45, 1.15);
  leftShape.lineTo(-3.2, 1.15);
  leftShape.closePath();

  const leftGeo = new THREE.ExtrudeGeometry(leftShape, extrudeSettings);
  leftGeo.translate(0, 0, -1.5);
  const strataMat = new THREE.MeshStandardMaterial({
    map: textures.strata,
    roughness: 0.84,
    metalness: 0.05,
  });

  const leftBlock = new THREE.Group();
  const leftMesh = new THREE.Mesh(leftGeo, strataMat);
  leftMesh.castShadow = true;
  leftMesh.receiveShadow = true;
  leftBlock.add(leftMesh);

  // Colored horizontal rock layers on front face for unmistakable slip reading
  const layerColors = [0x65a30d, 0xd97706, 0x92400e, 0x475569];
  const layerHeights = [0.22, 0.55, 0.6, 0.72];
  let ly = 1.05;
  layerColors.forEach((col, i) => {
    const h = layerHeights[i];
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(2.55, h, 0.06),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.76 }),
    );
    bar.position.set(-1.9 + i * 0.14, ly - h / 2, 1.54);
    leftBlock.add(bar);
    ly -= h + 0.06;
  });
  group.add(leftBlock);

  // Right block (hanging wall) that thrusts upward along the fault plane!
  const rightShape = new THREE.Shape();
  rightShape.moveTo(0.5, -1.3);
  rightShape.lineTo(3.2, -1.3);
  rightShape.lineTo(3.2, 1.15);
  rightShape.lineTo(-0.4, 1.15);
  rightShape.closePath();

  const rightGeo = new THREE.ExtrudeGeometry(rightShape, extrudeSettings);
  rightGeo.translate(0, 0, -1.5);

  const rightBlock = new THREE.Group();
  const rightMesh = new THREE.Mesh(rightGeo, strataMat);
  rightMesh.castShadow = true;
  rightMesh.receiveShadow = true;
  rightBlock.add(rightMesh);

  let ry = 1.05;
  layerColors.forEach((col, i) => {
    const h = layerHeights[i];
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(2.55, h, 0.06),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.76 }),
    );
    bar.position.set(1.82 + i * 0.14, ry - h / 2, 1.54);
    rightBlock.add(bar);
    ry -= h + 0.06;
  });

  // Small houses on top of right block to show vertical displacement
  const topHouse = createDetailedHouse(0xf8fafc, 0xdc2626, 0.85);
  topHouse.position.set(1.2, 1.18, 0);
  rightBlock.add(topHouse);
  group.add(rightBlock);

  const leftHouse = createDetailedHouse(0xfef3c7, 0x0369a1, 0.85);
  leftHouse.position.set(-1.7, 1.18, 0);
  leftBlock.add(leftHouse);

  // Glowing Focus & Shockwaves along fault plane
  const focusGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 18, 18),
    new THREE.MeshStandardMaterial({
      color: 0xff3b30,
      emissive: 0xff4500,
      emissiveIntensity: 1.8,
    }),
  );
  focusGlow.position.set(0.05, -0.2, 1.58);
  group.add(focusGlow);

  const shockRings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.45, 0.035, 10, 36),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.85 }),
    );
    ring.position.set(0.05, -0.2, 1.62);
    group.add(ring);
    shockRings.push(ring);
  }

  // Opposing horizontal compression force arrows
  const leftArrow = createForceArrow(0xef4444, 1.25);
  leftArrow.position.set(-4.65, 0.0, 0.4);
  group.add(leftArrow);

  const rightArrow = createForceArrow(0xef4444, 1.25);
  rightArrow.rotation.y = Math.PI;
  rightArrow.position.set(4.65, 0.0, 0.4);
  group.add(rightArrow);

  return {
    group,
    cameraPosition: [0.2, 2.7, 8.2],
    cameraTarget: [0, 0.1, 0],
    update: (elapsed, _delta, compressionPct) => {
      const stress = THREE.MathUtils.clamp(compressionPct / 100, 0, 1);
      // Animate continuous buildup -> sudden slip loop scaled by slider
      const loop = (elapsed * 0.34) % 1;
      const slipProgress = loop < 0.42 ? 0 : Math.min(1, (loop - 0.42) / 0.18);
      const easeSlip = slipProgress * slipProgress * (3 - 2 * slipProgress);
      const effectiveSlip = easeSlip * stress;

      // Hanging wall thrusts up-left along the inclined fault plane
      rightBlock.position.set(-0.34 * effectiveSlip, 0.86 * effectiveSlip, 0);
      leftBlock.position.set(0.1 * effectiveSlip, -0.18 * effectiveSlip, 0);

      // Push force arrows inward rhythmically
      const push = Math.sin(elapsed * 4) * 0.15 * stress;
      leftArrow.position.x = -4.65 + push + stress * 0.25;
      rightArrow.position.x = 4.65 - push - stress * 0.25;

      // Focus flashes bright during rupture
      const rupturing = loop >= 0.4 && stress > 0.2;
      focusGlow.scale.setScalar(rupturing ? 1.15 + Math.sin(elapsed * 20) * 0.2 : 0.45 + stress * 0.4);

      shockRings.forEach((ring, i) => {
        if (!rupturing) {
          (ring.material as THREE.MeshBasicMaterial).opacity = 0;
          return;
        }
        const phase = ((loop - 0.4) * 1.65 + i * 0.28) % 1;
        ring.scale.setScalar(0.35 + phase * 3.8);
        (ring.material as THREE.MeshBasicMaterial).opacity = (1 - phase) * 0.9 * stress;
      });
    },
    dispose: () => disposeGroupResources(group, sharedTex),
  };
}

/**
 * 4. Rock Folds in Flexible Strata (تشكل الطيات في الصخور المرنة)
 */
export function buildRockFoldsScene(
  textures: GeologicalTextures,
  sharedTex: Set<THREE.Texture>,
): PhenomenonSceneHandle {
  const group = new THREE.Group();
  addContactShadow(group, textures, -1.85, 10.2, 6.0);

  // 5 distinct stacked flexible rock layers whose vertices deform smoothly into anticlines & synclines
  const layerConfigs = [
    { color: 0x3b4252, yOffset: -1.15, thickness: 0.44 },
    { color: 0x7c4a32, yOffset: -0.71, thickness: 0.44 },
    { color: 0xc29b61, yOffset: -0.27, thickness: 0.44 },
    { color: 0xd97706, yOffset: 0.17, thickness: 0.44 },
    { color: 0x4d7c3f, yOffset: 0.61, thickness: 0.34 },
  ];

  interface DeformableLayer {
    geo: THREE.BoxGeometry;
    base: Float32Array;
    yOffset: number;
  }

  const layers: DeformableLayer[] = [];

  layerConfigs.forEach((cfg) => {
    const geo = new THREE.BoxGeometry(6.4, cfg.thickness, 2.8, 48, 2, 6);
    const base = Float32Array.from(geo.attributes.position.array);
    const mat = new THREE.MeshStandardMaterial({
      color: cfg.color,
      roughness: 0.78,
      metalness: 0.04,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = cfg.yOffset;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    layers.push({ geo, base, yOffset: cfg.yOffset });
  });

  // Opposing horizontal compression arrows
  const leftArrow = createForceArrow(0xdc2626, 1.25);
  leftArrow.position.set(-4.6, 0, 0.2);
  group.add(leftArrow);

  const rightArrow = createForceArrow(0xdc2626, 1.25);
  rightArrow.rotation.y = Math.PI;
  rightArrow.position.set(4.6, 0, 0.2);
  group.add(rightArrow);

  return {
    group,
    cameraPosition: [0.3, 2.9, 7.9],
    cameraTarget: [0, 0.2, 0],
    update: (elapsed, _delta, foldPct) => {
      const targetAmp = THREE.MathUtils.clamp(foldPct / 100, 0, 1);
      // Gentle living breathing oscillation around the user's chosen compression level
      const waveAnim = 0.72 + 0.28 * Math.sin(elapsed * 1.45);
      const foldFactor = targetAmp * waveAnim;

      // Horizontal shortening (تقلص الصخور) + sinusoidal vertical buckling (طية محدبة ومقعرة)
      const shortenScale = 1 - foldFactor * 0.24;
      const ampY = foldFactor * 0.92;

      layers.forEach((layer) => {
        const pos = layer.geo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < pos.count; i++) {
          const bx = layer.base[i * 3];
          const by = layer.base[i * 3 + 1];
          const bz = layer.base[i * 3 + 2];

          const nx = bx * shortenScale;
          // Cosine wave creates central anticline peak at x=0 and flanking synclines
          const foldY = Math.cos((bx / 3.2) * Math.PI * 1.55) * ampY;
          pos.setXYZ(i, nx, by + foldY, bz);
        }
        pos.needsUpdate = true;
        layer.geo.computeVertexNormals();
      });

      const edgeX = 3.2 * shortenScale + 1.38;
      leftArrow.position.x = -edgeX;
      rightArrow.position.x = edgeX;
    },
    dispose: () => disposeGroupResources(group, sharedTex),
  };
}

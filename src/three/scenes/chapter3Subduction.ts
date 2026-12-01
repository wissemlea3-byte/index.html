import * as THREE from 'three';
import type { GeologicalTextures } from '../proceduralTextures';
import {
  addContactShadow,
  createForceArrow,
  disposeGroupResources,
  type PhenomenonSceneHandle,
} from '../sceneHelpers';

/**
 * 9. Subduction Zone & Oceanic Trench (ظاهرة الغوص وتشكل الخندق والزلازل والبراكين)
 */
export function buildSubductionZoneScene(
  textures: GeologicalTextures,
  sharedTex: Set<THREE.Texture>,
): PhenomenonSceneHandle {
  const group = new THREE.Group();
  addContactShadow(group, textures, -2.3, 11.4, 6.2);

  // Hot mantle asthenosphere block
  const mantle = new THREE.Mesh(
    new THREE.BoxGeometry(8.2, 2.3, 3.6),
    new THREE.MeshStandardMaterial({
      map: textures.magma,
      color: 0xc2410c,
      roughness: 0.58,
      transparent: true,
      opacity: 0.72,
    }),
  );
  mantle.position.set(0, -1.05, 0);
  group.add(mantle);

  // Dense Oceanic Plate sliding horizontally then bending downward (Subducting Slab)
  const oceanicHorizontal = new THREE.Mesh(
    new THREE.BoxGeometry(3.5, 0.42, 3.55),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.82 }),
  );
  oceanicHorizontal.position.set(-2.35, 0.25, 0);
  group.add(oceanicHorizontal);

  const subductingSlab = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.42, 3.52),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 }),
  );
  subductingSlab.position.set(0.35, -0.78, 0);
  subductingSlab.rotation.z = -0.68;
  group.add(subductingSlab);

  // Animated conveyor markers traveling down the subducting slab!
  const slabMarkers: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const mk = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.46, 3.62),
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.75 }),
    );
    group.add(mk);
    slabMarkers.push(mk);
  }

  // Ocean water with deep V-shaped Oceanic Trench depression at x ≈ -0.95
  const oceanWater = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 0.52, 3.56),
    new THREE.MeshStandardMaterial({
      map: textures.ocean,
      color: 0x0284c7,
      roughness: 0.14,
      transparent: true,
      opacity: 0.65,
    }),
  );
  oceanWater.position.set(-2.3, 0.72, 0);
  group.add(oceanWater);

  // Less-dense Continental Crust riding over the subducting oceanic plate
  const continentalCrust = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 0.96, 3.58),
    new THREE.MeshStandardMaterial({ map: textures.strata, roughness: 0.85 }),
  );
  continentalCrust.position.set(1.9, 0.56, 0);
  continentalCrust.castShadow = true;
  continentalCrust.receiveShadow = true;
  group.add(continentalCrust);

  const landTop = new THREE.Mesh(
    new THREE.BoxGeometry(4.22, 0.14, 3.6),
    new THREE.MeshStandardMaterial({ map: textures.land, roughness: 0.82 }),
  );
  landTop.position.set(1.9, 1.08, 0);
  group.add(landTop);

  // Coastal Explosive Volcano formed by rising gas-rich magma
  const volcanoCone = new THREE.Mesh(
    new THREE.ConeGeometry(1.15, 1.45, 16),
    new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.88 }),
  );
  volcanoCone.position.set(2.2, 1.82, 0);
  volcanoCone.castShadow = true;
  group.add(volcanoCone);

  const craterGlow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.18, 0.12, 12),
    new THREE.MeshStandardMaterial({
      color: 0xff4500,
      emissive: 0xff3b00,
      emissiveIntensity: 1.8,
    }),
  );
  craterGlow.position.set(2.2, 2.52, 0);
  group.add(craterGlow);

  // Rising magma blobs from melted slab up through conduit to volcano
  const magmaBlobs: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const blob = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 12, 12),
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xea580c,
        emissiveIntensity: 1.5,
      }),
    );
    group.add(blob);
    magmaBlobs.push(blob);
  }

  // Rising ash puffs above coastal volcano
  const ashPuffs: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 12, 12),
      new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        roughness: 0.95,
        transparent: true,
        opacity: 0.72,
      }),
    );
    group.add(puff);
    ashPuffs.push(puff);
  }

  // Benioff Zone Earthquake Focus Flashes along the inclined contact plane
  const quakeFlashes: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const q = new THREE.Mesh(
      new THREE.RingGeometry(0.14, 0.24, 24),
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      }),
    );
    q.position.set(-0.2 + i * 0.65, -0.35 - i * 0.52, 1.82);
    group.add(q);
    quakeFlashes.push(q);
  }

  // Compression force arrow pushing oceanic plate toward trench
  const pushArrow = createForceArrow(0xf59e0b, 1.25);
  pushArrow.position.set(-3.7, 1.25, 0.3);
  group.add(pushArrow);

  return {
    group,
    cameraPosition: [0.3, 3.1, 8.9],
    cameraTarget: [0.2, 0.25, 0],
    update: (elapsed, _delta, rateCm) => {
      const rate = rateCm * 0.08;

      // Move oceanic crust markers along horizontal shelf and dive smoothly down the Benioff slope!
      slabMarkers.forEach((mk, i) => {
        const t = (elapsed * rate * 0.32 + i / slabMarkers.length) % 1;
        if (t < 0.45) {
          const u = t / 0.45;
          mk.position.set(THREE.MathUtils.lerp(-4.0, -0.75, u), 0.25, 0);
          mk.rotation.z = 0;
        } else {
          const u = (t - 0.45) / 0.55;
          mk.position.set(
            THREE.MathUtils.lerp(-0.75, 1.55, u),
            THREE.MathUtils.lerp(0.18, -1.72, u),
            0,
          );
          mk.rotation.z = -0.68;
        }
      });

      // Rising magma blobs from melting zone up into coastal volcano
      magmaBlobs.forEach((blob, i) => {
        const ph = (elapsed * (0.35 + rate * 0.3) + i / magmaBlobs.length) % 1;
        blob.position.set(
          THREE.MathUtils.lerp(1.4, 2.2, ph) + Math.sin(elapsed * 4 + i) * 0.08,
          THREE.MathUtils.lerp(-1.4, 2.45, ph),
          0.35 * (1 - ph),
        );
        blob.scale.setScalar(0.85 + Math.sin(ph * Math.PI) * 0.45);
      });

      // Erupting ash cloud puffs
      ashPuffs.forEach((puff, i) => {
        const ph = (elapsed * (0.4 + rate * 0.25) + i / ashPuffs.length) % 1;
        puff.position.set(
          2.2 + Math.sin(elapsed * 1.5 + i) * 0.22 * ph,
          2.55 + ph * 1.65,
          Math.cos(i * 1.9) * 0.18 * ph,
        );
        puff.scale.setScalar(0.65 + ph * 1.65);
        (puff.material as THREE.MeshStandardMaterial).opacity = (1 - ph) * 0.78;
      });

      // Pulse earthquake foci along subducting contact
      quakeFlashes.forEach((q, i) => {
        const ph = (elapsed * 1.1 + i * 0.33) % 1;
        q.scale.setScalar(0.4 + ph * 2.2);
        (q.material as THREE.MeshBasicMaterial).opacity = (1 - ph) * 0.95;
      });

      pushArrow.position.x = -3.7 + Math.sin(elapsed * 3) * 0.2;
    },
    dispose: () => disposeGroupResources(group, sharedTex),
  };
}

/**
 * 10. Explosive vs Effusive Volcano Comparison (البركان الانفجاري مقابل البركان الطفحي)
 */
export function buildVolcanoComparisonScene(
  textures: GeologicalTextures,
  sharedTex: Set<THREE.Texture>,
): PhenomenonSceneHandle {
  const group = new THREE.Group();
  addContactShadow(group, textures, -1.65, 11.4, 6.2);

  // Shared stratified bedrock base
  const bedrock = new THREE.Mesh(
    new THREE.BoxGeometry(8.6, 1.3, 3.6),
    new THREE.MeshStandardMaterial({ map: textures.strata, roughness: 0.88 }),
  );
  bedrock.position.y = -0.92;
  bedrock.receiveShadow = true;
  group.add(bedrock);

  // ================= LEFT SIDE: EFFUSIVE VOLCANO (البركان الطفحي) =================
  const effGroup = new THREE.Group();
  effGroup.position.set(-2.2, -0.28, 0);

  // Broad, gentle shield volcano slope
  const shieldCone = new THREE.Mesh(
    new THREE.ConeGeometry(1.95, 1.35, 24),
    new THREE.MeshStandardMaterial({ color: 0x3f434a, roughness: 0.86 }),
  );
  shieldCone.position.y = 0.67;
  shieldCone.castShadow = true;
  effGroup.add(shieldCone);

  // Magma chamber & conduit visible on front cutaway
  const effChamber = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 1.2 }),
  );
  effChamber.position.set(0, -0.55, 1.45);
  effChamber.scale.set(1.3, 0.7, 0.45);
  effGroup.add(effChamber);

  const effConduit = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.14, 1.9, 10),
    new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 1.3 }),
  );
  effConduit.position.set(0, 0.42, 0);
  effGroup.add(effConduit);

  // Flowing smooth glowing lava droplets running down the gentle slopes
  const lavaDrops: { mesh: THREE.Mesh; angle: number; phase: number }[] = [];
  for (let i = 0; i < 18; i++) {
    const drop = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 10, 10),
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xf97316,
        emissiveIntensity: 1.5,
        roughness: 0.2,
      }),
    );
    effGroup.add(drop);
    lavaDrops.push({
      mesh: drop,
      angle: ((i % 6) / 6) * Math.PI * 2,
      phase: (i / 18),
    });
  }
  group.add(effGroup);

  // ================= RIGHT SIDE: EXPLOSIVE VOLCANO (البركان الانفجاري) =================
  const expGroup = new THREE.Group();
  expGroup.position.set(2.2, -0.28, 0);

  // Steep stratovolcano cone with open crater
  const stratoCone = new THREE.Mesh(
    new THREE.ConeGeometry(1.65, 2.05, 24),
    new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.9 }),
  );
  stratoCone.position.y = 1.02;
  stratoCone.castShadow = true;
  expGroup.add(stratoCone);

  // Visible front cutaway Magma Chamber (غرفة ماغماتية) + Chimney (مدخنة)
  const expChamber = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 18, 18),
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 1.6 }),
  );
  expChamber.position.set(0, -0.55, 1.48);
  expChamber.scale.set(1.4, 0.85, 0.5);
  expGroup.add(expChamber);

  const expChimney = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.18, 2.55, 12),
    new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xdc2626, emissiveIntensity: 1.6 }),
  );
  expChimney.position.set(0, 0.72, 0.12);
  expGroup.add(expChimney);

  // Towering billowing pyroclastic ash cloud (سحابة رماد وغازات)
  const ashCloud: { mesh: THREE.Mesh; offset: number; rad: number }[] = [];
  for (let i = 0; i < 14; i++) {
    const puff = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.28, 1),
      new THREE.MeshStandardMaterial({
        color: i % 3 === 0 ? 0x475569 : 0x94a3b8,
        roughness: 0.96,
        transparent: true,
        opacity: 0.85,
      }),
    );
    expGroup.add(puff);
    ashCloud.push({ mesh: puff, offset: i / 14, rad: 0.2 + (i % 4) * 0.14 });
  }

  // Ballistic glowing volcanic bombs (قنابل بركانية) launched along parabolic arcs!
  const bombs: { mesh: THREE.Mesh; vx: number; vz: number; phase: number }[] = [];
  for (let i = 0; i < 10; i++) {
    const bomb = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.1, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xff4500,
        emissiveIntensity: 1.9,
      }),
    );
    expGroup.add(bomb);
    const a = (i / 10) * Math.PI * 2;
    bombs.push({
      mesh: bomb,
      vx: Math.cos(a) * (0.9 + (i % 3) * 0.35),
      vz: Math.sin(a) * (0.8 + (i % 2) * 0.3),
      phase: i / 10,
    });
  }
  group.add(expGroup);

  return {
    group,
    cameraPosition: [0, 3.1, 9.2],
    cameraTarget: [0, 0.75, 0],
    update: (elapsed, _delta, gasPressurePct) => {
      const power = THREE.MathUtils.clamp(gasPressurePct / 100, 0.15, 1);

      // Smooth fluid lava rivers gliding down effusive volcano slopes (no explosion!)
      lavaDrops.forEach((d) => {
        const t = (elapsed * 0.42 + d.phase) % 1;
        const radius = 0.15 + t * 1.72;
        const height = 1.36 * (1 - t) + 0.04;
        d.mesh.position.set(Math.cos(d.angle) * radius, height, Math.sin(d.angle) * radius);
        d.mesh.scale.set(1.3, 0.65, 1.3);
      });

      // Violent explosive ash plume & pressure pulsing on right volcano
      const chamberPulse = 1 + Math.sin(elapsed * 10) * 0.12 * power;
      expChamber.scale.set(1.4 * chamberPulse, 0.85 * chamberPulse, 0.5);

      ashCloud.forEach((p, idx) => {
        const ph = (elapsed * (0.45 + power * 0.45) + p.offset) % 1;
        const spread = ph * (0.95 + power * 0.75);
        p.mesh.position.set(
          Math.cos(idx * 2.1 + elapsed) * spread * p.rad * 2.2,
          2.02 + ph * (1.8 + power * 1.4),
          Math.sin(idx * 2.1 + elapsed) * spread * p.rad * 1.6,
        );
        p.mesh.scale.setScalar(0.55 + ph * (1.45 + power * 0.8));
        (p.mesh.material as THREE.MeshStandardMaterial).opacity = (1 - ph) * 0.86;
      });

      // Parabolic volcanic bombs shooting out of crater
      bombs.forEach((b) => {
        const t = (elapsed * (0.65 + power * 0.55) + b.phase) % 1;
        const x = b.vx * t * (0.8 + power * 0.7);
        const z = b.vz * t * (0.8 + power * 0.7);
        const y = 2.0 + (3.2 * power * t - 4.6 * t * t);
        b.mesh.position.set(x, Math.max(0.1, y), z);
        b.mesh.rotation.x += 0.12;
        b.mesh.rotation.y += 0.09;
        b.mesh.visible = y > 0.15;
      });
    },
    dispose: () => disposeGroupResources(group, sharedTex),
  };
}

/**
 * 11. Formation of the Himalayas (تشكل جبال الهيمالايا بتصادم الهند مع آسيا)
 */
export function buildHimalayasCollisionScene(
  textures: GeologicalTextures,
  sharedTex: Set<THREE.Texture>,
): PhenomenonSceneHandle {
  const group = new THREE.Group();
  addContactShadow(group, textures, -1.9, 11.2, 6.2);

  // Underlying Mantle base
  const mantle = new THREE.Mesh(
    new THREE.BoxGeometry(8.2, 1.25, 3.6),
    new THREE.MeshStandardMaterial({ map: textures.magma, roughness: 0.58 }),
  );
  mantle.position.y = -1.2;
  group.add(mantle);

  // Closing ancient ocean slab (vanishes via subduction as India reaches Asia)
  const oceanSlab = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.35, 3.56),
    new THREE.MeshStandardMaterial({
      map: textures.ocean,
      color: 0x0284c7,
      roughness: 0.16,
      transparent: true,
      opacity: 0.82,
    }),
  );
  oceanSlab.position.set(0, 0.25, 0);
  group.add(oceanSlab);

  // Subducting oceanic root diving beneath Asia
  const divingRoot = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.32, 3.48),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.86 }),
  );
  divingRoot.position.set(0.35, -0.7, 0);
  divingRoot.rotation.z = -0.75;
  group.add(divingRoot);

  // Indian Continental Plate (moves from left toward Asia)
  const indiaPlate = new THREE.Group();
  const indiaCrust = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.9, 3.58),
    new THREE.MeshStandardMaterial({ map: textures.strata, roughness: 0.85 }),
  );
  indiaCrust.position.y = -0.05;
  indiaCrust.castShadow = true;
  indiaPlate.add(indiaCrust);

  const indiaTop = new THREE.Mesh(
    new THREE.BoxGeometry(3.22, 0.14, 3.6),
    new THREE.MeshStandardMaterial({ color: 0xb48448, roughness: 0.82 }),
  );
  indiaTop.position.y = 0.44;
  indiaPlate.add(indiaTop);
  group.add(indiaPlate);

  // Asian Continental Plate (right side)
  const asiaPlate = new THREE.Group();
  const asiaCrust = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.9, 3.58),
    new THREE.MeshStandardMaterial({ map: textures.strata, roughness: 0.85 }),
  );
  asiaCrust.position.y = -0.05;
  asiaCrust.castShadow = true;
  asiaPlate.add(asiaCrust);

  const asiaTop = new THREE.Mesh(
    new THREE.BoxGeometry(3.22, 0.14, 3.6),
    new THREE.MeshStandardMaterial({ map: textures.land, roughness: 0.82 }),
  );
  asiaTop.position.y = 0.44;
  asiaPlate.add(asiaTop);
  group.add(asiaPlate);

  // Uplifting Snow-Capped Himalayan Range (multi-peak composite mountain massif)
  const himalayaMassif = new THREE.Group();
  const peakSpecs = [
    { x: 0, z: 0, r: 1.05, h: 2.35 },
    { x: -0.78, z: 0.55, r: 0.82, h: 1.75 },
    { x: 0.72, z: -0.5, r: 0.88, h: 1.95 },
    { x: -0.55, z: -0.82, r: 0.72, h: 1.55 },
    { x: 0.65, z: 0.78, r: 0.78, h: 1.68 },
    { x: 0.08, z: -1.15, r: 0.65, h: 1.42 },
  ];
  const snowMat = new THREE.MeshStandardMaterial({
    map: textures.snowRock,
    roughness: 0.72,
    metalness: 0.05,
  });
  peakSpecs.forEach((p) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(p.r, p.h, 6), snowMat);
    cone.position.set(p.x, p.h / 2, p.z);
    cone.rotation.y = p.x * 1.4;
    cone.castShadow = true;
    cone.receiveShadow = true;
    himalayaMassif.add(cone);
  });
  himalayaMassif.position.set(0.1, 0.35, 0);
  group.add(himalayaMassif);

  // Compression force arrow pushing India northward into Asia
  const indiaArrow = createForceArrow(0xf59e0b, 1.35);
  indiaArrow.position.set(-4.35, 0.95, 0.2);
  group.add(indiaArrow);

  return {
    group,
    cameraPosition: [0.4, 3.2, 8.8],
    cameraTarget: [0, 0.5, 0],
    update: (elapsed, _delta, collisionPct) => {
      const baseP = THREE.MathUtils.clamp(collisionPct / 100, 0, 1);
      const pulse = Math.sin(elapsed * 1.1) * 0.07;
      const p = THREE.MathUtils.clamp(baseP + pulse, 0, 1);

      // Phase 1 (0 -> 0.5): India closes the intervening ocean
      const oceanClose = THREE.MathUtils.clamp(p / 0.52, 0, 1);
      indiaPlate.position.x = THREE.MathUtils.lerp(-2.75, -1.45, oceanClose);
      asiaPlate.position.x = THREE.MathUtils.lerp(2.75, 1.65, oceanClose);

      oceanSlab.scale.x = Math.max(0.01, 1 - oceanClose);
      oceanSlab.visible = oceanClose < 0.96;

      // Subducting oceanic crust sinks deeper as ocean closes
      divingRoot.position.y = THREE.MathUtils.lerp(-0.35, -1.35, p);

      // Phase 2 (0.45 -> 1.0): Continental collision crumples & lifts the snow-capped Himalayas!
      const uplift = THREE.MathUtils.clamp((p - 0.38) / 0.62, 0, 1);
      const smoothUplift = uplift * uplift * (3 - 2 * uplift);
      himalayaMassif.scale.set(0.65 + smoothUplift * 0.45, Math.max(0.04, smoothUplift * 1.15), 1);
      himalayaMassif.visible = uplift > 0.02;

      indiaArrow.position.x = indiaPlate.position.x - 1.9 + Math.sin(elapsed * 3.5) * 0.15;
    },
    dispose: () => disposeGroupResources(group, sharedTex),
  };
}

/**
 * 12. Formation of the Andes Mountains (تشكل جبال الأنديز بغوص صفيحة نازكا)
 */
export function buildAndesMountainsScene(
  textures: GeologicalTextures,
  sharedTex: Set<THREE.Texture>,
): PhenomenonSceneHandle {
  const group = new THREE.Group();
  addContactShadow(group, textures, -2.1, 11.4, 6.2);

  // Mantle base
  const mantle = new THREE.Mesh(
    new THREE.BoxGeometry(8.4, 2.0, 3.6),
    new THREE.MeshStandardMaterial({
      map: textures.magma,
      color: 0xc2410c,
      roughness: 0.58,
      transparent: true,
      opacity: 0.72,
    }),
  );
  mantle.position.y = -0.95;
  group.add(mantle);

  // Nazca Oceanic Plate (left) subducting cleanly under South America
  const nazcaShelf = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.38, 3.54),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.84 }),
  );
  nazcaShelf.position.set(-2.6, 0.25, 0);
  group.add(nazcaShelf);

  const nazcaDive = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.38, 3.5),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.86 }),
  );
  nazcaDive.position.set(0.05, -0.75, 0);
  nazcaDive.rotation.z = -0.62;
  group.add(nazcaDive);

  // Pacific Ocean water over Nazca plate
  const pacificWater = new THREE.Mesh(
    new THREE.BoxGeometry(3.35, 0.52, 3.56),
    new THREE.MeshStandardMaterial({
      map: textures.ocean,
      color: 0x0284c7,
      roughness: 0.16,
      transparent: true,
      opacity: 0.68,
    }),
  );
  pacificWater.position.set(-2.55, 0.7, 0);
  group.add(pacificWater);

  // South American Continental Plate (thickens under compression + magma intrusion)
  const samCrust = new THREE.Mesh(
    new THREE.BoxGeometry(4.5, 0.98, 3.58),
    new THREE.MeshStandardMaterial({ map: textures.strata, roughness: 0.85 }),
  );
  samCrust.position.set(1.9, 0.54, 0);
  samCrust.castShadow = true;
  group.add(samCrust);

  const samTop = new THREE.Mesh(
    new THREE.BoxGeometry(4.52, 0.14, 3.6),
    new THREE.MeshStandardMaterial({ color: 0x6b8e4e, roughness: 0.84 }),
  );
  samTop.position.set(1.9, 1.06, 0);
  group.add(samTop);

  // Rising solidifying magma plutons inside the thickened continental root
  const plutons: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const pl = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 14, 14),
      new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0xdc2626,
        emissiveIntensity: 1.2,
        roughness: 0.35,
      }),
    );
    pl.position.set(0.95 + (i % 2) * 0.45, -0.35 + i * 0.32, (i - 1.5) * 0.82);
    group.add(pl);
    plutons.push(pl);
  }

  // Volcanic Andes Chain running along the coastal margin (Z axis)
  const andesChain = new THREE.Group();
  const andesPeaks = [
    { x: 0.9, z: -1.05, r: 0.72, h: 1.65, active: true },
    { x: 1.05, z: -0.15, r: 0.9, h: 2.1, active: true },
    { x: 0.95, z: 0.85, r: 0.78, h: 1.8, active: false },
    { x: 1.65, z: 0.35, r: 0.68, h: 1.45, active: false },
  ];
  const andesMat = new THREE.MeshStandardMaterial({ color: 0x785038, roughness: 0.88 });
  const snowTipMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.65 });

  const smokePuffs: { mesh: THREE.Mesh; bx: number; bz: number; bh: number; offset: number }[] = [];

  andesPeaks.forEach((pk, idx) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(pk.r, pk.h, 8), andesMat);
    cone.position.set(pk.x, pk.h / 2, pk.z);
    cone.castShadow = true;
    andesChain.add(cone);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(pk.r * 0.32, pk.h * 0.3, 8), snowTipMat);
    cap.position.set(pk.x, pk.h * 0.86, pk.z);
    andesChain.add(cap);

    if (pk.active) {
      for (let s = 0; s < 3; s++) {
        const puff = new THREE.Mesh(
          new THREE.SphereGeometry(0.18, 10, 10),
          new THREE.MeshStandardMaterial({
            color: 0x94a3b8,
            transparent: true,
            opacity: 0.72,
          }),
        );
        group.add(puff);
        smokePuffs.push({ mesh: puff, bx: pk.x, bz: pk.z, bh: pk.h, offset: (idx * 0.4 + s / 3) % 1 });
      }
    }
  });
  andesChain.position.y = 1.02;
  group.add(andesChain);

  // Nazca subduction force arrow
  const nazcaArrow = createForceArrow(0x38bdf8, 1.25);
  nazcaArrow.position.set(-3.7, 1.25, 0.3);
  group.add(nazcaArrow);

  return {
    group,
    cameraPosition: [0.3, 3.2, 8.9],
    cameraTarget: [0.2, 0.45, 0],
    update: (elapsed, _delta, growthPct) => {
      const g = THREE.MathUtils.clamp(growthPct / 100, 0.08, 1);
      const breathe = 0.92 + Math.sin(elapsed * 1.4) * 0.08;
      const effG = g * breathe;

      // Crust thickens & Andes chain grows taller with magma accumulation
      samCrust.scale.y = 0.85 + effG * 0.42;
      andesChain.scale.set(0.8 + effG * 0.25, 0.25 + effG * 0.9, 1);

      // Rising pulsing magma chambers inside continental root
      plutons.forEach((pl, i) => {
        const sc = 0.65 + effG * 0.55 + Math.sin(elapsed * 3.5 + i) * 0.1;
        pl.scale.setScalar(sc);
      });

      // Volcanic smoke rising from active Andes peaks
      const chainScaleY = 0.25 + effG * 0.9;
      smokePuffs.forEach((sp) => {
        const ph = (elapsed * 0.48 + sp.offset) % 1;
        const topY = 1.02 + sp.bh * chainScaleY;
        sp.mesh.position.set(
          sp.bx + ph * 0.38,
          topY + ph * 1.15,
          sp.bz + Math.sin(elapsed * 2 + sp.offset * 6) * 0.12,
        );
        sp.mesh.scale.setScalar(0.55 + ph * 1.35);
        (sp.mesh.material as THREE.MeshStandardMaterial).opacity = (1 - ph) * 0.72 * g;
      });

      nazcaArrow.position.x = -3.7 + Math.sin(elapsed * 3) * 0.18;
    },
    dispose: () => disposeGroupResources(group, sharedTex),
  };
}

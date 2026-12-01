import * as THREE from 'three';
import type { GeologicalTextures } from '../proceduralTextures';
import {
  addContactShadow,
  createForceArrow,
  disposeGroupResources,
  type PhenomenonSceneHandle,
} from '../sceneHelpers';

function buildContinentMesh(
  points: [number, number][],
  color: number,
  height = 0.28,
): THREE.Mesh {
  const shape = new THREE.Shape();
  points.forEach(([x, y], idx) => {
    if (idx === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0.06 }),
  );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * 5. Wegener's Continental Drift (نظرية زحزحة القارات لفيجنر 1910)
 */
export function buildContinentalDriftScene(
  textures: GeologicalTextures,
  sharedTex: Set<THREE.Texture>,
): PhenomenonSceneHandle {
  const group = new THREE.Group();
  addContactShadow(group, textures, -0.75, 11.2, 8.2);

  // Curved / bevelled oceanic globe platform
  const oceanSlab = new THREE.Mesh(
    new THREE.CylinderGeometry(4.4, 4.2, 0.55, 48),
    new THREE.MeshStandardMaterial({
      map: textures.ocean,
      roughness: 0.22,
      metalness: 0.14,
    }),
  );
  oceanSlab.position.y = -0.35;
  oceanSlab.receiveShadow = true;
  group.add(oceanSlab);

  // Glowing mid-ocean rift seam appearing as continents drift apart
  const riftLine = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.05, 5.2),
    new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 1.1,
    }),
  );
  riftLine.position.set(0, -0.05, 0.1);
  group.add(riftLine);

  // South America sculpted continent (fits into Africa's Gulf of Guinea!)
  const southAmerica = new THREE.Group();
  const saMesh = buildContinentMesh(
    [
      [-1.35, 1.15],
      [-0.25, 1.0],
      [0.35, 0.3], // Northeast nose of Brazil
      [-0.08, -0.45],
      [-0.45, -1.65],
      [-0.95, -1.5],
      [-1.2, -0.3],
      [-1.55, 0.45],
    ],
    0x4d7c3f,
  );
  southAmerica.add(saMesh);

  // Matching Geological Rock Band (الشاهد الجيولوجي) & Fossil Badge (الشاهد المستحاثاتي) on South America
  const saRockBand = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 0.07, 0.26),
    new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.65 }),
  );
  saRockBand.position.set(-0.35, 0.34, 0.25);
  southAmerica.add(saRockBand);

  const saFossil = new THREE.Mesh(
    new THREE.TorusGeometry(0.15, 0.05, 10, 22),
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xd97706,
      emissiveIntensity: 0.45,
      roughness: 0.3,
    }),
  );
  saFossil.rotation.x = Math.PI / 2;
  saFossil.position.set(-0.28, 0.37, 0.72);
  southAmerica.add(saFossil);
  group.add(southAmerica);

  // Africa sculpted continent (matching concavity for Brazil's nose)
  const africa = new THREE.Group();
  const afMesh = buildContinentMesh(
    [
      [-0.45, 1.55],
      [1.15, 1.45],
      [1.7, 0.55],
      [1.25, -0.55],
      [0.75, -1.55],
      [0.15, -1.45],
      [0.15, -0.35],
      [0.45, 0.25], // Gulf of Guinea indent
      [-0.35, 0.45],
      [-0.75, 0.95],
    ],
    0xb48448,
  );
  africa.add(afMesh);

  const afRockBand = new THREE.Mesh(
    new THREE.BoxGeometry(0.78, 0.07, 0.26),
    new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.65 }),
  );
  afRockBand.position.set(0.55, 0.34, 0.25);
  africa.add(afRockBand);

  const afFossil = new THREE.Mesh(
    new THREE.TorusGeometry(0.15, 0.05, 10, 22),
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xd97706,
      emissiveIntensity: 0.45,
      roughness: 0.3,
    }),
  );
  afFossil.rotation.x = Math.PI / 2;
  afFossil.position.set(0.45, 0.37, 0.72);
  africa.add(afFossil);
  group.add(africa);

  // North America & Eurasia hints drifting northward
  const northAmerica = buildContinentMesh(
    [
      [-1.5, 0.9],
      [-0.3, 1.05],
      [-0.2, 0.15],
      [-1.1, -0.1],
      [-1.7, 0.35],
    ],
    0x3f704d,
    0.24,
  );
  group.add(northAmerica);

  const eurasia = buildContinentMesh(
    [
      [-0.2, 0.95],
      [1.55, 1.05],
      [1.65, 0.1],
      [0.2, 0.0],
    ],
    0x7c8f4c,
    0.24,
  );
  group.add(eurasia);

  // Glowing matching link line connecting fossils across the Atlantic
  const fossilBridge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 1, 8),
    new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.8 }),
  );
  fossilBridge.rotation.z = Math.PI / 2;
  fossilBridge.position.set(0.05, 0.38, 0.72);
  group.add(fossilBridge);

  return {
    group,
    cameraPosition: [0, 5.8, 6.2],
    cameraTarget: [0, 0, 0.1],
    update: (elapsed, _delta, maSlider) => {
      // Blend user slider (0..200 Ma) with gentle living drift cycle
      const baseT = THREE.MathUtils.clamp(maSlider / 200, 0, 1);
      const subtleOsc = Math.sin(elapsed * 0.9) * 0.08;
      const drift = THREE.MathUtils.clamp(baseT + subtleOsc, 0, 1);

      // Pangaea (drift=0): continents interlock tightly; Present (drift=1): separated by Atlantic Ocean
      southAmerica.position.set(-0.22 - drift * 1.45, 0, 0.25 + drift * 0.15);
      southAmerica.rotation.y = drift * 0.14;

      africa.position.set(0.05 + drift * 1.35, 0, 0.25 - drift * 0.08);
      africa.rotation.y = -drift * 0.1;

      northAmerica.position.set(-0.45 - drift * 1.3, 0, -1.65 - drift * 0.45);
      eurasia.position.set(0.25 + drift * 1.25, 0, -1.7 - drift * 0.4);

      // Rift glow brightens as continents separate
      riftLine.scale.x = 0.25 + drift * 1.8;
      (riftLine.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.25 + drift * 1.3;

      // Fossil link line spans between matching fossils
      const gap = 0.7 + drift * 2.75;
      fossilBridge.scale.y = gap;
      fossilBridge.position.x = -0.04;
      saFossil.rotation.z = elapsed * 1.2;
      afFossil.rotation.z = -elapsed * 1.2;
    },
    dispose: () => disposeGroupResources(group, sharedTex),
  };
}

/**
 * 6. Mid-Ocean Ridge & Seafloor Spreading (نشاط الظهرة المحيطية وتوسع قاع المحيط)
 */
export function buildOceanRidgeScene(
  textures: GeologicalTextures,
  sharedTex: Set<THREE.Texture>,
): PhenomenonSceneHandle {
  const group = new THREE.Group();
  addContactShadow(group, textures, -2.05, 11, 6.4);

  // Hot asthenosphere magma chamber base
  const mantleBase = new THREE.Mesh(
    new THREE.BoxGeometry(7.6, 1.5, 3.8),
    new THREE.MeshStandardMaterial({
      map: textures.magma,
      emissive: 0xd9381e,
      emissiveIntensity: 0.65,
      roughness: 0.45,
    }),
  );
  mantleBase.position.y = -1.2;
  group.add(mantleBase);

  // Central rising incandescent magma column feeding the Rift valley
  const magmaPlume = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.85, 2.3, 18),
    new THREE.MeshStandardMaterial({
      color: 0xff6b00,
      emissive: 0xff4500,
      emissiveIntensity: 1.5,
      roughness: 0.25,
    }),
  );
  magmaPlume.position.y = -0.15;
  group.add(magmaPlume);

  // Left and Right oceanic basalt ridge slopes (with animated conveyor age-banded blocks!)
  const ageColors = [0xea580c, 0x9a3412, 0x57534e, 0x334155, 0x1e293b];
  interface BasaltStrip {
    mesh: THREE.Mesh;
    side: -1 | 1;
    slot: number;
  }
  const strips: BasaltStrip[] = [];

  ([-1, 1] as const).forEach((side) => {
    for (let s = 0; s < 5; s++) {
      const stripGeo = new THREE.BoxGeometry(0.72, 0.72, 3.74);
      const stripMat = new THREE.MeshStandardMaterial({
        color: ageColors[s],
        roughness: 0.78,
        metalness: 0.08,
      });
      const strip = new THREE.Mesh(stripGeo, stripMat);
      strip.castShadow = true;
      strip.receiveShadow = true;
      group.add(strip);
      strips.push({ mesh: strip, side, slot: s });
    }
  });

  // Translucent Ocean Water volume above the ridge
  const waterBox = new THREE.Mesh(
    new THREE.BoxGeometry(7.66, 1.35, 3.84),
    new THREE.MeshStandardMaterial({
      map: textures.ocean,
      color: 0x0284c7,
      roughness: 0.14,
      metalness: 0.1,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    }),
  );
  waterBox.position.y = 1.05;
  group.add(waterBox);

  // Rising glowing lava/bubble particles erupting from the Rift
  const lavaBubbles: THREE.Mesh[] = [];
  for (let i = 0; i < 12; i++) {
    const b = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 10, 10),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf97316,
        emissiveIntensity: 1.6,
      }),
    );
    group.add(b);
    lavaBubbles.push(b);
  }

  // Divergence arrows showing seafloor spreading left & right
  const rightArrow = createForceArrow(0xfacc15, 1.3);
  rightArrow.position.set(1.2, 1.15, 0.2);
  group.add(rightArrow);

  const leftArrow = createForceArrow(0xfacc15, 1.3);
  leftArrow.rotation.y = Math.PI;
  leftArrow.position.set(-1.2, 1.15, 0.2);
  group.add(leftArrow);

  return {
    group,
    cameraPosition: [0.3, 3.2, 8.2],
    cameraTarget: [0, 0.1, 0],
    update: (elapsed, _delta, speedCm) => {
      const rate = speedCm * 0.06;

      // Animate conveyor strips emerging from the Rift and sliding outward while cooling!
      strips.forEach((st) => {
        const progress = (st.slot / 5 + elapsed * rate * 0.22) % 1; // 0 = rift, 1 = outer edge
        const dist = 0.42 + progress * 3.2;
        // Ridge peaks highest near the rift, gently subsides outward
        const ridgeHeight = 0.45 - progress * 0.52;
        st.mesh.position.set(st.side * dist, ridgeHeight, 0);
        st.mesh.rotation.z = -st.side * 0.14;

        // Smooth color shift from incandescent magma orange (young) to dark cooled basalt (old)
        const mat = st.mesh.material as THREE.MeshStandardMaterial;
        if (progress < 0.22) {
          mat.color.setHex(0xea580c);
          mat.emissive.setHex(0xc2410c);
          mat.emissiveIntensity = (1 - progress / 0.22) * 0.9;
        } else if (progress < 0.5) {
          mat.color.setHex(0x6b4433);
          mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0;
        } else {
          mat.color.setHex(0x2d3748);
          mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0;
        }
      });

      // Rising incandescent magma bubbles along the Rift axis
      lavaBubbles.forEach((b, i) => {
        const ph = (elapsed * (0.45 + rate * 0.35) + i / lavaBubbles.length) % 1;
        b.position.set(
          Math.sin(elapsed * 3 + i * 2.1) * 0.22,
          -0.8 + ph * 2.05,
          ((i % 5) - 2) * 0.72,
        );
        b.scale.setScalar((1 - ph * 0.65) * 1.1);
      });

      // Pulse divergence arrows outward
      const shift = Math.sin(elapsed * 3) * 0.18;
      rightArrow.position.x = 1.15 + shift;
      leftArrow.position.x = -1.15 - shift;
      magmaPlume.scale.x = 1 + Math.sin(elapsed * 4) * 0.08;
    },
    dispose: () => disposeGroupResources(group, sharedTex),
  };
}

/**
 * 7. Mantle Convection Currents (تيارات الحمل الحراري وحركة الصفائح)
 */
export function buildConvectionCurrentsScene(
  textures: GeologicalTextures,
  sharedTex: Set<THREE.Texture>,
): PhenomenonSceneHandle {
  const group = new THREE.Group();
  addContactShadow(group, textures, -2.35, 11.2, 6.4);

  // Hot glowing outer core heat source at bottom
  const coreHeat = new THREE.Mesh(
    new THREE.BoxGeometry(7.8, 0.42, 3.2),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 1.35,
      roughness: 0.25,
    }),
  );
  coreHeat.position.y = -2.0;
  group.add(coreHeat);

  // Semi-transparent orange mantle chamber so the glowing 3D thermal loops shine inside!
  const mantleChamber = new THREE.Mesh(
    new THREE.BoxGeometry(7.8, 2.4, 3.1),
    new THREE.MeshStandardMaterial({
      map: textures.magma,
      color: 0xea580c,
      roughness: 0.5,
      transparent: true,
      opacity: 0.56,
    }),
  );
  mantleChamber.position.y = -0.6;
  group.add(mantleChamber);

  // Two diverging lithosphere tectonic plates riding on top + subducting outer ends
  const leftPlate = new THREE.Mesh(
    new THREE.BoxGeometry(3.3, 0.36, 3.16),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.8 }),
  );
  leftPlate.position.set(-1.85, 0.78, 0);
  leftPlate.castShadow = true;
  group.add(leftPlate);

  const rightPlate = new THREE.Mesh(
    new THREE.BoxGeometry(3.3, 0.36, 3.16),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.8 }),
  );
  rightPlate.position.set(1.85, 0.78, 0);
  rightPlate.castShadow = true;
  group.add(rightPlate);

  // Subducting diving end on right trench
  const divingTip = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.32, 3.14),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.84 }),
  );
  divingTip.position.set(3.65, 0.25, 0);
  divingTip.rotation.z = -0.78;
  group.add(divingTip);

  // Central volcano ridge peak + ocean overlay
  const oceanTop = new THREE.Mesh(
    new THREE.BoxGeometry(7.82, 0.28, 3.16),
    new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.16,
      transparent: true,
      opacity: 0.62,
    }),
  );
  oceanTop.position.y = 1.08;
  group.add(oceanTop);

  // Two elliptical 3D Convection Tube Guides (Left CCW loop, Right CW loop)
  const loopGuideMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.28,
  });
  const leftLoopGuide = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.04, 10, 40), loopGuideMat);
  leftLoopGuide.scale.set(1.45, 0.88, 1);
  leftLoopGuide.position.set(-1.85, -0.62, 0.55);
  group.add(leftLoopGuide);

  const rightLoopGuide = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.04, 10, 40), loopGuideMat);
  rightLoopGuide.scale.set(1.45, 0.88, 1);
  rightLoopGuide.position.set(1.85, -0.62, 0.55);
  group.add(rightLoopGuide);

  // Flowing thermal magma droplets orbiting both convection loops (red/yellow rising -> cooler dark-red sinking!)
  interface ThermalOrb {
    mesh: THREE.Mesh;
    side: -1 | 1;
    phaseOffset: number;
  }
  const orbs: ThermalOrb[] = [];
  const orbGeo = new THREE.SphereGeometry(0.15, 12, 12);

  ([-1, 1] as const).forEach((side) => {
    for (let i = 0; i < 14; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf97316,
        emissiveIntensity: 1.2,
        roughness: 0.2,
      });
      const orb = new THREE.Mesh(orbGeo, mat);
      group.add(orb);
      orbs.push({ mesh: orb, side, phaseOffset: (i / 14) * Math.PI * 2 });
    }
  });

  // Pre-allocated Color helpers (zero GC in loop)
  const hotColor = new THREE.Color(0xfef08a);
  const coolColor = new THREE.Color(0x991b1b);

  return {
    group,
    cameraPosition: [0, 2.2, 8.6],
    cameraTarget: [0, -0.2, 0],
    update: (elapsed, _delta, tempC) => {
      const speed = 0.55 + ((tempC - 400) / 1200) * 1.45;

      // Orbit thermal convection particles: rising in center (x≈0), moving outward at top, sinking at outer edges!
      orbs.forEach((o) => {
        // For right cell (side=+1): clockwise (angle decreases), rising at left side of ellipse (angle = PI -> PI/2 -> 0 -> -PI/2)
        // For left cell (side=-1): counter-clockwise (angle increases), rising at right side of ellipse (angle = 0 -> PI/2 -> PI -> 3PI/2)
        const theta = o.side === 1 ? -elapsed * speed + o.phaseOffset : elapsed * speed + o.phaseOffset;
        const cx = o.side * 1.85;
        const rx = 1.52;
        const ry = 0.92;
        const x = cx + Math.cos(theta) * rx;
        const y = -0.62 + Math.sin(theta) * ry;
        o.mesh.position.set(x, y, 0.55 + Math.sin(theta * 2) * 0.25);

        // Hotter near bottom & center rising plume; cooler near outer descending edge
        const heatFactor = THREE.MathUtils.clamp(1 - Math.abs(x) / 3.4, 0, 1) * 0.65 +
          THREE.MathUtils.clamp((-y + 0.5) / 2.0, 0, 1) * 0.35;
        const mat = o.mesh.material as THREE.MeshStandardMaterial;
        mat.color.copy(coolColor).lerp(hotColor, heatFactor);
        mat.emissive.copy(mat.color);
        mat.emissiveIntensity = 0.4 + heatFactor * 1.3;
      });

      // Plates subtly slide outward with convection pull
      const slide = ((elapsed * speed * 0.12) % 0.36);
      leftPlate.position.x = -1.75 - slide;
      rightPlate.position.x = 1.75 + slide;
    },
    dispose: () => disposeGroupResources(group, sharedTex),
  };
}

/**
 * 8. Three Types of Tectonic Plates (أنواع صفائح القشرة الأرضية)
 */
export function buildPlateTypesScene(
  textures: GeologicalTextures,
  sharedTex: Set<THREE.Texture>,
): PhenomenonSceneHandle {
  const group = new THREE.Group();
  addContactShadow(group, textures, -1.55, 11.4, 5.8);

  const plateGroups: THREE.Group[] = [];

  // --- Plate 1 (Left): Purely Oceanic Plate (صفيحة محيطية: نازكا / المحيط الهادي) ---
  const oceanic = new THREE.Group();
  oceanic.position.set(-3.0, 0, 0);

  const ocMantle = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 0.62, 2.5),
    new THREE.MeshStandardMaterial({ map: textures.magma, roughness: 0.55 }),
  );
  ocMantle.position.y = -0.65;
  oceanic.add(ocMantle);

  const ocCrust = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 0.34, 2.5),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.82 }),
  );
  ocCrust.position.y = -0.17;
  ocCrust.castShadow = true;
  oceanic.add(ocCrust);

  // Underwater mid-ocean ridge bump
  const ridgeBump = new THREE.Mesh(
    new THREE.ConeGeometry(0.42, 0.28, 5),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 }),
  );
  ridgeBump.position.set(0, 0.12, 0);
  oceanic.add(ridgeBump);

  const ocWater = new THREE.Mesh(
    new THREE.BoxGeometry(2.32, 0.68, 2.52),
    new THREE.MeshStandardMaterial({
      map: textures.ocean,
      color: 0x0284c7,
      roughness: 0.15,
      transparent: true,
      opacity: 0.72,
    }),
  );
  ocWater.position.y = 0.34;
  oceanic.add(ocWater);
  group.add(oceanic);
  plateGroups.push(oceanic);

  // --- Plate 2 (Center): Purely Continental Plate (صفيحة قارية: الصفيحة العربية) ---
  const continental = new THREE.Group();
  continental.position.set(0, 0, 0);

  const ctMantle = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 0.62, 2.5),
    new THREE.MeshStandardMaterial({ map: textures.magma, roughness: 0.55 }),
  );
  ctMantle.position.y = -0.65;
  continental.add(ctMantle);

  // Thick granite continental crust
  const ctCrust = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 0.92, 2.5),
    new THREE.MeshStandardMaterial({ map: textures.strata, roughness: 0.85 }),
  );
  ctCrust.position.y = 0.12;
  ctCrust.castShadow = true;
  continental.add(ctCrust);

  const ctSurface = new THREE.Mesh(
    new THREE.BoxGeometry(2.32, 0.12, 2.52),
    new THREE.MeshStandardMaterial({ color: 0xc29b61, roughness: 0.86 }),
  );
  ctSurface.position.y = 0.62;
  continental.add(ctSurface);

  // Desert / plateau mountain peaks
  [
    [-0.5, 0.96, -0.35, 0.55, 0.65],
    [0.35, 1.05, 0.25, 0.65, 0.82],
    [-0.1, 0.88, 0.55, 0.45, 0.48],
  ].forEach(([mx, my, mz, r, h]) => {
    const pk = new THREE.Mesh(
      new THREE.ConeGeometry(r, h, 6),
      new THREE.MeshStandardMaterial({ color: 0x92653b, roughness: 0.88 }),
    );
    pk.position.set(mx, my, mz);
    pk.castShadow = true;
    continental.add(pk);
  });
  group.add(continental);
  plateGroups.push(continental);

  // --- Plate 3 (Right): Oceanic-Continental Plate (صفيحة محيطية-قارية: إفريقيا / أمريكا الجنوبية) ---
  const mixed = new THREE.Group();
  mixed.position.set(3.0, 0, 0);

  const mxMantle = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 0.62, 2.5),
    new THREE.MeshStandardMaterial({ map: textures.magma, roughness: 0.55 }),
  );
  mxMantle.position.y = -0.65;
  mixed.add(mxMantle);

  // Left half oceanic
  const mxOcCrust = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.34, 2.5),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.82 }),
  );
  mxOcCrust.position.set(-0.57, -0.17, 0);
  mixed.add(mxOcCrust);

  const mxWater = new THREE.Mesh(
    new THREE.BoxGeometry(1.16, 0.58, 2.52),
    new THREE.MeshStandardMaterial({
      map: textures.ocean,
      color: 0x0284c7,
      roughness: 0.15,
      transparent: true,
      opacity: 0.74,
    }),
  );
  mxWater.position.set(-0.57, 0.29, 0);
  mixed.add(mxWater);

  // Right half continental
  const mxContCrust = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 0.88, 2.5),
    new THREE.MeshStandardMaterial({ map: textures.strata, roughness: 0.85 }),
  );
  mxContCrust.position.set(0.56, 0.1, 0);
  mxContCrust.castShadow = true;
  mixed.add(mxContCrust);

  const mxGreenTop = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 0.12, 2.52),
    new THREE.MeshStandardMaterial({ map: textures.land, roughness: 0.82 }),
  );
  mxGreenTop.position.set(0.56, 0.58, 0);
  mixed.add(mxGreenTop);

  const coastalPeak = new THREE.Mesh(
    new THREE.ConeGeometry(0.45, 0.62, 6),
    new THREE.MeshStandardMaterial({ color: 0x4d7c3f, roughness: 0.84 }),
  );
  coastalPeak.position.set(0.65, 0.92, -0.2);
  coastalPeak.castShadow = true;
  mixed.add(coastalPeak);

  group.add(mixed);
  plateGroups.push(mixed);

  return {
    group,
    cameraPosition: [0, 3.6, 8.8],
    cameraTarget: [0, 0.2, 0],
    update: (elapsed, delta, selectedType) => {
      const idx = Math.round(selectedType) - 1; // 0, 1, or 2
      plateGroups.forEach((pg, i) => {
        const isFocused = i === idx;
        const targetY = (isFocused ? 0.42 : -0.08) + Math.sin(elapsed * 2 + i * 1.4) * 0.06;
        const targetScale = isFocused ? 1.12 : 0.94;
        pg.position.y = THREE.MathUtils.damp(pg.position.y, targetY, 6, delta);
        const s = THREE.MathUtils.damp(pg.scale.x, targetScale, 6, delta);
        pg.scale.setScalar(s);
        pg.rotation.y = Math.sin(elapsed * 0.8 + i) * 0.08;
      });
    },
    dispose: () => disposeGroupResources(group, sharedTex),
  };
}

import * as THREE from 'three';
import type { GeologicalTextures } from './proceduralTextures';

export interface PhenomenonSceneHandle {
  group: THREE.Group;
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
  update: (elapsed: number, delta: number, paramValue: number) => void;
  dispose: () => void;
}

/**
 * Adds a grounded radial contact shadow disc directly beneath a 3D geological diorama.
 */
export function addContactShadow(
  parent: THREE.Group,
  textures: GeologicalTextures,
  y: number,
  scaleX = 9.5,
  scaleZ = 6.5,
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(scaleX, scaleZ);
  const mat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  parent.add(mesh);
  return mesh;
}

/**
 * Builds a multi-part 3D house (foundation + walls + pitched roof + windows + door)
 * pivoted at bottom-center so it sits flush on terrain.
 */
export function createDetailedHouse(
  wallColor: number,
  roofColor: number,
  scale = 1,
): THREE.Group {
  const house = new THREE.Group();

  // Foundation plinth
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.08, 0.58),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85, metalness: 0.05 }),
  );
  base.position.y = 0.04;
  base.castShadow = true;
  base.receiveShadow = true;
  house.add(base);

  // Main walls
  const walls = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 0.46, 0.5),
    new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.72, metalness: 0.02 }),
  );
  walls.position.y = 0.31;
  walls.castShadow = true;
  walls.receiveShadow = true;
  house.add(walls);

  // Pitched roof (4-sided cone rotated 45 deg)
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(0.48, 0.34, 4),
    new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.52, metalness: 0.08 }),
  );
  roof.position.y = 0.7;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  house.add(roof);

  // Windows (glossy dark glass)
  const winMat = new THREE.MeshStandardMaterial({
    color: 0x1e3a5f,
    roughness: 0.12,
    metalness: 0.35,
  });
  const winGeo = new THREE.BoxGeometry(0.11, 0.12, 0.02);
  const w1 = new THREE.Mesh(winGeo, winMat);
  w1.position.set(-0.14, 0.36, 0.255);
  const w2 = new THREE.Mesh(winGeo, winMat);
  w2.position.set(0.14, 0.36, 0.255);
  house.add(w1, w2);

  // Door
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.22, 0.02),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 }),
  );
  door.position.set(0, 0.19, 0.255);
  house.add(door);

  house.scale.setScalar(scale);
  return house;
}

/**
 * Builds a composite 3D tree (trunk + 2-tier canopy) pivoted at bottom-center.
 */
export function createDetailedTree(scale = 1): THREE.Group {
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.06, 0.28, 7),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.92 }),
  );
  trunk.position.y = 0.14;
  trunk.castShadow = true;
  tree.add(trunk);

  const foliage1 = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 0.38, 7),
    new THREE.MeshStandardMaterial({ color: 0x2f6f3e, roughness: 0.78 }),
  );
  foliage1.position.y = 0.38;
  foliage1.castShadow = true;
  tree.add(foliage1);

  const foliage2 = new THREE.Mesh(
    new THREE.ConeGeometry(0.16, 0.3, 7),
    new THREE.MeshStandardMaterial({ color: 0x3f8f4e, roughness: 0.75 }),
  );
  foliage2.position.y = 0.56;
  foliage2.castShadow = true;
  tree.add(foliage2);

  tree.scale.setScalar(scale);
  return tree;
}

/**
 * Builds a sleek 3D directional force arrow (shaft + conical head) pointing along +X.
 */
export function createForceArrow(color: number, length = 1.15): THREE.Group {
  const arrow = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.32,
    roughness: 0.32,
    metalness: 0.2,
  });
  const shaftLen = length * 0.68;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, shaftLen, 12), mat);
  shaft.rotation.z = -Math.PI / 2;
  shaft.position.x = shaftLen / 2;
  arrow.add(shaft);

  const head = new THREE.Mesh(new THREE.ConeGeometry(0.18, length * 0.38, 12), mat);
  head.rotation.z = -Math.PI / 2;
  head.position.x = shaftLen + (length * 0.38) / 2 - 0.02;
  arrow.add(head);

  return arrow;
}

/**
 * Disposes all geometries and non-shared materials recursively inside a Three.js Group.
 */
export function disposeGroupResources(group: THREE.Group, sharedTextures?: Set<THREE.Texture>): void {
  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        if (!m) return;
        const std = m as THREE.MeshStandardMaterial;
        if (std.map && (!sharedTextures || !sharedTextures.has(std.map))) {
          std.map.dispose();
        }
        m.dispose();
      });
    }
  });
}

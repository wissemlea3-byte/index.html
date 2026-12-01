import * as THREE from 'three';
import type { PhenomenonId } from '../data/bookContent';
import type { GeologicalTextures } from './proceduralTextures';
import type { PhenomenonSceneHandle } from './sceneHelpers';
import {
  buildEarthquakeWavesScene,
  buildFaultRuptureScene,
  buildRockFoldsScene,
  buildTsunamiEffectsScene,
} from './scenes/chapter1Earthquakes';
import {
  buildContinentalDriftScene,
  buildConvectionCurrentsScene,
  buildOceanRidgeScene,
  buildPlateTypesScene,
} from './scenes/chapter2Ridges';
import {
  buildAndesMountainsScene,
  buildHimalayasCollisionScene,
  buildSubductionZoneScene,
  buildVolcanoComparisonScene,
} from './scenes/chapter3Subduction';

/**
 * Enhances all PBR materials inside a built geological scene with procedural bump maps
 * so rock strata, alpine peaks, terrain, and ocean waves catch realistic 3D relief lighting.
 */
function applyRealisticBumpMaps(group: THREE.Group, textures: GeologicalTextures): void {
  group.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    const mesh = obj as THREE.Mesh;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    mats.forEach((mat) => {
      if (!(mat instanceof THREE.MeshStandardMaterial)) return;
      if (mat.map === textures.strata && !mat.bumpMap) {
        mat.bumpMap = textures.strataBump;
        mat.bumpScale = 0.085;
        mat.needsUpdate = true;
      } else if (mat.map === textures.ocean && !mat.bumpMap) {
        mat.bumpMap = textures.waterBump;
        mat.bumpScale = 0.05;
        mat.needsUpdate = true;
      } else if ((mat.map === textures.land || mat.map === textures.snowRock) && !mat.bumpMap) {
        mat.bumpMap = textures.rockBump;
        mat.bumpScale = 0.095;
        mat.needsUpdate = true;
      } else if (!mat.map && !mat.bumpMap && mat.roughness >= 0.7) {
        // Matte rock/volcano meshes also gain crisp micro-surface relief
        mat.bumpMap = textures.rockBump;
        mat.bumpScale = 0.045;
        mat.needsUpdate = true;
      }
    });
  });
}

export function buildPhenomenonScene(
  id: PhenomenonId,
  textures: GeologicalTextures,
): PhenomenonSceneHandle {
  const sharedTex = new Set<THREE.Texture>([
    textures.strata,
    textures.strataBump,
    textures.magma,
    textures.basaltAgeBands,
    textures.ocean,
    textures.waterBump,
    textures.land,
    textures.rockBump,
    textures.snowRock,
    textures.seismoPaper,
    textures.contactShadow,
  ]);

  let handle: PhenomenonSceneHandle;
  switch (id) {
    case 'earthquake-waves':
      handle = buildEarthquakeWavesScene(textures, sharedTex);
      break;
    case 'tsunami-effects':
      handle = buildTsunamiEffectsScene(textures, sharedTex);
      break;
    case 'fault-rupture':
      handle = buildFaultRuptureScene(textures, sharedTex);
      break;
    case 'rock-folds':
      handle = buildRockFoldsScene(textures, sharedTex);
      break;
    case 'continental-drift':
      handle = buildContinentalDriftScene(textures, sharedTex);
      break;
    case 'ocean-ridge':
      handle = buildOceanRidgeScene(textures, sharedTex);
      break;
    case 'convection-currents':
      handle = buildConvectionCurrentsScene(textures, sharedTex);
      break;
    case 'plate-types':
      handle = buildPlateTypesScene(textures, sharedTex);
      break;
    case 'subduction-zone':
      handle = buildSubductionZoneScene(textures, sharedTex);
      break;
    case 'volcano-comparison':
      handle = buildVolcanoComparisonScene(textures, sharedTex);
      break;
    case 'himalayas-collision':
      handle = buildHimalayasCollisionScene(textures, sharedTex);
      break;
    case 'andes-mountains':
      handle = buildAndesMountainsScene(textures, sharedTex);
      break;
  }

  applyRealisticBumpMaps(handle.group, textures);

  // Add subtle warm subsurface point light so molten magma and rock strata glow realistically
  const warmGlow = new THREE.PointLight(0xff7a29, 2.2, 10, 1.8);
  warmGlow.position.set(0, -0.6, 2.2);
  handle.group.add(warmGlow);

  return handle;
}

import { Vector3, Color3, MeshBuilder, PBRMaterial, PointLight } from '@babylonjs/core';
import { createSurfaceTexture } from './SurfaceTextures.js';

export function buildBranchMine(scene) {
  const rock = new PBRMaterial('branch mine dark basalt', scene);
  rock.albedoColor = new Color3(0.105, 0.12, 0.125); rock.roughness = 0.98;
  const damp = new PBRMaterial('branch mine damp basalt', scene);
  damp.albedoColor = new Color3(0.065, 0.078, 0.082); damp.roughness = 0.72;
  const floorMat = new PBRMaterial('branch mine compacted gravel', scene);
  floorMat.albedoColor = new Color3(0.17, 0.155, 0.135); floorMat.roughness = 1;
  const timber = new PBRMaterial('branch mine old timber', scene);
  timber.albedoColor = new Color3(0.19, 0.105, 0.055); timber.roughness = 0.95;
  const railMat = new PBRMaterial('mine rail iron', scene);
  railMat.albedoColor = new Color3(0.22, 0.24, 0.25); railMat.metallic = 0.72; railMat.roughness = 0.42;
  const rockMaps = createSurfaceTexture(scene, 'branch drift stone grain', 'rock');
  rock.albedoTexture = rockMaps.albedo; rock.bumpTexture = rockMaps.bump; rock.bumpTexture.level = 0.36;
  const dampMaps = createSurfaceTexture(scene, 'branch damp stone grain', 'rock');
  damp.albedoTexture = dampMaps.albedo; damp.bumpTexture = dampMaps.bump; damp.bumpTexture.level = 0.42;
  const floorMaps = createSurfaceTexture(scene, 'branch gravel texture', 'rock');
  floorMat.albedoTexture = floorMaps.albedo; floorMat.bumpTexture = floorMaps.bump; floorMat.bumpTexture.level = 0.20;
  const timberMaps = createSurfaceTexture(scene, 'branch timber grain', 'wood');
  timber.albedoTexture = timberMaps.albedo; timber.bumpTexture = timberMaps.bump; timber.bumpTexture.level = 0.18;
  const railMaps = createSurfaceTexture(scene, 'branch rail brushed metal', 'metal');
  railMat.albedoTexture = railMaps.albedo; railMat.bumpTexture = railMaps.bump; railMat.bumpTexture.level = 0.08;
  const box = (name, w, h, d, x, y, z, mat, collision = true) => {
    const mesh = MeshBuilder.CreateBox(name, { width: w, height: h, depth: d }, scene);
    mesh.position.set(x, y, z); mesh.material = mat; mesh.checkCollisions = collision; mesh.isPickable = false; return mesh;
  };
  box('discovery chamber floor', 16.2, 0.34, 13.2, 0, -0.24, 31.15, floorMat);
  box('discovery chamber ceiling', 16.2, 0.5, 13.2, 0, 4.35, 31.15, rock);
  box('discovery chamber rear wall', 16.2, 4.8, 0.55, 0, 2.0, 37.75, rock);
  for (const side of [-1, 1]) {
    const x = side * 8.05;
    box(`chamber side wall ${side} front`, 0.55, 4.6, 4.55, x, 2.0, 27.0, rock);
    box(`chamber side wall ${side} rear`, 0.55, 4.6, 4.15, x, 2.0, 35.0, rock);
  }
  for (const side of [-1, 1]) {
    const start = side * 8.0, end = side * 18.5;
    const centerX = (start + end) / 2, length = Math.abs(end - start) + 0.5;
    box(`prospecting drift ${side} floor`, length, 0.34, 3.8, centerX, -0.24, 31.15, floorMat);
    box(`prospecting drift ${side} roof`, length, 0.42, 3.8, centerX, 4.15, 31.15, rock);
    box(`prospecting drift ${side} near wall`, length, 4.3, 0.42, centerX, 1.9, 29.2, damp);
    box(`prospecting drift ${side} far wall`, length, 4.3, 0.42, centerX, 1.9, 33.1, damp);
    box(`prospecting drift ${side} end face`, 0.5, 4.3, 3.9, end, 1.9, 31.15, rock);
    for (let i = 0; i < 4; i++) {
      const x = start + side * (1.3 + i * 2.35);
      for (const z of [29.55, 32.75]) box(`drift ${side} timber post ${i} ${z}`, 0.16, 3.55, 0.16, x, 1.62, z, timber);
      box(`drift ${side} timber cap ${i}`, 0.18, 0.16, 3.35, x, 3.35, 31.15, timber);
    }
    for (let i = 0; i < 14; i++) {
      const x = start + side * (0.65 + i * 0.68);
      box(`drift ${side} rail sleeper ${i}`, 0.16, 0.08, 2.0, x, -0.015, 31.15, timber, false);
    }
    for (const z of [30.45, 31.85]) box(`drift ${side} iron rail ${z}`, length, 0.12, 0.11, centerX, 0.055, z, railMat, false);
    const host = MeshBuilder.CreatePolyhedron(`unexposed mineral host rock ${side}`, { type: 2, size: 1.15 }, scene);
    host.position.set(end - side * 1.15, 0.68, 31.15); host.scaling.set(1.35, 0.82, 1.0);
    host.material = damp; host.checkCollisions = true; host.isPickable = false;
  }
  const chamberLamp = new PointLight('distant chamber work light', new Vector3(0, 3.45, 34.8), scene);
  chamberLamp.diffuse = new Color3(0.42, 0.52, 0.62); chamberLamp.intensity = 0.42; chamberLamp.range = 12;
  const oldBoundary = scene.getMeshByName('deep boundary');
  if (oldBoundary) oldBoundary.dispose();
  return { chamberLamp };
}

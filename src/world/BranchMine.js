import { Vector3, Color3, MeshBuilder, PBRMaterial, PointLight } from '@babylonjs/core';
import { createSurfaceTexture } from './SurfaceTextures.js';

export function buildBranchMine(scene) {
  const rock = new PBRMaterial('branch mine dark basalt', scene);
  rock.albedoColor = new Color3(0.27, 0.29, 0.30); rock.roughness = 0.98;
  const damp = new PBRMaterial('branch mine damp basalt', scene);
  damp.albedoColor = new Color3(0.19, 0.21, 0.22); damp.roughness = 0.72;
  const floorMat = new PBRMaterial('branch mine compacted gravel', scene);
  floorMat.albedoColor = new Color3(0.29, 0.27, 0.24); floorMat.roughness = 1;
  const timber = new PBRMaterial('branch mine old timber', scene);
  timber.albedoColor = new Color3(0.19, 0.105, 0.055); timber.roughness = 0.95;
  const railMat = new PBRMaterial('mine rail iron', scene);
  railMat.albedoColor = new Color3(0.22, 0.24, 0.25); railMat.metallic = 0.72; railMat.roughness = 0.42;
  for (const material of [rock, damp, floorMat, timber, railMat]) material.maxSimultaneousLights = 4;
  const rockMaps = createSurfaceTexture(scene, 'branch drift stone grain', 'rock');
  rock.albedoTexture = rockMaps.albedo; rock.bumpTexture = rockMaps.bump; rock.bumpTexture.level = 0.10;
  const dampMaps = createSurfaceTexture(scene, 'branch damp stone grain', 'rock');
  damp.albedoTexture = dampMaps.albedo; damp.bumpTexture = dampMaps.bump; damp.bumpTexture.level = 0.12;
  const floorMaps = createSurfaceTexture(scene, 'branch gravel texture', 'rock');
  floorMat.albedoTexture = floorMaps.albedo; floorMat.bumpTexture = floorMaps.bump; floorMat.bumpTexture.level = 0.05;
  const timberMaps = createSurfaceTexture(scene, 'branch timber grain', 'wood');
  timber.albedoTexture = timberMaps.albedo; timber.bumpTexture = timberMaps.bump; timber.bumpTexture.level = 0.10;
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
  // Warm industrial lanterns continue into the side drifts so their ends never fall into black.
  const lanternMetal = new PBRMaterial('sooty lantern housing', scene);
  lanternMetal.albedoColor = new Color3(.075,.055,.035); lanternMetal.metallic=.48; lanternMetal.roughness=.62;
  const lanternGlass = new PBRMaterial('warm lantern glass', scene);
  lanternGlass.albedoColor = new Color3(1,.48,.12); lanternGlass.emissiveColor = new Color3(1,.28,.045);
  lanternGlass.disableLighting = true;
  for (const side of [-1,1]) {
    for (let i=0;i<4;i++) {
      const x=side*(9.2+i*2.65), z=31.15;
      const hook=box('drift lantern hook '+side+' '+i,.10,.10,.42,x,3.45,z,timber,false);
      const body=MeshBuilder.CreateCylinder('drift lantern metal cage '+side+' '+i,{height:.38,diameter:.22,tessellation:10},scene);
      body.position.set(x,3.12,z); body.material=lanternMetal; body.isPickable=false;
      const glow=MeshBuilder.CreateSphere('drift lantern glowing core '+side+' '+i,{diameter:.17,segments:10},scene);
      glow.position.set(x,3.12,z); glow.material=lanternGlass; glow.isPickable=false;
      if(i%2===0){
        const light=new PointLight('drift lantern light '+side+' '+i,new Vector3(x,3.10,z),scene);
        light.diffuse=new Color3(1,.48,.19); light.intensity=1.35; light.range=8;
      }
    }
  }
  const chamberLamp = new PointLight('distant chamber work light', new Vector3(0, 3.45, 34.8), scene);
  chamberLamp.diffuse = new Color3(0.42, 0.52, 0.62); chamberLamp.intensity = 0.42; chamberLamp.range = 12;
  const oldBoundary = scene.getMeshByName('deep boundary');
  if (oldBoundary) oldBoundary.dispose();
  return { chamberLamp };
}

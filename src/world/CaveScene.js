
import { createCrystalPrism } from '../minerals/CrystalGeometry.js';
import { createSurfaceTexture, createCrystalSurfaceTextures } from './SurfaceTextures.js';
import {
  Vector3, Color3, HemisphericLight, DirectionalLight, SpotLight, PointLight,
  MeshBuilder, PBRMaterial, Mesh, VertexData
} from '@babylonjs/core';

function hashNoise(a, b, c) {
  const n = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return (n - Math.floor(n)) * 2 - 1;
}

function makeCaveShell(scene, material) {
  // Upper half only: a continuous arched roof with open lower sides, not a closed tube.
  const longitudinal = 120, radial = 84, length = 34;
  const positions = [], indices = [], uvs = [], normals = [];
  for (let zi = 0; zi <= longitudinal; zi++) {
    const z = -9 + length * zi / longitudinal;
    for (let ai = 0; ai <= radial; ai++) {
      const t = Math.PI * ai / radial;
      const broad = Math.sin(z * .27 + Math.sin(t * 2.7) * 1.1) * .30
        + Math.sin(t * 4.3 + z * .13) * .20;
      const medium = Math.sin(z * .91 + t * 7.0) * .075
        + Math.cos(z * .54 - t * 11.0) * .055;
      const fine = hashNoise(zi * 1.7, ai * 1.4, 41) * .085
        + hashNoise(zi * 4.1, ai * 3.8, 17) * .032;
      const relief = broad + medium + fine;
      const radius = 4.45 + relief;
      const vertical = 3.12 + relief * .78 + Math.sin(z * .19) * .12;
      const x = Math.cos(t) * radius;
      const y = .12 + Math.sin(t) * vertical;
      positions.push(x, y, z);
      uvs.push(ai / radial * 3.5, zi / longitudinal * 6);
    }
  }
  for (let zi = 0; zi < longitudinal; zi++) {
    for (let ai = 0; ai < radial; ai++) {
      const p = zi * (radial + 1) + ai, q = p + radial + 1;
      indices.push(p, p + 1, q, p + 1, q + 1, q);
    }
  }
  VertexData.ComputeNormals(positions, indices, normals);
  const vd = new VertexData();
  vd.positions = positions; vd.indices = indices; vd.normals = normals; vd.uvs = uvs;
  const shell = new Mesh('continuous rugged arched cave roof', scene);
  vd.applyToMesh(shell);
  shell.material = material;
  shell.material.backFaceCulling = false;
  shell.material.twoSidedLighting = true;
  shell.checkCollisions = true;
  shell.isPickable = false;
  return shell;
}

function makeCrystalPocket(scene, material, center = new Vector3(0, 1.05, 18.2)) {
  const rows=28, cols=64, rx=1.95, ry=1.28, rz=1.05;
  const positions=[],indices=[],uvs=[],normals=[];
  const vertex=(r,col)=>{
    const phi=Math.PI*r/rows,theta=Math.PI*2*col/cols;
    const n=hashNoise(r,col,63);
    const x=Math.sin(phi)*Math.cos(theta)*rx*(1+n*.025);
    const y=Math.cos(phi)*ry*(1+n*.025);
    const z=Math.sin(phi)*Math.sin(theta)*rz*(1+n*.025);
    return new Vector3(x,y,z);
  };
  for(let r=0;r<=rows;r++)for(let col=0;col<=cols;col++){
    const v=vertex(r,col);
    positions.push(center.x+v.x,center.y+v.y,center.z+v.z);
    uvs.push(col/cols,r/rows);
  }
  const isPocketOpening=(a,b,c)=>{
    const p=a.add(b).add(c).scale(1/3).subtract(center);
    const ellipse=(p.x/1.20)**2+(p.y/.76)**2;
    return p.z<-.20 && ellipse<1.0;
  };
  for(let r=0;r<rows;r++)for(let col=0;col<cols;col++){
    const a=r*(cols+1)+col,b=a+cols+1;
    const p0=vertex(r,col),p1=vertex(r,col+1),p2=vertex(r+1,col),p3=vertex(r+1,col+1);
    if(!isPocketOpening(p0,p2,p1))indices.push(a,a+1,b);
    if(!isPocketOpening(p1,p2,p3))indices.push(a+1,b+1,b);
  }
  VertexData.ComputeNormals(positions,indices,normals);
  const vd=new VertexData();vd.positions=positions;vd.indices=indices;vd.normals=normals;vd.uvs=uvs;
  const shell=new Mesh('rough host rock around open crystal pocket',scene);
  vd.applyToMesh(shell);shell.material=material;shell.checkCollisions=true;shell.isPickable=false;
  return shell;
}
function makeUnevenFloor(scene, material) {
  const nX = 64;
  const nZ = 180;
  const w = 9.1;
  const l = 34;

  const positions = [];
  const indices = [];
  const uvs = [];
  const normals = [];

  for (let z = 0; z <= nZ; z++) {
    for (let x = 0; x <= nX; x++) {
      const px = -w / 2 + w * x / nX;
      const pz = -9 + l * z / nZ;

      const height =
        -0.08 +
        0.045 * Math.sin(pz * 0.8 + px * 0.7) +
        0.025 * Math.cos(px * 2.3 + pz * 0.45) +
        hashNoise(x, z, 8) * 0.045 + hashNoise(x*2.7,z*2.5,19)*.018;

      positions.push(px, height, pz);
      uvs.push(x / nX * 4, z / nZ * 12);
    }
  }

  for (let z = 0; z < nZ; z++) {
    for (let x = 0; x < nX; x++) {
      const a = z * (nX + 1) + x;
      const b = a + nX + 1;
      indices.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }

  VertexData.ComputeNormals(positions, indices, normals);

  const vd = new VertexData();
  vd.positions = positions;
  vd.indices = indices;
  vd.normals = normals;
  vd.uvs = uvs;

  const floor = new Mesh('uneven walkable cave floor', scene);
  vd.applyToMesh(floor);
  floor.material = material;
  floor.checkCollisions = true;

  return floor;
}

export class CaveScene {
  constructor(game, mineId = 'amethyst') {
    this.game = game;
    this.mineId = mineId;
    this.mineConfig = {
      amethyst: { name: '紫水晶', objective: '尋找紫晶礦脈', color: new Color3(0.36,0.18,0.62), light: new Color3(0.12,0.045,0.22), pale: new Color3(0.52,0.34,0.72), deep: new Color3(0.22,0.085,0.42) },
      quartz: { name: '白水晶', objective: '尋找石英晶簇', color: new Color3(0.70,0.74,0.78), light: new Color3(0.16,0.18,0.20), pale: new Color3(0.88,0.90,0.92), deep: new Color3(0.42,0.48,0.54) },
      citrine: { name: '黃水晶', objective: '尋找金黃色晶簇', color: new Color3(0.78,0.48,0.16), light: new Color3(0.20,0.09,0.025), pale: new Color3(0.96,0.72,0.32), deep: new Color3(0.48,0.25,0.07) }
    }[mineId] || null;
    if (!this.mineConfig) throw new Error('Unknown expedition profile: ' + mineId);
    this.scene = game.scene;
    this.camera = null;
    this.headlamp = null;
  }

  async build() {
    const s = this.scene;

    s.clearColor = new Color3(0.36, 0.49, 0.58);
    s.gravity = new Vector3(0, -0.24, 0);
    s.collisionsEnabled = true;

    s.fogMode = 3;
    s.fogColor = new Color3(0.075, 0.085, 0.082);
    s.fogDensity = 0.0038;
    s.imageProcessingConfiguration.toneMappingEnabled = true;
    s.imageProcessingConfiguration.exposure = 1.05;
    s.imageProcessingConfiguration.contrast = 1.32;

    // 洞穴環境光
    const hemi = new HemisphericLight(
      'low cave ambient bounce',
      new Vector3(0, 1, 0),
      s
    );

    hemi.intensity = 0.62;
    hemi.diffuse = new Color3(0.48, 0.43, 0.36);
    hemi.groundColor = new Color3(0.075, 0.055, 0.038);

    // 洞口微弱自然光
    const entrance = new DirectionalLight(
      'faint entrance spill',
      new Vector3(-0.3, -0.65, 0.8),
      s
    );

    entrance.position = new Vector3(0, 5, -10);
    entrance.intensity = 1.35;
    entrance.diffuse = new Color3(0.88, 0.72, 0.52);

    // 岩石材質
    const basalt = new PBRMaterial('basalt | matte mineral surface', s);
    basalt.albedoColor = new Color3(0.24, 0.205, 0.16);
    basalt.roughness = 0.96;
    basalt.metallic = 0.015;

    const wetBasalt = new PBRMaterial('basalt | damp dark surface', s);
    wetBasalt.albedoColor = new Color3(0.105, 0.105, 0.095);
    wetBasalt.roughness = 0.68;
    wetBasalt.metallic = 0.07;

    const floorMat = new PBRMaterial('fine gravel and dust', s);
    floorMat.albedoColor = new Color3(0.30, 0.235, 0.16);
    floorMat.roughness = 1;

    const wood = new PBRMaterial('weathered mine timber', s);
    wood.albedoColor = new Color3(0.27, 0.15, 0.075);
    wood.roughness = 0.92;
    
    // Outdoor mine yard: the cabin sits in daylight, clearly outside the cave.
    const sky = MeshBuilder.CreateSphere('open mountain sky dome', { diameter: 220, segments: 16 }, s);
    sky.position.set(0, 12, -28); sky.isPickable = false; sky.infiniteDistance = true;
    const skyMat = new PBRMaterial('soft blue daylight sky', s);
    skyMat.albedoColor = new Color3(0.34, 0.55, 0.68); skyMat.emissiveColor = new Color3(0.22, 0.38, 0.50);
    skyMat.disableLighting = true; skyMat.backFaceCulling = false; sky.material = skyMat;
    const sun = new DirectionalLight('warm mountain morning sun', new Vector3(-0.38, -0.82, 0.34), s);
    sun.position = new Vector3(-18, 28, -24); sun.intensity = 1.65;
    sun.diffuse = new Color3(1.0, 0.83, 0.62);
    const yardMat = new PBRMaterial('sunlit earth and gravel yard', s);
    yardMat.albedoColor = new Color3(0.38, 0.29, 0.18); yardMat.roughness = 1;
    const yard = MeshBuilder.CreateGround('sunlit rocky clearing outside mine', { width: 58, height: 70, subdivisions: 32 }, s);
    yard.position.set(0, -0.14, -35); yard.material = yardMat; yard.isPickable = false;
    const trailMat = new PBRMaterial('worn pale gravel footpath', s);
    trailMat.albedoColor = new Color3(0.48, 0.39, 0.27); trailMat.roughness = 1;
    const trail = MeshBuilder.CreateGround('winding gravel path to cave entrance', { width: 3.6, height: 23, subdivisions: 18 }, s);
    trail.position.set(0, -0.045, -20.0); trail.material = trailMat; trail.isPickable = false;
    // Large broken rocks and scree frame the yard, leaving a clear route to the entrance.
    const boulderMat = new PBRMaterial('sun-weathered granite boulders', s);
    boulderMat.albedoColor = new Color3(0.30, 0.27, 0.22); boulderMat.roughness = 0.98;
    for (let i = 0; i < 15; i++) {
      const side = i % 2 ? 1 : -1;
      const rock = MeshBuilder.CreatePolyhedron('large weathered granite boulder ' + i, { type: 1, size: 1.0 + (i % 4) * .55 }, s);
      rock.position.set(side * (7.2 + (i % 4) * 1.9), -0.05 + (i % 3) * .12, -34 + (i * 2.17) % 22);
      rock.scaling.set(1.1 + (i % 3) * .28, .72 + (i % 4) * .18, .95 + (i % 2) * .35);
      rock.rotation.set(i * .13, i * .71, i * .19); rock.material = boulderMat; rock.isPickable = false;
    }
    // A broken scree bank behind the cabin, like the foot of a rocky hillside.
    for (let i = 0; i < 34; i++) {
      const side = i % 2 ? 1 : -1;
      const rubble = MeshBuilder.CreatePolyhedron('yard loose scree ' + i, { type: 1, size: .16 + (i % 5) * .10 }, s);
      rubble.position.set(side * (5.2 + (i % 6) * .72), -.03, -28 - (i * .53) % 12);
      rubble.scaling.set(1.5, .65, 1.0); rubble.material = boulderMat; rubble.isPickable = false;
    }

    // Tileable procedural detail maps: mineral grain, damp rock pores and timber fibres.
    const basaltMaps = createSurfaceTexture(s, 'basalt strata', 'rock');
    basalt.albedoTexture = basaltMaps.albedo; basalt.bumpTexture = basaltMaps.bump; basalt.bumpTexture.level = 0.72;
    const wetMaps = createSurfaceTexture(s, 'wet basalt grain', 'rock');
    wetBasalt.albedoTexture = wetMaps.albedo; wetBasalt.bumpTexture = wetMaps.bump; wetBasalt.bumpTexture.level = 0.78;
    const floorMaps = createSurfaceTexture(s, 'gravel fine grain', 'rock');
    floorMat.albedoTexture = floorMaps.albedo; floorMat.bumpTexture = floorMaps.bump; floorMat.bumpTexture.level = 0.28;
    const woodMaps = createSurfaceTexture(s, 'aged timber fibre', 'wood');
    wood.albedoTexture = woodMaps.albedo; wood.bumpTexture = woodMaps.bump; wood.bumpTexture.level = 0.12;

    // 紫水晶材質
    const amethyst = new PBRMaterial(
      'amethyst quartz | preview specimen', s
    );
    amethyst.albedoColor = this.mineConfig.color;
    amethyst.roughness = 0.24;
    amethyst.metallic = 0.0;
    amethyst.emissiveColor = this.mineConfig.light.scale(0.12);
    amethyst.useVertexColors = true;
    amethyst.clearCoat.isEnabled = true;
    amethyst.clearCoat.intensity = 0.52;
    amethyst.clearCoat.roughness = 0.12;

    const amethystLight = new PBRMaterial(
      'pale amethyst crystal facets', s
    );
    amethystLight.albedoColor = this.mineConfig.pale;
    amethystLight.roughness = 0.20;
    amethystLight.metallic = 0.0;
    amethystLight.emissiveColor = new Color3(0.012, 0.006, 0.022);
    amethystLight.useVertexColors = true;
    amethystLight.clearCoat.isEnabled = true;
    amethystLight.clearCoat.intensity = 0.62;
    amethystLight.clearCoat.roughness = 0.10;

    const amethystDeep = new PBRMaterial(
      'deep violet amethyst facets', s
    );
    amethystDeep.albedoColor = this.mineConfig.deep;
    amethystDeep.roughness = 0.28;
    amethystDeep.metallic = 0.0;
    amethystDeep.emissiveColor = new Color3(0.01, 0.002, 0.018);
    amethystDeep.useVertexColors = true;
    amethystDeep.clearCoat.isEnabled = true;
    amethystDeep.clearCoat.intensity = 0.42;
    amethystDeep.clearCoat.roughness = 0.16;

    const quartz = new PBRMaterial(
      'milky quartz crystal facets', s
    );
    quartz.albedoColor = new Color3(0.68, 0.70, 0.72);
    quartz.roughness = 0.30;
    quartz.metallic = 0.0;
    quartz.useVertexColors = true;
    quartz.clearCoat.isEnabled = true;
    quartz.clearCoat.intensity = 0.42;
    quartz.clearCoat.roughness = 0.18;

    const crystalMaps=createCrystalSurfaceTextures(s,'dusty translucent crystal surface');
    for(const crystalMat of [amethyst,amethystLight,amethystDeep,quartz]){
      crystalMat.albedoTexture=crystalMaps.albedo;
      crystalMat.roughnessTexture=crystalMaps.roughness;
      crystalMat.bumpTexture=crystalMaps.bump;
      crystalMat.bumpTexture.level=.035;
      crystalMat.subSurface.isTranslucencyEnabled=true;
      crystalMat.subSurface.translucencyIntensity=.22;
      crystalMat.subSurface.useAlbedoToTintTranslucency=true;
    }

    // 建立洞穴
    makeCaveShell(s, wetBasalt);
    makeUnevenFloor(s, floorMat);
    // Invisible side collision walls stop the explorer leaving the tunnel through gaps
    // between the open arch mesh and the decorative rock plates.
    for (const x of [-4.32, 4.32]) {
      const wall = MeshBuilder.CreateBox('invisible cave side collision boundary', { width: .24, height: 5.4, depth: 34 }, s);
      wall.position.set(x, 2.45, 8);
      wall.isVisible = false;
      wall.isPickable = false;
      wall.checkCollisions = true;
    }

    // 岩壁突出結構
    for (let i = 0; i < 14; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const z = -7 + (i * 1.37) % 30;

      const b = MeshBuilder.CreatePolyhedron(
        'basalt wall outcrop ' + i,
        { type: 1, size: 0.34 + (i % 5) * 0.09 },
        s
      );

      b.position = new Vector3(
        side * (3.92 + (i % 3) * 0.10),
        0.20 + (i % 6) * 0.52,
        z
      );

      b.scaling = new Vector3(
        0.95 + (i % 3) * 0.18,
        0.90 + (i % 4) * 0.20,
        0.95 + (i % 2) * 0.16
      );

      b.rotation = new Vector3(i * 0.23, i * 0.67, i * 0.17);
      b.material = i % 4 === 0 ? basalt : wetBasalt;
      b.checkCollisions = true;
    }

    // Larger fractured rock plates embedded into the roof and shoulders.
    // They break the smooth tube silhouette and create real overlapping cave relief.
    for(let i=0;i<78;i++){
      const z=-8.2+(i*7.31)%31.0;
      const band=i%3;
      let x,y;
      if(band===0){
        const side=i%2===0?-1:1;
        x=side*(3.68+((i*5)%7)*.075);
        y=.45+((i*11)%19)*.16;
      }else{
        const angle=.34+((i*17)%24)/24*2.46;
        x=Math.cos(angle)*3.95;
        y=.16+Math.sin(angle)*2.83;
      }
      const size=.28+((i*13)%9)*.085;
      const slab=MeshBuilder.CreatePolyhedron('fractured cave wall plate '+i,{type:(i%4)+1,size},s);
      slab.position.set(x,y,z);
      slab.scaling.set(.72+((i*3)%5)*.24,.62+((i*7)%6)*.22,.48+((i*11)%5)*.20);
      slab.rotation.set(i*.31,i*.73,i*.19);
      slab.material=i%5===0?basalt:wetBasalt;
      slab.isPickable=false;
    }
    // A broken scree apron at the base of the walls; keep the centre track open.
    for(let i=0;i<110;i++){
      const side=i%2===0?-1:1;
      const size=.09+((i*7)%8)*.055;
      const stone=MeshBuilder.CreatePolyhedron('angular cave floor scree '+i,{type:(i%3)+1,size},s);
      stone.position.set(side*(2.75+((i*13)%10)*.14),-.02+size*.10,-7.5+((i*19)%300)*.095);
      stone.scaling.set(1.15+((i*3)%4)*.25,.38+((i*5)%4)*.20,.82+((i*7)%4)*.22);
      stone.rotation.set(i*.17,i*.61,i*.23);
      stone.material=i%4===0?basalt:wetBasalt;
      stone.isPickable=false;
    }

    // Wall-mounted oil torches: repeat the lighting rhythm all the way to the deep seam.
    const torchWood = new PBRMaterial('soot-dark torch wood', s);
    torchWood.albedoColor = new Color3(.105,.062,.032); torchWood.roughness = .96;
    const flameOuter = new PBRMaterial('amber torch flame', s);
    flameOuter.albedoColor = new Color3(1,.25,.035);
    flameOuter.emissiveColor = new Color3(1,.19,.018);
    flameOuter.disableLighting = true;
    const flameCore = new PBRMaterial('golden torch flame core', s);
    flameCore.albedoColor = new Color3(1,.72,.20);
    flameCore.emissiveColor = new Color3(1,.48,.07);
    flameCore.disableLighting = true;
    const torchLights = [];
    // Ten staggered lanterns cover the full main tunnel; overlapping pools prevent black gaps.
    for (let i = 0; i < 10; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const z = -7.2 + i * 3.25;
      const x = side * 3.58;
      const bracket = MeshBuilder.CreateBox('rough timber torch wall bracket '+i,{width:.16,height:.13,depth:.48},s);
      bracket.position.set(side*3.90,2.12,z); bracket.rotation.y=side*.18; bracket.material=torchWood;
      const shaft = MeshBuilder.CreateCylinder('hand-cut torch shaft '+i,{height:.68,diameterTop:.085,diameterBottom:.12,tessellation:8},s);
      shaft.position.set(x,2.42,z); shaft.rotation.z=side*.18; shaft.material=torchWood;
      const flame = MeshBuilder.CreateSphere('living amber torch flame '+i,{diameter:.30,segments:10},s);
      flame.position.set(x,2.88,z); flame.scaling.set(.72,1.55,.72); flame.material=flameOuter;
      const core = MeshBuilder.CreateSphere('golden torch flame core '+i,{diameter:.13,segments:8},s);
      core.position.set(x,2.86,z-.025); core.scaling.y=1.45; core.material=flameCore;
      const light = new PointLight('warm torch pool '+i,new Vector3(x,2.92,z),s);
      light.diffuse=new Color3(1,.52,.25); light.intensity=1.85; light.range=13;
      torchLights.push({light,flame,core,phase:i*1.7});
    }
    s.onBeforeRenderObservable.add(()=>{
      const t=performance.now()*.006;
      torchLights.forEach(o=>{
        const flicker=.90+Math.sin(t+o.phase)*.065+Math.sin(t*2.3+o.phase)*.035;
        o.light.intensity=1.85*flicker;
        o.flame.scaling.y=1.45+Math.sin(t*1.7+o.phase)*.13;
        o.core.scaling.y=1.35+Math.sin(t*2.1+o.phase)*.12;
      });
    });

    // The continuous shell provides the ceiling; no detached ceiling spike meshes.
    for (let i = 0; i < 0; i++) {
      const x = -3.8 + ((i * 13) % 77) / 10;
      const z = -7 + (i * 1.17) % 29;

      const tooth = MeshBuilder.CreateCylinder(
        'ceiling basalt tooth ' + i,
        {
          height: 0.32 + (i % 5) * 0.13,
          diameterTop: 0.018,
          diameterBottom: 0.20 + (i % 3) * 0.045,
          tessellation: 7
        },
        s
      );

      tooth.position = new Vector3(x, 4.62 - (i % 3) * 0.12, z);
      tooth.rotation.z = ((i % 5) - 2) * 0.08;
      tooth.material = wetBasalt;
    }

    // 礦坑入口木支架
    for (const z of [-7.5, -3.6, 1.5, 6.6, 11.7, 16.8]) {
      for (const x of [-3.35, 3.35]) {
        const post = MeshBuilder.CreateBox(
          'aged timber post',
          { width: 0.2, height: 3.05, depth: 0.22 },
          s
        );

        post.position = new Vector3(x, 1.46, z);
        post.rotation.z = x < 0 ? -0.025 : 0.025;
        post.material = wood;
        post.checkCollisions = true;
        const brace = MeshBuilder.CreateBox('heavy diagonal mine timber brace', { width: .16, height: 1.85, depth: .18 }, s);
        brace.position.set(x < 0 ? x + .56 : x - .56, 2.18, z + (x < 0 ? .16 : -.16));
        brace.rotation.z = x < 0 ? -.48 : .48;
        brace.rotation.x = x < 0 ? .10 : -.10;
        brace.material = wood;
        brace.checkCollisions = true;
      }

      const beam = MeshBuilder.CreateBox(
        'aged timber crossbeam',
        { width: 6.75, height: 0.22, depth: 0.24 },
        s
      );

      beam.position = new Vector3(0, 2.92, z);
      beam.rotation.z = 0.012;
      beam.material = wood;
      beam.checkCollisions = true;
      const cap = MeshBuilder.CreateBox('mine support upper cap timber', { width: 6.95, height: .12, depth: .34 }, s);
      cap.position.set(0, 3.04, z);
      cap.material = wood;
      cap.checkCollisions = true;
    }

    // Heavy irregular rubble banks along both sides, leaving a walkable central track.
    for (let i = 0; i < 150; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const size = .12 + ((i * 7) % 9) * .055;
      const rock = MeshBuilder.CreatePolyhedron('angular mine scree fragment ' + i, { type: (i % 3) + 1, size }, s);
      rock.position.set(side * (2.75 + ((i * 13) % 11) * .13), -.12 + size * .18, -8 + ((i * 17) % 250) * .10);
      rock.scaling.set(.8 + (i % 4) * .22, .42 + (i % 3) * .20, .9 + (i % 5) * .15);
      rock.rotation.set(i * .17, i * .71, i * .23);
      rock.material = i % 4 === 0 ? basalt : wetBasalt;
      rock.isPickable = false;
    }

    // 地面碎石
    for (let i = 0; i < 95; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const z = -8 + (i * 0.37) % 30;

      const pebble = MeshBuilder.CreatePolyhedron(
        'loose basalt rubble ' + i,
        { type: 1, size: 0.07 + (i % 4) * 0.035 },
        s
      );

      pebble.position = new Vector3(
        side * (3.15 + (i % 7) * 0.13),
        -0.005,
        z
      );

      pebble.scaling = new Vector3(1.3, 0.45, 0.85);
      pebble.material = i % 3 === 0 ? basalt : wetBasalt;
    }

    // 紫晶礦脈母岩
    // A rough natural host-rock shell with a real opening; crystals sit inside the pocket.
    makeCrystalPocket(s, basalt, new Vector3(0, 1.05, 18.2));

    this.mineralClusters = [];

    const clusterLayout = [
      { x: -1.05, y: 1.00, z: 17.45, scale: 1.0 },
      { x: 0.10, y: 1.18, z: 17.25, scale: 0.82 },
      { x: 1.02, y: 0.96, z: 17.55, scale: 0.94 },
      { x: -0.48, y: 0.82, z: 17.92, scale: 0.66 },
      { x: 0.65, y: 0.84, z: 17.98, scale: 0.70 }
    ];

    clusterLayout.forEach((layout, cluster) => {
      const members = [];
      const count = cluster === 0 ? 9 : 7;

      for (let j = 0; j < count; j++) {
        const h = (0.62 + (j % 5) * 0.21 + hashNoise(cluster, j, 21) * 0.085) * layout.scale;
        const r = (0.105 + (j % 4) * 0.023) * layout.scale;

        const material =
          j % 4 === 0 ? amethystLight :
          j % 3 === 0 ? amethystDeep :
          amethyst;

        const crystal = createCrystalPrism(
          s,
          `amethyst crystal ${cluster}-${j}`,
          {
            height: h,
            radius: r,
            rotation: cluster * 1.7 + j * 0.61 + hashNoise(j, cluster, 8) * .22,
            seed: cluster * 19 + j * 7 + 1,
            tint: j % 4 === 0 ? [0.88,0.86,0.93] : j % 3 === 0 ? [0.62,0.57,0.76] : [0.78,0.74,0.88],
            material,
            isPickable: true
          }
        );

        crystal.position = new Vector3(
          layout.x + (j % 3 - 0.9) * 0.24 * layout.scale + hashNoise(j, cluster, 3) * .05,
          layout.y + (j % 2) * 0.12 + hashNoise(j, cluster, 4) * .045,
          layout.z + (Math.floor(j / 3) - 0.8) * 0.20 + hashNoise(j, cluster, 5) * .05
        );

        crystal.rotation.x = (j % 3 - 1) * 0.12 + hashNoise(j, cluster, 14) * .07;
        crystal.rotation.z = (j % 4 - 1.5) * 0.09 + hashNoise(j, cluster, 15) * .06;

        members.push(crystal);
      }

      const clusterData = {
        id: cluster,
        hits: 0,
        maxHits: 3,
        members,
        active: true
      };

      members.forEach(m => {
        m.metadata = {
          kind: 'mineral',
          cluster: clusterData
        };
      });

      this.mineralClusters.push(clusterData);
    });

    // 乳白石英晶體
    for (let i = 0; i < 3; i++) {
      const point = createCrystalPrism(
        s,
        `milky quartz point ${i}`,
        {
          height: 0.34 + i * 0.09,
          radius: 0.065,
          rotation: i * 0.7,
          material: quartz,
          isPickable: false
        }
      );

      point.position = new Vector3(
        -1.35 + i * 0.22,
        0.72,
        18.16 + i * 0.035
      );

      point.rotation.z = -0.18 + i * 0.13;
    }

    // 紫晶周圍的柔和紫色反光
    const crystalGlow = new SpotLight(
      'subtle amethyst bounce',
      new Vector3(0, 1.65, 16.5),
      new Vector3(0, -0.12, 1),
      Math.PI * 0.62,
      2,
      s
    );

    crystalGlow.diffuse = new Color3(0.42, 0.20, 0.72);
    crystalGlow.intensity = 0.18;
    crystalGlow.range = 8;

    // 玩家頭燈
    this.headlamp = new SpotLight(
      'player headlamp',
      new Vector3(0, 1.7, -5),
      new Vector3(0, 0, 1),
      Math.PI / 3.15,
      2.0,
      s
    );

    this.headlamp.diffuse = new Color3(1, 0.88, 0.70);
    this.headlamp.intensity = 10.5;
    this.headlamp.range = 38;

    // 礦區旁的常駐小屋：玩家從有生活家具的安全屋出發，再走向礦道。
    const cabinFloor = new PBRMaterial('cabin worn timber floor', s);
    cabinFloor.albedoColor = new Color3(0.25, 0.18, 0.12); cabinFloor.roughness = 0.88;
    const cabinWall = new PBRMaterial('cabin aged pine wall', s);
    cabinWall.albedoColor = new Color3(0.34, 0.27, 0.19); cabinWall.roughness = 0.94;
    // Apply the shared pine grain only after both cabin materials exist.
    const cabinWoodMaps = createSurfaceTexture(s, 'sunlit cabin pine boards', 'wood');
    cabinWall.albedoTexture = cabinWoodMaps.albedo;
    cabinWall.bumpTexture = cabinWoodMaps.bump;
    cabinWall.bumpTexture.level = 0.22;
    cabinFloor.albedoTexture = cabinWoodMaps.albedo;
    cabinFloor.bumpTexture = cabinWoodMaps.bump;
    cabinFloor.bumpTexture.level = 0.18;
    wood.albedoTexture = cabinWoodMaps.albedo;
    wood.bumpTexture = cabinWoodMaps.bump;
    wood.bumpTexture.level = 0.24;
    const fabric = new PBRMaterial('cabin canvas upholstery', s);
    fabric.albedoColor = new Color3(0.28, 0.31, 0.27); fabric.roughness = 1;
    const leather = new PBRMaterial('cabin worn leather', s);
    leather.albedoColor = new Color3(0.20, 0.12, 0.07); leather.roughness = .9;
    const metal = new PBRMaterial('cabin aged iron', s);
    metal.albedoColor = new Color3(.19,.21,.20); metal.metallic=.65; metal.roughness=.48;
    const cabinOffsetZ=-20;
    const cabinBox=(name,w,h,d,x,y,z,mat)=>{
      const m=MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},s);
      m.position.set(x,y,z+cabinOffsetZ);m.material=mat;m.isPickable=false;return m;
    };
    cabinBox('field cabin floor',8.4,.22,10.2,0,-.20,-15.0,cabinFloor);
    cabinBox('field cabin ceiling',8.5,.22,10.2,0,3.45,-15.0,cabinWall);
    const roofLeft=cabinBox('cabin pitched roof left',4.55,.22,10.8,-2.12,3.72,-15.0,wood); roofLeft.rotation.z=-.48;
    const roofRight=cabinBox('cabin pitched roof right',4.55,.22,10.8,2.12,3.72,-15.0,wood); roofRight.rotation.z=.48;
    // Visible narrow roof-board battens break up the large flat roof surfaces.
    for(let i=0;i<18;i++){
      const z=-20.1+i*.60;
      for(const side of [-1,1]){
        const rib=cabinBox('cabin roof plank batten '+i+' '+side,.055,.10, .48,side*2.12,3.77,z,leather);
        rib.rotation.z=side<0?-.48:.48;
      }
    }
    cabinBox('cabin front porch deck',4.4,.16,1.8,0,-.06,-9.0,cabinFloor);
    for(const x of [-1.85,1.85]) cabinBox('cabin porch timber post',.13,2.5,.13,x,1.18,-8.35,wood);
    cabinBox('field cabin rear wall',8.4,3.5,.22,0,1.55,-20.05,cabinWall);
    // Side walls have broad windows so daylight reaches the bed and workbench.
    for (const x of [-4.1, 4.1]) {
      for (const z of [-18.55, -11.45]) cabinBox('cabin side wall solid section',.22,3.5,3.0,x,1.55,z,cabinWall);
      cabinBox('cabin window lower wall',.22,.85,2.55,x,.425,-15.0,cabinWall);
      cabinBox('cabin window upper wall',.22,.95,2.55,x,3.025,-15.0,cabinWall);
      cabinBox('cabin window front jamb',.22,1.7,.12,x,1.72,-16.32,cabinWall);
      cabinBox('cabin window rear jamb',.22,1.7,.12,x,1.72,-13.68,cabinWall);
      cabinBox('cabin window sill',.34,.12,2.72,x,1.02,-15.0,cabinFloor);
      cabinBox('cabin window lintel',.28,.12,2.72,x,2.52,-15.0,cabinFloor);
      const paneMat = new PBRMaterial('cabin window daylight glass '+x,s);
      paneMat.albedoColor = new Color3(.58,.75,.82); paneMat.alpha = .20;
      paneMat.metallic = 0; paneMat.roughness = .18; paneMat.backFaceCulling = false;
      const pane = MeshBuilder.CreatePlane('cabin window glass '+x,{width:2.5,height:1.38},s);
      pane.position.set(x < 0 ? -3.975 : 3.975,1.77,-15.0+cabinOffsetZ); pane.rotation.y = Math.PI/2;
      pane.material = paneMat; pane.isPickable = false;
    }
    // Front wall is split around a wide open doorway leading directly to the mine tunnel.
    cabinBox('cabin front wall left',2.65,3.5,.22,-2.85,1.55,-9.95,cabinWall);
    cabinBox('cabin front wall right',2.65,3.5,.22,2.85,1.55,-9.95,cabinWall);
    cabinBox('cabin doorway lintel',3.1,.55,.24,0,3.02,-9.95,cabinWall);
    // Visible timber plank rhythm gives the cabin a hand-built log-cabin character.
    for (let i=0;i<9;i++) {
      const z=-19.35+i*.55;
      cabinBox('cabin rear wall vertical timber seam '+i,.025,3.15,.035,-3.965,1.55,z,leather);
    }
    // Bed, mattress, folded blanket and bedside crate.
    cabinBox('cabin bed frame',2.15,.32,1.15,-2.65,.05,-17.7,leather);
    cabinBox('cabin mattress',2.05,.20,1.05,-2.65,.30,-17.7,fabric);
    cabinBox('folded field blanket',1.35,.08,.78,-2.65,.43,-17.78,leather);
    cabinBox('bedside storage crate',.62,.55,.62,-1.18,.08,-18.15,cabinWall);
    // Work table, stool and mineral shelves.
    cabinBox('cabin work table top',1.8,.12,.9,1.85,.92,-16.6,cabinWall);
    for(const x of [1.12,2.58])for(const z of [-16.92,-16.28])cabinBox('work table leg',.10,.9,.10,x,.43,z,metal);
    cabinBox('cabin stool seat',.62,.14,.62,1.65,.47,-15.25,leather);
    for(const x of [1.4,1.9])cabinBox('stool leg',.07,.46,.07,x,.22,-15.25,metal);
    cabinBox('mineral specimen shelf',.22,2.35,2.0,3.72,1.55,-18.55,cabinWall);
    for(const y of [.72,1.42,2.12])cabinBox('specimen shelf board',.52,.08,1.85,3.48,y,-18.55,cabinFloor);
    // Warm practical ceiling lamp and a small wall lantern.
    const cabinLight=new PointLight('warm cabin ceiling lamp',new Vector3(0,2.95,-15.0+cabinOffsetZ),s);
    cabinLight.diffuse=new Color3(1,.69,.38);cabinLight.intensity=.9;cabinLight.range=11;
    const lantern=new PointLight('cabin wall lantern',new Vector3(3.45,2.15,-12.0+cabinOffsetZ),s);
    lantern.diffuse=new Color3(1,.58,.28);lantern.intensity=.35;lantern.range=5;

    // 礦道深處逐漸出現不同地質帶；不是開局選礦，而是沿路探索。
    const quartzMat=new PBRMaterial('milky quartz in shallow seam',s);
    quartzMat.albedoColor=new Color3(.72,.75,.77);quartzMat.roughness=.28;
    quartzMat.clearCoat.isEnabled=true;quartzMat.clearCoat.intensity=.48;
    quartzMat.useVertexColors=true;
    const citrineMat=new PBRMaterial('honey citrine in deep seam',s);
    citrineMat.albedoColor=new Color3(.78,.47,.16);citrineMat.roughness=.23;
    citrineMat.clearCoat.isEnabled=true;citrineMat.clearCoat.intensity=.58;
    citrineMat.useVertexColors=true;
    const createSeam=(label,center,count,material,tint)=>{
      const members=[];
      for(let i=0;i<count;i++){
        const crystal=createCrystalPrism(s,label+' crystal '+i,{
          height:.38+(i%4)*.17,radius:.075+(i%3)*.018,
          rotation:i*.77,seed:400+i*13,tint,material,isPickable:true
        });
        crystal.position.set(center.x+(i%3-1)*.22,center.y+(i%2)*.16,center.z+Math.floor(i/3)*.16);
        members.push(crystal);
      }
      const data={id:label,hits:0,maxHits:3,members,active:true,mineralName:label};
      members.forEach(m=>m.metadata={kind:'mineral',cluster:data});
      this.mineralClusters.push(data);
    };
    createSeam('乳白石英',new Vector3(-2.9,.45,2.5),6,quartzMat,[.9,.92,.94]);
    createSeam('蜂蜜黃水晶',new Vector3(2.9,.48,22.0),6,citrineMat,[.96,.72,.38]);

    // 洞穴邊界
    const back = MeshBuilder.CreateBox(
      'entry boundary',
      { width: 10, height: 6, depth: 0.5 },
      s
    );

    back.position = new Vector3(0, 2.5, -20.55);
    back.isVisible = false;
    back.checkCollisions = true;

    const end = MeshBuilder.CreateBox(
      'deep boundary',
      { width: 10, height: 6, depth: 0.5 },
      s
    );

    end.position = new Vector3(0, 2.5, 24.7);
    end.isVisible = false;
    end.checkCollisions = true;

    return s;
  }
}

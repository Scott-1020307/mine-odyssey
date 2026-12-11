import { createCrystalPrism } from '../minerals/CrystalGeometry.js';
import {
  Vector3, Color3, HemisphericLight, DirectionalLight, SpotLight,
  MeshBuilder, PBRMaterial, Mesh, VertexData, VertexBuffer
} from '@babylonjs/core';

function hashNoise(a,b,c) {
  const n=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453;
  return (n-Math.floor(n))*2-1;
}

function makeCaveShell(scene, material) {
  // A faceted, irregular arched tunnel shell. The lower edge sits just above the walkable floor.
  const longitudinal = 42, arcSegments = 24, length = 34;
  const positions = [], indices = [], normals = [], uvs = [];
  for (let zi=0; zi<=longitudinal; zi++) {
    const z = -9 + length*zi/longitudinal;
    const centerShift = Math.sin(zi*.21)*.18;
    for (let ai=0; ai<=arcSegments; ai++) {
      const t = Math.PI*ai/arcSegments;
      const n = hashNoise(zi,ai,4);
      const rx = 4.55 + .16*Math.sin(zi*.37) + n*.10;
      const ry = 2.55 + .14*Math.cos(zi*.29) + n*.10;
      const x = Math.cos(t)*rx + centerShift;
      const y = .28 + Math.sin(t)*ry + n*.07;
      positions.push(x,y,z);
      uvs.push(ai/arcSegments,zi/longitudinal);
    }
  }
  for (let zi=0; zi<longitudinal; zi++) {
    for (let ai=0; ai<arcSegments; ai++) {
      const a=zi*(arcSegments+1)+ai, b=a+arcSegments+1;
      indices.push(a,b,a+1,b,b+1,a+1);
    }
  }
  VertexData.ComputeNormals(positions,indices,normals);
  const vd = new VertexData();
  vd.positions=positions;vd.indices=indices;vd.normals=normals;vd.uvs=uvs;
  const shell = new Mesh('irregular arched basalt cave shell',scene);
  vd.applyToMesh(shell);
  shell.material=material;
  shell.checkCollisions=true;
  shell.isPickable=false;
  return shell;
}

function makeUnevenFloor(scene, material) {
  const nX=30,nZ=100,w=9.1,l=34;
  const positions=[],indices=[],uvs=[],normals=[];
  for(let z=0;z<=nZ;z++){
    for(let x=0;x<=nX;x++){
      const px=-w/2+w*x/nX, pz=-9+l*z/nZ;
      const edge=Math.abs(px)/(w/2);
      const height=-.08 + .045*Math.sin(pz*.8+px*.7) + .025*Math.cos(px*2.3+pz*.45) + hashNoise(x,z,8)*.018;
      positions.push(px,height,pz);
      uvs.push(x/nX*4,z/nZ*12);
    }
  }
  for(let z=0;z<nZ;z++)for(let x=0;x<nX;x++){
    const a=z*(nX+1)+x,b=a+nX+1;
    indices.push(a,a+1,b,a+1,b+1,b);
  }
  VertexData.ComputeNormals(positions,indices,normals);
  const vd=new VertexData();vd.positions=positions;vd.indices=indices;vd.normals=normals;vd.uvs=uvs;
  const floor=new Mesh('uneven walkable cave floor',scene);vd.applyToMesh(floor);
  floor.material=material;floor.checkCollisions=true;return floor;
}

export class CaveScene {
  constructor(game) { this.game=game;this.scene=game.scene;this.camera=null;this.headlamp=null; }
  async build() {
    const s=this.scene;
    s.clearColor=new Color3(.012,.018,.021);
    s.gravity=new Vector3(0,-.24,0);s.collisionsEnabled=true;
    s.fogMode=3;s.fogColor=new Color3(.022,.03,.034);s.fogDensity=.014;

    const hemi=new HemisphericLight('low cave ambient bounce',new Vector3(0,1,0),s);
    hemi.intensity=.28;hemi.diffuse=new Color3(.46,.50,.54);hemi.groundColor=new Color3(.055,.05,.045);
    const entrance=new DirectionalLight('faint entrance spill',new Vector3(-.3,-.65,.8),s);
    entrance.position=new Vector3(0,5,-10);entrance.intensity=.24;entrance.diffuse=new Color3(.58,.66,.72);

    const basalt=new PBRMaterial('basalt | matte mineral surface',s);
    basalt.albedoColor=new Color3(.19,.205,.205);basalt.roughness=.96;basalt.metallic=.015;
    const wetBasalt=new PBRMaterial('basalt | damp dark surface',s);
    wetBasalt.albedoColor=new Color3(.075,.09,.095);wetBasalt.roughness=.68;wetBasalt.metallic=.07;
    const floorMat=new PBRMaterial('fine gravel and dust',s);
    floorMat.albedoColor=new Color3(.20,.185,.16);floorMat.roughness=1;
    const wood=new PBRMaterial('weathered mine timber',s);
    wood.albedoColor=new Color3(.20,.115,.064);wood.roughness=.92;
    const amethyst=new PBRMaterial('amethyst quartz | preview specimen',s);
    amethyst.albedoColor=new Color3(.36,.18,.62);amethyst.roughness=.2;amethyst.metallic=.04;
    amethyst.emissiveColor=new Color3(.055,.018,.095);
    const amethystLight=new PBRMaterial('pale amethyst crystal facets',s);
    amethystLight.albedoColor=new Color3(.52,.34,.72);amethystLight.roughness=.16;amethystLight.metallic=.025;
    amethystLight.emissiveColor=new Color3(.035,.014,.055);
    const amethystDeep=new PBRMaterial('deep violet amethyst facets',s);
    amethystDeep.albedoColor=new Color3(.22,.085,.42);amethystDeep.roughness=.23;amethystDeep.metallic=.035;
    amethystDeep.emissiveColor=new Color3(.04,.008,.075);
    const quartz=new PBRMaterial('milky quartz crystal facets',s);
    quartz.albedoColor=new Color3(.68,.70,.72);quartz.roughness=.24;quartz.metallic=.015;

    makeCaveShell(s,wetBasalt);
    makeUnevenFloor(s,floorMat);

    // Rock ribs and wall outcrops break up the tunnel silhouette.
    for(let i=0;i<56;i++){
      const side=i%2===0?-1:1,z=-8+(i*.61)%31;
      const b=MeshBuilder.CreatePolyhedron('basalt wall outcrop '+i,{type:i%3===0?2:1,size:.58+(i%5)*.19},s);
      b.position=new Vector3(side*(4.05+(i%3)*.16),.38+(i%6)*.43,z);
      b.scaling=new Vector3(.65+(i%3)*.3,.8+(i%4)*.24,.75+(i%2)*.35);
      b.rotation=new Vector3(i*.23,i*.67,i*.17);b.material=i%4===0?basalt:wetBasalt;
      b.checkCollisions=true;
    }

    // Jagged ceiling teeth, kept above the player's clearance.
    for(let i=0;i<26;i++){
      const x=-3.8+((i*13)%77)/10,z=-7+(i*1.17)%29;
      const tooth=MeshBuilder.CreateCylinder('ceiling basalt tooth '+i,{
        height:.55+(i%5)*.22,diameterTop:.025,diameterBottom:.34+(i%3)*.08,tessellation:5
      },s);
      tooth.position=new Vector3(x,4.62-(i%3)*.12,z);
      tooth.rotation.z=((i%5)-2)*.08;tooth.material=wetBasalt;
    }

    // Old mine supports at the entrance, with a little irregularity and wear.
    for(const z of [-7.5,-3.6]){
      for(const x of [-3.35,3.35]){
        const post=MeshBuilder.CreateBox('aged timber post',{width:.2,height:3.05,depth:.22},s);
        post.position=new Vector3(x,1.46,z);post.rotation.z=(x<0?-.025:.025);post.material=wood;post.checkCollisions=true;
      }
      const beam=MeshBuilder.CreateBox('aged timber crossbeam',{width:6.75,height:.22,depth:.24},s);
      beam.position=new Vector3(0,2.92,z);beam.rotation.z=.012;beam.material=wood;beam.checkCollisions=true;
    }

    // Gravel clusters on the floor edges.
    for(let i=0;i<95;i++){
      const side=i%2===0?-1:1,z=-8+(i*.37)%30;
      const pebble=MeshBuilder.CreatePolyhedron('loose basalt rubble '+i,{type:1,size:.07+(i%4)*.035},s);
      pebble.position=new Vector3(side*(3.15+(i%7)*.13),-.005,z);
      pebble.scaling=new Vector3(1.3,.45,.85);pebble.material=i%3===0?basalt:wetBasalt;
    }

    // Mineral-bearing basalt outcrop: visual objective for the first chapter.
    const mound=MeshBuilder.CreatePolyhedron('amethyst-bearing host rock',{type:2,size:2.15},s);
    mound.position=new Vector3(0,1.05,18.2);mound.scaling=new Vector3(1.7,.9,.8);mound.material=basalt;
    this.mineralClusters=[];
    const clusterLayout=[
      {x:-1.05,y:1.00,z:17.45,scale:1.0},
      {x:.10,y:1.18,z:17.25,scale:.82},
      {x:1.02,y:.96,z:17.55,scale:.94},
      {x:-.48,y:.82,z:17.92,scale:.66},
      {x:.65,y:.84,z:17.98,scale:.70}
    ];
    clusterLayout.forEach((layout,cluster)=>{
      const members=[];
      const count=cluster===0?5:4;
      for(let j=0;j<count;j++){
        const h=(.42+(j%4)*.16)*layout.scale;
        const r=(.075+(j%3)*.018)*layout.scale;
        const material=(j%4===0)?amethystLight:(j%3===0?amethystDeep:amethyst);
        const crystal=createCrystalPrism(s,`amethyst crystal ${cluster}-${j}`,{
          height:h,radius:r,rotation:(cluster*1.7+j*.61),material,isPickable:true
        });
        crystal.position=new Vector3(
          layout.x+(j%3-.9)*.17*layout.scale,
          layout.y+(j%2)*.12,
          layout.z+(Math.floor(j/3)-.45)*.16
        );
        crystal.rotation.x=(j%3-1)*.12;
        crystal.rotation.z=(j%4-1.5)*.09;
        members.push(crystal);
      }
      const clusterData={id:cluster,hits:0,maxHits:3,members,active:true};
      members.forEach(m=>{m.metadata={kind:'mineral',cluster:clusterData};});
      this.mineralClusters.push(clusterData);
    });
    // A few milky quartz points in the host rock add geological variety.
    for(let i=0;i<3;i++){
      const point=createCrystalPrism(s,`milky quartz point ${i}`,{
        height:.34+i*.09,radius:.065,rotation:i*.7,material:quartz,isPickable:false
      });
      point.position=new Vector3(-1.35+i*.22,.72,18.16+i*.035);
      point.rotation.z=-.18+i*.13;
    }
    const crystalGlow=new SpotLight('subtle amethyst bounce',new Vector3(0,1.65,16.5),new Vector3(0,-.12,1),Math.PI*.62,2,s);
    crystalGlow.diffuse=new Color3(.42,.20,.72);crystalGlow.intensity=.48;crystalGlow.range=8;

    this.headlamp=new SpotLight('player headlamp',new Vector3(0,1.7,-5),new Vector3(0,0,1),Math.PI/3.15,2.0,s);
    this.headlamp.diffuse=new Color3(1,.88,.70);this.headlamp.intensity=3.0;this.headlamp.range=25;

    const back=MeshBuilder.CreateBox('entry boundary',{width:10,height:6,depth:.5},s);
    back.position=new Vector3(0,2.5,-10.5);back.isVisible=false;back.checkCollisions=true;
    const end=MeshBuilder.CreateBox('deep boundary',{width:10,height:6,depth:.5},s);
    end.position=new Vector3(0,2.5,24.7);end.isVisible=false;end.checkCollisions=true;
    return s;
  }
}
import { UniversalCamera, Vector3, TransformNode, MeshBuilder, PBRMaterial, Color3, Ray } from '@babylonjs/core';
import { createSurfaceTexture } from '../world/SurfaceTextures.js';

export class PlayerController {
  constructor(game, cave) {
    this.game = game; this.scene = game.scene; this.cave = cave;
    this.position = new Vector3(0, 0, -4.8); this.yaw = 0; this.pitch = 0.22;
    this.moveInput = new Vector3(0, 0, 0); this.walkSpeed = 2.65; this.lampOn = true;
    this.createExplorer(); this.createCamera(); this.updateCamera(); this.bindKeyboard();
    this.scene.onBeforeRenderObservable.add(() => this.update());
  }
  createExplorer() {
    const s = this.scene;
    this.root = new TransformNode('third person explorer root', s);
    this.root.position.copyFrom(this.position);
    const makeMat = (name, color, roughness = 0.82, textureKind = 'fabric') => {
      const mat = new PBRMaterial(name, s);
      mat.albedoColor = color; mat.roughness = roughness; mat.metallic = 0.02;
      const maps = createSurfaceTexture(s, name + ' texture', textureKind);
      mat.albedoTexture = maps.albedo; mat.bumpTexture = maps.bump;
      mat.bumpTexture.level = textureKind === 'metal' ? 0.16 : 0.28;
      return mat;
    };
    const jacket = makeMat('explorer weatherproof jacket', new Color3(0.34, 0.43, 0.38), .94, 'fabric');
    const trousers = makeMat('explorer reinforced trousers', new Color3(0.20, 0.24, 0.24), .96, 'fabric');
    const skin = new PBRMaterial('explorer face material', s); skin.albedoColor = new Color3(.48,.34,.25); skin.roughness=.9;
    const pack = makeMat('explorer canvas backpack', new Color3(.39,.26,.15), .98, 'fabric');
    const helmet = makeMat('explorer safety helmet', new Color3(.72,.49,.16), .38, 'metal');
    const metal = makeMat('explorer equipment metal', new Color3(.30,.34,.35), .32, 'metal');
    const bootMat = makeMat('explorer leather boots', new Color3(.10,.075,.055), .72, 'fabric');
    const capsule = (name, height, radius, parent, pos, mat) => {
      const m=MeshBuilder.CreateCapsule(name,{height,radius, tessellation:20},s);
      m.parent=parent; m.position.copyFrom(pos); m.material=mat; return m;
    };
    capsule('explorer torso',1.0,.27,this.root,new Vector3(0,1.10,0),jacket);
    capsule('explorer neck',.20,.09,this.root,new Vector3(0,1.67,.015),skin);
    const head=MeshBuilder.CreateSphere('explorer head',{diameter:.38,segments:20},s);
    head.parent=this.root; head.position.set(0,1.83,.025); head.scaling.y=1.12; head.material=skin;
    const helmetShell=MeshBuilder.CreateSphere('explorer hardhat shell',{diameter:.49,segments:20},s);
    helmetShell.parent=this.root; helmetShell.position.set(0,2.02,.015); helmetShell.scaling.set(1,.48,1); helmetShell.material=helmet;
    const brim=MeshBuilder.CreateCylinder('helmet brim',{height:.045,diameter:.55,tessellation:24},s);
    brim.parent=this.root; brim.position.set(0,1.99,.015); brim.scaling.z=.9; brim.material=helmet;
    const lamp=MeshBuilder.CreateSphere('helmet lamp housing',{diameter:.13,segments:12},s);
    lamp.parent=this.root; lamp.position.set(0,2.015,.245); lamp.material=metal;
    const lensMat=new PBRMaterial('helmet lamp lens',s); lensMat.albedoColor=new Color3(.95,.83,.55); lensMat.emissiveColor=new Color3(.8,.56,.24);
    const lens=MeshBuilder.CreateSphere('helmet lamp lens',{diameter:.075,segments:12},s);
    lens.parent=this.root; lens.position.set(0,2.015,.31); lens.material=lensMat;
    const backpackMesh=MeshBuilder.CreateCapsule('rounded expedition backpack',{height:.72,radius:.23,tessellation:16},s);
    backpackMesh.parent=this.root; backpackMesh.position.set(0,1.18,-.30); backpackMesh.scaling.z=.72; backpackMesh.material=pack;
    for(const side of [-1,1]){
      const pouch=MeshBuilder.CreateCapsule('backpack side pouch '+side,{height:.30,radius:.095,tessellation:12},s);
      pouch.parent=this.root; pouch.position.set(side*.27,1.12,-.28); pouch.scaling.z=.82; pouch.material=pack;
    }
    const rolledBedroll=MeshBuilder.CreateCylinder('backpack bedroll',{height:.48,diameter:.15,tessellation:16},s);
    rolledBedroll.parent=this.root; rolledBedroll.rotation.z=Math.PI/2; rolledBedroll.position.set(0,1.48,-.34); rolledBedroll.material=bootMat;
    for (const side of [-1,1]) {
      capsule('explorer leg '+side,.78,.125,this.root,new Vector3(side*.145,.43,0),trousers);
      capsule('explorer boot '+side,.30,.13,this.root,new Vector3(side*.145,.16,.055),bootMat);
      capsule('explorer arm '+side,.72,.10,this.root,new Vector3(side*.35,1.15,.035),jacket);
      const glove=MeshBuilder.CreateSphere('explorer glove '+side,{diameter:.19,segments:12},s);
      glove.parent=this.root; glove.position.set(side*.36,.79,.08); glove.material=bootMat;
      const strap=MeshBuilder.CreateBox('backpack shoulder strap '+side,{width:.075,height:.65,depth:.055},s);
      strap.parent=this.root; strap.position.set(side*.205,1.22,-.08); strap.rotation.z=side*.22; strap.material=pack;
    }
    const belt=MeshBuilder.CreateBox('explorer utility belt',{width:.58,height:.11,depth:.32},s);
    belt.parent=this.root; belt.position.set(0,.78,0); belt.material=metal;
    this.handAnchor=new TransformNode('right hand tool anchor',s);
    this.handAnchor.parent=this.root; this.handAnchor.position.set(.42,.88,.20);
  }
  createCamera() {
    this.camera = new UniversalCamera('third person collision follow camera', new Vector3(0,1.9,-9), this.scene);
    this.camera.minZ = 0.12; this.camera.fov = 0.92; this.camera.inertia = 0; this.camera.speed = 0;
    this.camera.checkCollisions = false; this.camera.inputs.clear(); this.scene.activeCamera = this.camera;
  }
  updateCamera() {
    const target = this.position.add(new Vector3(0,1.38,0));
    const back = new Vector3(-Math.sin(this.yaw)*4.15, .18 + this.pitch*.65, -Math.cos(this.yaw)*4.15);
    const desired = target.add(back);
    const direction = desired.subtract(target);
    const distance = direction.length();
    direction.normalize();
    const ray = new Ray(target, direction, distance);
    const hit = this.scene.pickWithRay(ray, mesh => mesh && mesh.isEnabled() && mesh.isVisible && mesh.checkCollisions && !mesh.name.includes('explorer'));
    if (hit && hit.hit && hit.distance > 0) {
      const safeDistance = Math.max(1.35, hit.distance - .32);
      this.camera.position.copyFrom(target.add(direction.scale(safeDistance)));
    } else {
      this.camera.position.copyFrom(desired);
    }
    this.camera.setTarget(target);
  }
  attach() { this.scene.activeCamera = this.camera; }
  setMoveInput(x, z) { this.moveInput.set(x, 0, z); }
  look(dx, dy) { this.yaw += dx * 0.0042; this.pitch = Math.max(-0.08, Math.min(0.72, this.pitch + dy * 0.0028)); }
  update() {
    const dt = Math.min(this.game.engine.getDeltaTime() / 1000, 0.05), input = this.moveInput;
    if (input.lengthSquared() > 0.01) {
      const forward = new Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
      const right = new Vector3(forward.z, 0, -forward.x);
      const movement = forward.scale(-input.z).add(right.scale(input.x));
      if (movement.lengthSquared() > 1) movement.normalize();
      this.position.addInPlace(movement.scale(this.walkSpeed * dt));
      if (this.position.z < 24.2) {
        this.position.x = Math.max(-4.0, Math.min(4.0, this.position.x));
        this.position.z = Math.min(24.2, this.position.z);
      } else {
        this.position.x = Math.max(-17.4, Math.min(17.4, this.position.x));
        this.position.z = Math.max(24.2, Math.min(36.8, this.position.z));
        if (Math.abs(this.position.x) > 8.35) this.position.z = Math.max(29.65, Math.min(32.65, this.position.z));
      }
      this.position.z = Math.max(-9.0, Math.min(36.8, this.position.z));
      this.root.rotation.y = Math.atan2(movement.x, movement.z);
    }
    this.root.position.copyFrom(this.position); this.updateCamera();
    if (this.cave.headlamp) {
      const forward = this.camera.getForwardRay(1).direction;
      this.cave.headlamp.position.copyFrom(this.camera.position.add(forward.scale(0.25)));
      this.cave.headlamp.direction.copyFrom(forward); this.cave.headlamp.setEnabled(this.lampOn);
    }
  }
  bindKeyboard() {
    this.keys = new Set();
    this.keyDown = e => { this.keys.add(e.code); if (e.code === 'KeyF') this.toggleLamp(); };
    this.keyUp = e => this.keys.delete(e.code);
    window.addEventListener('keydown', this.keyDown); window.addEventListener('keyup', this.keyUp);
    this.scene.onBeforeRenderObservable.add(() => {
      let x = 0, z = 0;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) z -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) z += 1;
      if (x || z) this.setMoveInput(x, z); else if (!this.mobileMoving) this.setMoveInput(0, 0);
    });
  }
  setMobileMoving(active) { this.mobileMoving = active; }
  toggleLamp() {
    this.lampOn = !this.lampOn; if (this.cave.headlamp) this.cave.headlamp.setEnabled(this.lampOn);
    const state = document.getElementById('lamp-state'), indicator = document.querySelector('.lamp');
    if (state) state.textContent = this.lampOn ? 'ON' : 'OFF';
    if (indicator) indicator.style.opacity = this.lampOn ? '1' : '0.25';
  }
  dispose() { window.removeEventListener('keydown', this.keyDown); window.removeEventListener('keyup', this.keyUp); }
}
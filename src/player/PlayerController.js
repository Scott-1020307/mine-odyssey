import { UniversalCamera, Vector3, TransformNode, MeshBuilder, StandardMaterial, Color3 } from '@babylonjs/core';

export class PlayerController {
  constructor(game, cave) {
    this.game = game; this.scene = game.scene; this.cave = cave;
    this.position = new Vector3(0, 0, -4.8); this.yaw = 0; this.pitch = 0.22;
    this.moveInput = new Vector3(0, 0, 0); this.walkSpeed = 2.65; this.lampOn = true;
    this.createExplorer(); this.createCamera(); this.updateCamera(); this.bindKeyboard();
    this.scene.onBeforeRenderObservable.add(() => this.update());
  }
  createExplorer() {
    const s = this.scene; this.root = new TransformNode('third person explorer root', s); this.root.position.copyFrom(this.position);
    const jacket = new StandardMaterial('explorer jacket', s); jacket.diffuseColor = new Color3(0.24, 0.31, 0.29);
    const trousers = new StandardMaterial('explorer trousers', s); trousers.diffuseColor = new Color3(0.12, 0.15, 0.16);
    const skin = new StandardMaterial('explorer skin', s); skin.diffuseColor = new Color3(0.58, 0.43, 0.32);
    const pack = new StandardMaterial('explorer backpack', s); pack.diffuseColor = new Color3(0.30, 0.20, 0.12);
    const helmet = new StandardMaterial('explorer helmet', s); helmet.diffuseColor = new Color3(0.72, 0.58, 0.30);
    const torso = MeshBuilder.CreateCapsule('explorer torso', { height: 0.92, radius: 0.25 }, s);
    torso.parent = this.root; torso.position.y = 1.05; torso.material = jacket;
    const head = MeshBuilder.CreateSphere('explorer head', { diameter: 0.38, segments: 12 }, s);
    head.parent = this.root; head.position.y = 1.78; head.material = skin;
    const hat = MeshBuilder.CreateSphere('explorer hardhat', { diameter: 0.46, segments: 12 }, s);
    hat.parent = this.root; hat.position.y = 1.96; hat.scaling.y = 0.48; hat.material = helmet;
    const backpackMesh = MeshBuilder.CreateBox('explorer backpack', { width: 0.48, height: 0.62, depth: 0.22 }, s);
    backpackMesh.parent = this.root; backpackMesh.position.set(0, 1.12, -0.29); backpackMesh.material = pack;
    for (const side of [-1, 1]) {
      const leg = MeshBuilder.CreateCapsule('explorer leg ' + side, { height: 0.78, radius: 0.12 }, s);
      leg.parent = this.root; leg.position.set(side * 0.14, 0.42, 0); leg.material = trousers;
      const arm = MeshBuilder.CreateCapsule('explorer arm ' + side, { height: 0.68, radius: 0.095 }, s);
      arm.parent = this.root; arm.position.set(side * 0.34, 1.12, 0.02); arm.rotation.z = side * -0.12; arm.material = jacket;
    }
    this.handAnchor = new TransformNode('right hand tool anchor', s);
    this.handAnchor.parent = this.root; this.handAnchor.position.set(0.43, 0.88, 0.18);
  }
  createCamera() {
    this.camera = new UniversalCamera('third person follow camera', new Vector3(0, 2.4, -11), this.scene);
    this.camera.minZ = 0.08; this.camera.fov = 1.02; this.camera.inertia = 0; this.camera.speed = 0;
    this.camera.checkCollisions = false; this.camera.inputs.clear(); this.scene.activeCamera = this.camera;
  }
  attach() { this.scene.activeCamera = this.camera; }
  setMoveInput(x, z) { this.moveInput.set(x, 0, z); }
  look(dx, dy) { this.yaw += dx * 0.0042; this.pitch = Math.max(-0.08, Math.min(0.72, this.pitch + dy * 0.0028)); }
  updateCamera() {
    const horizontal = new Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)), d = 3.8;
    this.camera.position.set(this.position.x - horizontal.x * d, this.position.y + 2.65 + this.pitch * 1.1, this.position.z - horizontal.z * d);
    this.camera.rotation.set(this.pitch + 0.22, this.yaw, 0);
  }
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
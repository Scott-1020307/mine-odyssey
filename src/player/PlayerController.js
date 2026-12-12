import { UniversalCamera, Vector3, TransformNode, MeshBuilder, PBRMaterial, Color3 } from '@babylonjs/core';

export class PlayerController {
  constructor(game,cave){
    this.game=game;this.cave=cave;this.scene=cave?.scene || game.scene;
    if (!this.scene || typeof this.scene.getUniqueId !== 'function') {
      throw new Error(`PlayerController received an invalid Babylon Scene: ${Object.prototype.toString.call(this.scene)}; getUniqueId=${typeof this.scene?.getUniqueId}`);
    }
    this.position=new Vector3(0,0,-36.4);this.yaw=0;this.pitch=0.02;
    this.moveInput=new Vector3(0,0,0);this.walkSpeed=1.75;this.runSpeed=3.65;this.turnSpeed=0.78;this.moveVelocity=new Vector3(0,0,0);this.turnVelocity=0;this.lastForwardTap=0;this.sprinting=false;this.lampOn=true;
    this.createCamera();this.createFirstPersonHands();this.bindKeyboard();
    this.scene.onBeforeRenderObservable.add(()=>this.update());
  }
  createCamera(){
    this.camera=new UniversalCamera('first person explorer camera',new Vector3(0,1.66,-36.4),this.scene);
    this.camera.minZ=.045;this.camera.fov=.92;this.camera.inertia=0;this.camera.speed=0;
    this.camera.checkCollisions=true;this.camera.ellipsoid=new Vector3(.34,.82,.34);this.camera.ellipsoidOffset=new Vector3(0,.02,0);this.camera.applyGravity=false;this.camera.inputs.clear();this.scene.activeCamera=this.camera;
    this.camera.rotation.set(this.pitch,this.yaw,0);
  }
  createFirstPersonHands(){
    const s=this.scene;
    const sleeve=new PBRMaterial('first person field jacket sleeve',s);sleeve.albedoColor=new Color3(.20,.27,.24);sleeve.roughness=.94;
    const glove=new PBRMaterial('first person dark leather glove',s);glove.albedoColor=new Color3(.075,.065,.052);glove.roughness=.88;
    const cuff=new PBRMaterial('first person glove cuff',s);cuff.albedoColor=new Color3(.31,.25,.16);cuff.roughness=.8;
    const arm=(name,x,y,z,rot)=>{
      const m=MeshBuilder.CreateCapsule(name,{height:.68,radius:.085,tessellation:20},s);
      m.parent=this.camera;m.position.set(x,y,z);m.rotation.z=rot;m.material=sleeve;m.isPickable=false;return m;
    };
    arm('left visible explorer forearm',-.48,-.59,1.00,-.52);
    arm('right visible explorer forearm',.48,-.60,1.00,.52);
    const hand=MeshBuilder.CreateSphere('left gloved hand',{diameter:.17,segments:16},s);
    hand.parent=this.camera;hand.position.set(-.25,-.77,1.17);hand.scaling.set(1,.78,1.12);hand.material=glove;hand.isPickable=false;
    const cuffMesh=MeshBuilder.CreateCylinder('left sleeve cuff',{height:.12,diameter:.20,tessellation:16},s);
    cuffMesh.parent=this.camera;cuffMesh.position.set(-.46,-.73,1.10);cuffMesh.rotation.z=-.52;cuffMesh.material=cuff;cuffMesh.isPickable=false;
    // Left glove and wrist-mounted inspection lamp stay in the lower-left view.
    const leftPalm=MeshBuilder.CreateSphere('left glove palm',{diameter:.18,segments:20},s);
    leftPalm.parent=this.camera;leftPalm.position.set(-.50,-.80,1.17);leftPalm.scaling.set(1.0,.66,.78);leftPalm.material=glove;leftPalm.isPickable=false;
    for(let i=0;i<4;i++){
      const finger=MeshBuilder.CreateCapsule('left glove finger '+i,{height:.11,radius:.022,tessellation:12},s);
      finger.parent=this.camera;finger.position.set(-.59+i*.042,-.84,1.21);finger.rotation.z=-.22;finger.material=glove;finger.isPickable=false;
    }
    const wristLamp=new TransformNode('wrist inspection lamp mount',s);
    wristLamp.parent=this.camera;
    wristLamp.position.set(-.52,-.72,1.06);wristLamp.rotation.set(.1,0,-.25);
    const lampBody=MeshBuilder.CreateCylinder('wrist inspection lamp body',{height:.22,diameter:.075,tessellation:16},s);
    lampBody.parent=wristLamp;lampBody.rotation.x=Math.PI/2;lampBody.position.z=.03;lampBody.material=cuff;lampBody.isPickable=false;
    const lampLensMat=new PBRMaterial('inspection lamp glass',s);lampLensMat.albedoColor=new Color3(.78,.83,.86);lampLensMat.emissiveColor=new Color3(.22,.20,.15);lampLensMat.metallic=.12;lampLensMat.roughness=.12;
    const lampLens=MeshBuilder.CreateCylinder('inspection lamp lens',{height:.018,diameter:.062,tessellation:20},s);
    lampLens.parent=wristLamp;lampLens.rotation.x=Math.PI/2;lampLens.position.z=.145;lampLens.material=lampLensMat;lampLens.isPickable=false;

    this.handAnchor=new TransformNode('first person right hand tool anchor',s);
    this.handAnchor.parent=this.camera;this.handAnchor.position.set(.46,-.62,1.08);this.handAnchor.rotation.set(.18,-.10,-.48);
    const rightPalm=MeshBuilder.CreateSphere('right glove gripping palm',{diameter:.17,segments:20},s);
    rightPalm.parent=this.handAnchor;rightPalm.position.set(0,-.08,-.035);rightPalm.scaling.set(1.0,.78,.72);rightPalm.material=glove;rightPalm.isPickable=false;
    for(let i=0;i<4;i++){
      const finger=MeshBuilder.CreateCapsule('right glove gripping finger '+i,{height:.12,radius:.022,tessellation:12},s);
      finger.parent=this.handAnchor;finger.position.set(-.075+i*.05,-.12,.045);finger.rotation.x=Math.PI/2;finger.material=glove;finger.isPickable=false;
    }
    const thumb=MeshBuilder.CreateCapsule('right glove thumb',{height:.12,radius:.026,tessellation:12},s);
    thumb.parent=this.handAnchor;thumb.position.set(.105,-.055,.015);thumb.rotation.z=-.75;thumb.material=glove;thumb.isPickable=false;
  }
  attach(){this.scene.activeCamera=this.camera;}
  setMoveInput(x,z){this.moveInput.set(x,0,z);}
  setMobileMoving(active){this.mobileMoving=active;}
  look(dx,dy){this.yaw+=dx*.0042;this.pitch=Math.max(-.72,Math.min(.72,this.pitch+dy*.0028));}
  update(){
    const dt=Math.min(this.game.engine.getDeltaTime()/1000,.05),input=this.moveInput;
    if(input.lengthSquared()>.01){
      const forward=new Vector3(Math.sin(this.yaw),0,Math.cos(this.yaw));
      const right=new Vector3(forward.z,0,-forward.x);
      const movement=forward.scale(-input.z).add(right.scale(input.x));
      if(movement.lengthSquared()>1)movement.normalize();
      const now=performance.now();
      const running=this.keys?.has('ShiftLeft')||this.keys?.has('ShiftRight')||this.sprinting;
      const targetVelocity=movement.scale(running?this.runSpeed:this.walkSpeed);
      const blend=1-Math.exp(-dt*7.5);
      this.moveVelocity=Vector3.Lerp(this.moveVelocity,targetVelocity,blend);
      // Move through Babylon's collision solver instead of teleporting the camera
      // through walls and rock meshes with direct position arithmetic.
      this.camera.position.set(this.position.x,1.66,this.position.z);
      const step=this.moveVelocity.scale(dt);
      this.camera.position.addInPlace(step);
      this.position.x=this.camera.position.x; this.position.z=this.camera.position.z;
      if(this.position.z<24.2){
        this.position.x=Math.max(this.position.z < -30 ? -3.7 : -3.78,Math.min(this.position.z < -30 ? 3.7 : 3.78,this.position.x));
        this.position.z=Math.min(24.2,this.position.z);
      } else {
        this.position.x=Math.max(-17.4,Math.min(17.4,this.position.x));
        this.position.z=Math.max(24.2,Math.min(36.8,this.position.z));
        if(Math.abs(this.position.x)>8.35)this.position.z=Math.max(29.65,Math.min(32.65,this.position.z));
      }
      this.position.z=Math.max(-39.35,Math.min(36.8,this.position.z));
    } else {
      this.sprinting=false;
      this.moveVelocity=Vector3.Lerp(this.moveVelocity,Vector3.Zero(),1-Math.exp(-dt*10));
      this.camera.position.set(this.position.x,1.66,this.position.z);
      this.camera.position.addInPlace(this.moveVelocity.scale(dt));
      this.position.x=this.camera.position.x; this.position.z=this.camera.position.z;
    }
    this.camera.position.set(this.position.x,1.66,this.position.z);
    this.camera.rotation.set(this.pitch,this.yaw,0);
    if(this.cave.headlamp){
      const forward=this.camera.getForwardRay(1).direction;
      this.cave.headlamp.position.copyFrom(this.camera.position.add(forward.scale(.15)));
      this.cave.headlamp.direction.copyFrom(forward);this.cave.headlamp.setEnabled(this.lampOn);
    }
  }
  bindKeyboard(){
    this.keys=new Set();
    this.keyDown=e=>{
      if(e.repeat)return;
      this.keys.add(e.code);
      if(e.code==='KeyF')this.toggleLamp();
      if(e.code==='KeyW'||e.code==='ArrowUp'){
        const now=performance.now();
        if(now-this.lastForwardTap<330){this.sprinting=true;}
        this.lastForwardTap=now;
      }
    };
    this.keyUp=e=>{this.keys.delete(e.code);if(e.code==='KeyS'||e.code==='ArrowDown')this.isRunning=false;};
    window.addEventListener('keydown',this.keyDown);window.addEventListener('keyup',this.keyUp);
    this.canvasClick=()=>{if(!this.isTouchDevice&&document.pointerLockElement!==this.game.canvas)this.game.canvas.requestPointerLock?.();};
    this.mouseMove=e=>{if(document.pointerLockElement===this.game.canvas)this.look(e.movementX,e.movementY);};
    this.isTouchDevice=('ontouchstart' in window)||navigator.maxTouchPoints>0;
    this.game.canvas.addEventListener('click',this.canvasClick);
    document.addEventListener('mousemove',this.mouseMove);
    this.scene.onBeforeRenderObservable.add(()=>{
      // A/D and arrow keys rotate the explorer; Q/E provide optional strafing.
      const dt=Math.min(this.game.engine.getDeltaTime()/1000,.05);
      const turn=(this.keys.has('KeyA')||this.keys.has('ArrowLeft')? -1:0)
        +(this.keys.has('KeyD')||this.keys.has('ArrowRight')? 1:0);
      this.turnVelocity += (turn*this.turnSpeed-this.turnVelocity)*(1-Math.exp(-dt*9));
      this.yaw += this.turnVelocity*dt;
      let x=0,z=0;
      if(this.keys.has('KeyQ'))x-=1;
      if(this.keys.has('KeyE'))x+=1;
      if(this.keys.has('KeyW')||this.keys.has('ArrowUp'))z-=1;
      if(this.sprinting&&performance.now()>=this.sprintUntil)this.sprinting=false;
      if(this.keys.has('KeyS')||this.keys.has('ArrowDown'))z+=1;
      if(x||z)this.setMoveInput(x,z);else if(!this.mobileMoving)this.setMoveInput(0,0);
    });
  }
  toggleLamp(){
    this.lampOn=!this.lampOn;if(this.cave.headlamp)this.cave.headlamp.setEnabled(this.lampOn);
    const state=document.getElementById('lamp-state'),indicator=document.querySelector('.lamp');
    if(state)state.textContent=this.lampOn?'ON':'OFF';if(indicator)indicator.style.opacity=this.lampOn?'1':'.25';
  }
  dispose(){window.removeEventListener('keydown',this.keyDown);window.removeEventListener('keyup',this.keyUp);this.game.canvas.removeEventListener('click',this.canvasClick);document.removeEventListener('mousemove',this.mouseMove);}
}
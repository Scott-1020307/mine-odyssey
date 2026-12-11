import { UniversalCamera, Vector3 } from '@babylonjs/core';

export class PlayerController {
  constructor(game, cave) {
    this.game=game; this.scene=game.scene; this.cave=cave;
    this.camera=new UniversalCamera('first person explorer',new Vector3(0,1.7,-8),this.scene);
    this.camera.minZ=.08;this.camera.fov=1.12;this.camera.speed=.12;
    this.camera.angularSensibility=3800;this.camera.inertia=.72;
    this.camera.applyGravity=true;this.camera.ellipsoid=new Vector3(.38,.82,.38);
    this.camera.checkCollisions=true;this.camera.keysUp=[87,38];this.camera.keysDown=[83,40];
    this.camera.keysLeft=[65,37];this.camera.keysRight=[68,39];
    this.camera.attachControl(this.game.canvas,true);
    this.scene.activeCamera=this.camera;
    this.cave.headlamp.position=this.camera.position;
    this.cave.headlamp.direction=this.camera.getForwardRay(1).direction;
    this.scene.onBeforeRenderObservable.add(()=>{
      this.cave.headlamp.position=this.camera.position.add(new Vector3(0,.05,0));
      this.cave.headlamp.direction=this.camera.getForwardRay(1).direction;
      this.camera.position.y=Math.max(1.35,this.camera.position.y);
      this.camera.position.x=Math.max(-4.15,Math.min(4.15,this.camera.position.x));
      this.camera.position.z=Math.max(-9.5,Math.min(23.5,this.camera.position.z));
    });
    this.lampOn=true;
    this.game.canvas.addEventListener('click',()=>{
      if(!('ontouchstart' in window)) this.game.canvas.requestPointerLock?.();
    });
    window.addEventListener('keydown',e=>{if(e.code==='KeyF')this.toggleLamp();});
  }
  attach(){ this.scene.activeCamera=this.camera; }
  toggleLamp(){
    this.lampOn=!this.lampOn;this.cave.headlamp.setEnabled(this.lampOn);
    document.getElementById('lamp-state').textContent=this.lampOn?'ON':'OFF';
    document.querySelector('.lamp').style.opacity=this.lampOn?'1':'.25';
  }
}
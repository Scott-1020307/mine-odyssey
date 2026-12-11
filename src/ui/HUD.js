export class HUD {
  constructor(player){this.player=player;this.mining=null;}
  setMining(mining){this.mining=mining;}
  attach(){
    const lamp=document.getElementById('lamp-button');
    const mine=document.getElementById('mine-button');
    const pickup=document.getElementById('pickup-button');
    pickup.addEventListener('click',()=>{if(this.mining)this.mining.collectNearby();});
    lamp.addEventListener('click',()=>this.player.toggleLamp());
    // Long-press / tap collection action is exposed as a separate control on mobile.
    mine.addEventListener('contextmenu',e=>e.preventDefault());
    
    const canvas=this.player.game.canvas;
    const mobile=('ontouchstart' in window)||navigator.maxTouchPoints>0;
    if(!mobile)return;
    const move=document.getElementById('move-pad'), knob=move.querySelector('.pad-knob');
    let moveId=null, origin=null, moveVec={x:0,y:0};
    const reset=()=>{knob.style.transform='translate(0,0)';moveVec={x:0,y:0};};
    move.addEventListener('pointerdown',e=>{moveId=e.pointerId;origin={x:e.clientX,y:e.clientY};move.setPointerCapture(moveId);});
    move.addEventListener('pointermove',e=>{
      if(e.pointerId!==moveId)return;
      const dx=e.clientX-origin.x,dy=e.clientY-origin.y,len=Math.hypot(dx,dy),scale=Math.min(1,48/(len||1));
      const x=dx*scale,y=dy*scale;knob.style.transform=`translate(${x}px,${y}px)`;
      moveVec={x:x/48,y:y/48};
    });
    move.addEventListener('pointerup',e=>{if(e.pointerId===moveId){moveId=null;reset();}});
    move.addEventListener('pointercancel',()=>{moveId=null;reset();});
    const look=document.getElementById('look-pad');let lookId=null,last=null;
    look.addEventListener('pointerdown',e=>{lookId=e.pointerId;last={x:e.clientX,y:e.clientY};look.setPointerCapture(lookId);});
    look.addEventListener('pointermove',e=>{
      if(e.pointerId!==lookId)return;
      const dx=e.clientX-last.x,dy=e.clientY-last.y;last={x:e.clientX,y:e.clientY};
      this.player.camera.rotation.y+=dx*.0042;this.player.camera.rotation.x+=dy*.0032;
      this.player.camera.rotation.x=Math.max(-1.15,Math.min(1.15,this.player.camera.rotation.x));
    });
    look.addEventListener('pointerup',()=>{lookId=null;});
    look.addEventListener('pointercancel',()=>{lookId=null;});
    const update=()=>{
      const cam=this.player.camera,forward=cam.getDirection({x:0,y:0,z:1}),right=cam.getDirection({x:1,y:0,z:0});
      forward.y=0;right.y=0;forward.normalize();right.normalize();
      const v=forward.scale(-moveVec.y*.095).add(right.scale(moveVec.x*.095));
      cam.cameraDirection.addInPlace(v);
      requestAnimationFrame(update);
    };update();
  }
}
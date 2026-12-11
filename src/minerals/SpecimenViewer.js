import { Engine, Scene, ArcRotateCamera, Vector3, HemisphericLight, PointLight, Color3, PBRMaterial } from '@babylonjs/core';
import { createCrystalPrism } from './CrystalGeometry.js';

export class SpecimenViewer {
  constructor() { this.engine=null;this.scene=null; }
  open() {
    const host=document.getElementById('specimen-canvas');
    host.innerHTML='';
    const canvas=document.createElement('canvas');canvas.style.width='100%';canvas.style.height='100%';canvas.style.touchAction='none';host.appendChild(canvas);
    this.engine=new Engine(canvas,true,{preserveDrawingBuffer:false,stencil:true,adaptToDeviceRatio:true});
    this.scene=new Scene(this.engine);this.scene.clearColor=new Color3(.035,.04,.055);
    const camera=new ArcRotateCamera('specimen orbit',-Math.PI/2,Math.PI/2.25,3.2,Vector3.Zero(),this.scene);
    camera.attachControl(canvas,true);camera.lowerRadiusLimit=1.6;camera.upperRadiusLimit=5.5;camera.wheelPrecision=45;
    const hemi=new HemisphericLight('specimen softbox',new Vector3(0,1,0),this.scene);hemi.intensity=.9;
    const key=new PointLight('specimen key light',new Vector3(2,2,-2),this.scene);key.intensity=1.2;key.diffuse=new Color3(.78,.7,1);
    const fill=new PointLight('specimen fill light',new Vector3(-2,0,2),this.scene);fill.intensity=.6;fill.diffuse=new Color3(.55,.65,1);
    const mat=new PBRMaterial('amethyst specimen material',this.scene);
    mat.albedoColor=new Color3(.38,.19,.63);mat.roughness=.19;mat.metallic=.02;mat.emissiveColor=new Color3(.035,.01,.065);
    // Cluster of crystal prisms and irregular quartz points.
    for(let i=0;i<9;i++){
      const h=.55+(i%4)*.22;
      const crystal=createCrystalPrism(this.scene,'amethyst specimen point '+i,{
        height:h,radius:.10+(i%3)*.018,rotation:i*.47,material:mat,isPickable:false
      });
      crystal.position=new Vector3(((i%3)-1)*.22,-.18+(i%2)*.05,((Math.floor(i/3))-1)*.18);
      crystal.rotation.z=(i-4)*.11;crystal.rotation.x=(i%3-1)*.12;
    }
    this.engine.runRenderLoop(()=>this.scene?.render());
    document.getElementById('specimen-viewer').classList.remove('hidden');
    this.resizeHandler=()=>this.engine?.resize();window.addEventListener('resize',this.resizeHandler);
  }
  close(){
    document.getElementById('specimen-viewer').classList.add('hidden');
    if(this.engine){this.engine.stopRenderLoop();this.scene.dispose();this.engine.dispose();this.engine=null;this.scene=null;}
    if(this.resizeHandler)window.removeEventListener('resize',this.resizeHandler);
  }
}
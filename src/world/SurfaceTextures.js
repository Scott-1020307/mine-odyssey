import { DynamicTexture, Texture } from '@babylonjs/core';

function hash(x, y, seed) {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return n - Math.floor(n);
}
function smooth(t) { return t * t * (3 - 2 * t); }
function valueNoise(x, y, scale, seed) {
  const px=x/scale, py=y/scale, ix=Math.floor(px), iy=Math.floor(py);
  const fx=smooth(px-ix), fy=smooth(py-iy);
  const a=hash(ix,iy,seed), b=hash(ix+1,iy,seed), c=hash(ix,iy+1,seed), d=hash(ix+1,iy+1,seed);
  return (a+(b-a)*fx)*(1-fy)+(c+(d-c)*fx)*fy;
}

export function createSurfaceTexture(scene, name, kind = 'rock') {
  const size = 512;
  const albedo = new DynamicTexture(name + ' albedo', { width: size, height: size }, scene, false);
  const bump = new DynamicTexture(name + ' height detail', { width: size, height: size }, scene, false);
  const a = albedo.getContext(), b = bump.getContext();
  const imageA = a.createImageData(size, size), imageB = b.createImageData(size, size);
  const heightField = new Float32Array(size * size);
  for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
    const i=y*size+x;
    const broad=valueNoise(x,y,96,11)*.48 + valueNoise(x,y,38,29)*.28 + valueNoise(x,y,12,53)*.17 + valueNoise(x,y,4,91)*.07;
    const grain=valueNoise(x,y,2,117)-.5;
    let h= broad;
    if(kind==='rock') {
      const strata=Math.sin(y*.026 + valueNoise(x,y,65,7)*2.2 + Math.sin(x*.009)*1.4);
      const fissure=Math.pow(Math.max(0,1-Math.abs(valueNoise(x,y,20,41)-.5)*5),8);
      h += strata*.08 + grain*.07 - fissure*.035;
    } else if(kind==='wood') {
      h += Math.sin(y*.035 + valueNoise(x,y,70,13)*1.8)*.11 + grain*.025;
    } else if(kind==='metal') {
      h += Math.sin(x*.014 + valueNoise(x,y,45,17)*.4)*.025 + grain*.015;
    } else {
      h += grain*.045;
    }
    heightField[i]=h;
  }
  for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
    const i=y*size+x, p=i*4;
    const h=heightField[i], variation=Math.max(0,Math.min(255,132+h*88));
    let r=variation,g=variation,bl=variation;
    if(kind==='rock'){r=variation*.78;g=variation*.84;bl=variation*.86;}
    else if(kind==='wood'){r=variation*1.13;g=variation*.79;bl=variation*.54;}
    else if(kind==='metal'){r=variation*.88;g=variation*.93;bl=variation;}
    else {r=variation*.76;g=variation*.82;bl=variation*.78;}
    imageA.data[p]=Math.max(0,Math.min(255,r));
    imageA.data[p+1]=Math.max(0,Math.min(255,g));
    imageA.data[p+2]=Math.max(0,Math.min(255,bl)); imageA.data[p+3]=255;
    const left=heightField[y*size+Math.max(0,x-1)], right=heightField[y*size+Math.min(size-1,x+1)];
    const up=heightField[Math.max(0,y-1)*size+x], down=heightField[Math.min(size-1,y+1)*size+x];
    const normal=128+(right-left+down-up)*210;
    imageB.data[p]=Math.max(0,Math.min(255,normal));
    imageB.data[p+1]=Math.max(0,Math.min(255,normal));
    imageB.data[p+2]=Math.max(0,Math.min(255,normal)); imageB.data[p+3]=255;
  }
  a.putImageData(imageA,0,0); b.putImageData(imageB,0,0);
  for(const t of [albedo,bump]){
    t.wrapU=Texture.WRAP_ADDRESSMODE; t.wrapV=Texture.WRAP_ADDRESSMODE;
    t.uScale=kind==='rock'?1.35:1.8; t.vScale=kind==='rock'?2.2:1.8;
    t.updateSamplingMode(Texture.TRILINEAR_SAMPLINGMODE);
  }
  albedo.update(false); bump.update(false);
  return {albedo,bump};
}
/**
 * Fine natural crystal skin: cloudy mineral zoning, tiny dust deposits,
 * shallow scratches and a spatially varied roughness map. The base tint
 * remains in the PBR material so the same surface can serve several minerals.
 */
export function createCrystalSurfaceTextures(scene, name = 'natural crystal skin') {
  const size=512;
  const albedo=new DynamicTexture(name+' albedo',{width:size,height:size},scene,false);
  const roughness=new DynamicTexture(name+' roughness',{width:size,height:size},scene,false);
  const bump=new DynamicTexture(name+' micro relief',{width:size,height:size},scene,false);
  const ac=albedo.getContext(), rc=roughness.getContext(), bc=bump.getContext();
  const ai=ac.createImageData(size,size), ri=rc.createImageData(size,size), bi=bc.createImageData(size,size);
  const field=new Float32Array(size*size);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=y*size+x;
    const cloud=valueNoise(x,y,112,31)*.48+valueNoise(x,y,42,47)*.32+valueNoise(x,y,13,71)*.20;
    const zoning=Math.sin(y*.021+valueNoise(x,y,55,17)*1.7)*.035;
    const scratch=Math.pow(Math.max(0,1-Math.abs(valueNoise(x,y,7,91)-.5)*8),12);
    const dust=valueNoise(x,y,3,131)>.78?1:0;
    field[i]=cloud+zoning-scratch*.055;
    const p=i*4;
    const cloudy= Math.max(.58,Math.min(1.0,.84+field[i]*.18));
    const deposit=dust && hash(x,y,151)>.62 ? .72 : 1;
    const tone=cloudy*deposit;
    ai.data[p]=Math.round(255*tone);
    ai.data[p+1]=Math.round(255*tone);
    ai.data[p+2]=Math.round(255*tone);
    ai.data[p+3]=255;
    const rough=Math.max(0,Math.min(255,58+field[i]*65+(deposit<1?105:0)));
    ri.data[p]=rough;ri.data[p+1]=rough;ri.data[p+2]=rough;ri.data[p+3]=255;
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=y*size+x,p=i*4;
    const l=field[y*size+Math.max(0,x-1)],r=field[y*size+Math.min(size-1,x+1)];
    const u=field[Math.max(0,y-1)*size+x],d=field[Math.min(size-1,y+1)*size+x];
    const n=Math.max(0,Math.min(255,128+(r-l+d-u)*2500));
    bi.data[p]=128;bi.data[p+1]=n;bi.data[p+2]=128;bi.data[p+3]=255;
  }
  ac.putImageData(ai,0,0);rc.putImageData(ri,0,0);bc.putImageData(bi,0,0);
  for(const t of [albedo,roughness,bump]){
    t.wrapU=Texture.WRAP_ADDRESSMODE;t.wrapV=Texture.WRAP_ADDRESSMODE;
    t.updateSamplingMode(Texture.TRILINEAR_SAMPLINGMODE);
  }
  albedo.update(false);roughness.update(false);bump.update(false);
  return {albedo,roughness,bump};
}

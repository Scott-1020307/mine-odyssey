import { DynamicTexture, Texture } from '@babylonjs/core';

export function createSurfaceTexture(scene, name, kind = 'rock') {
  const size = 256;
  const albedo = new DynamicTexture(name + ' albedo', { width: size, height: size }, scene, false);
  const bump = new DynamicTexture(name + ' normal-height', { width: size, height: size }, scene, false);
  const a = albedo.getContext(), b = bump.getContext();
  const imageA = a.createImageData(size, size), imageB = b.createImageData(size, size);
  let seed = 9176;
  const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const grain = new Float32Array(size * size);
  for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
    const i=y*size+x;
    const broad = Math.sin(x*.045 + Math.sin(y*.027)*2.1) * 7 + Math.cos(y*.061 + x*.018) * 5;
    const fine = (random()-.5) * (kind==='fabric' ? 25 : 32);
    let v=128+broad+fine;
    if (kind==='rock') {
      const vein=Math.pow(Math.max(0,Math.sin(x*.11+y*.037+Math.sin(y*.08)*2)),18);
      v -= vein*26;
    } else if (kind==='wood') {
      v += Math.sin(y*.22 + Math.sin(x*.035)*2)*18;
    } else if (kind==='metal') {
      v += Math.sin(x*.15)*4;
    } else {
      v += Math.sin(x*.38)*3;
    }
    grain[i]=v;
    const p=i*4;
    if (kind==='rock') {
      imageA.data[p]=v*.82; imageA.data[p+1]=v*.88; imageA.data[p+2]=v*.90;
    } else if (kind==='wood') {
      imageA.data[p]=v*1.12; imageA.data[p+1]=v*.82; imageA.data[p+2]=v*.58;
    } else if (kind==='metal') {
      imageA.data[p]=v*.92; imageA.data[p+1]=v*.96; imageA.data[p+2]=v;
    } else {
      imageA.data[p]=v*.78; imageA.data[p+1]=v*.84; imageA.data[p+2]=v*.80;
    }
    imageA.data[p+3]=255;
    const h=Math.max(0,Math.min(255,v));
    imageB.data[p]=h; imageB.data[p+1]=h; imageB.data[p+2]=h; imageB.data[p+3]=255;
  }
  a.putImageData(imageA,0,0); b.putImageData(imageB,0,0);
  for (const t of [albedo,bump]) {
    t.wrapU=Texture.WRAP_ADDRESSMODE; t.wrapV=Texture.WRAP_ADDRESSMODE;
    t.uScale=kind==='rock'?3:2; t.vScale=kind==='rock'?5:2;
    t.updateSamplingMode(Texture.TRILINEAR_SAMPLINGMODE);
  }
  albedo.update(false); bump.update(false);
  return { albedo, bump };
}

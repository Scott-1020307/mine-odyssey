import { Mesh, VertexData, Vector3 } from '@babylonjs/core';

export function createCrystalPrism(scene, name, options={}) {
  const height=options.height ?? 0.7;
  const radius=options.radius ?? 0.09;
  const sides=options.sides ?? 6;
  const rotation=options.rotation ?? 0;
  const mesh=new Mesh(name,scene);
  const positions=[],normals=[],uvs=[],indices=[];
  const bottom=[],shoulder=[];
  const yBottom=-height*.5, yShoulder=height*.22, yTip=height*.5;
  for(let i=0;i<sides;i++){
    const a=rotation+(Math.PI*2*i/sides);
    bottom.push(new Vector3(Math.cos(a)*radius,yBottom,Math.sin(a)*radius));
    shoulder.push(new Vector3(Math.cos(a)*radius*.94,yShoulder,Math.sin(a)*radius*.94));
  }
  const tip=new Vector3(0,yTip,0);
  const pushTriangle=(a,b,c)=>{
    let normal=Vector3.Cross(b.subtract(a),c.subtract(a)).normalize();
    const centroid=a.add(b).add(c).scale(1/3);
    // Orient each flat face away from the crystal center (including the bottom cap).
    if(Vector3.Dot(normal,centroid)<0){
      const swap=b;b=c;c=swap;
      normal=Vector3.Cross(b.subtract(a),c.subtract(a)).normalize();
    }
    const n=normal;
    const start=positions.length/3;
    for(const v of [a,b,c]){
      positions.push(v.x,v.y,v.z);
      normals.push(n.x,n.y,n.z);
      uvs.push((v.x/radius+1)*.5,(v.y/height)+.5);
    }
    indices.push(start,start+1,start+2);
  };
  // Six broad prism faces.
  for(let i=0;i<sides;i++){
    const j=(i+1)%sides;
    pushTriangle(bottom[i],bottom[j],shoulder[j]);
    pushTriangle(bottom[i],shoulder[j],shoulder[i]);
    pushTriangle(shoulder[i],shoulder[j],tip);
  }
  // Close the lower end with a small faceted base.
  const center=new Vector3(0,yBottom,0);
  for(let i=0;i<sides;i++)pushTriangle(center,bottom[(i+1)%sides],bottom[i]);
  const vd=new VertexData();
  vd.positions=positions;vd.normals=normals;vd.uvs=uvs;vd.indices=indices;
  vd.applyToMesh(mesh);
  mesh.material=options.material ?? null;
  mesh.isPickable=options.isPickable ?? true;
  return mesh;
}

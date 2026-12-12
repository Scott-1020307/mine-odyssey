import { Mesh, VertexData, Vector3, Color4 } from '@babylonjs/core';

/**
 * Natural growth crystal: subtly irregular prism, multiple growth zones,
 * offset facets and vertex tinting. It intentionally avoids the perfect
 * identical game-pickup diamond silhouette.
 */
export function createCrystalPrism(scene, name, options = {}) {
  const height = options.height ?? 0.7;
  const radius = options.radius ?? 0.09;
  const sides = options.sides ?? 6;
  const rotation = options.rotation ?? 0;
  const seed = options.seed ?? 1;
  const mesh = new Mesh(name, scene);
  const positions = [], normals = [], uvs = [], colors = [], indices = [];
  const rings = [
    { y: -0.50, r: 0.78 },
    { y: -0.24, r: 1.00 },
    { y: 0.18, r: 0.94 },
    { y: 0.34, r: 0.76 }
  ];
  const ringVertices = rings.map((ring, ri) => {
    const row = [];
    for (let i = 0; i < sides; i++) {
      const a = rotation + Math.PI * 2 * i / sides + Math.sin(seed * 2.1 + ri * .7) * .035;
      const wobble = 1 + Math.sin(seed * 7.13 + i * 4.17 + ri * 2.3) * .075
        + Math.cos(seed * 2.7 + i * 1.9) * .035;
      row.push(new Vector3(
        Math.cos(a) * radius * ring.r * wobble + Math.sin(seed + ri) * radius * .08,
        height * ring.y + (ri === 1 ? Math.sin(seed + i) * height * .018 : 0),
        Math.sin(a) * radius * ring.r * wobble + Math.cos(seed * .7 + ri) * radius * .07
      ));
    }
    return row;
  });
  const tip = new Vector3(
    Math.sin(seed * 1.3) * radius * .13,
    height * (.47 + (seed % 3) * .008),
    Math.cos(seed * 1.7) * radius * .12
  );
  const base = new Vector3(0, -height * .5, 0);
  const baseColor = options.tint || [0.78, 0.76, 0.84];
  const addFace = (a, b, c, facet = 0) => {
    let n = Vector3.Cross(b.subtract(a), c.subtract(a)).normalize();
    const center = a.add(b).add(c).scale(1 / 3);
    if (Vector3.Dot(n, center) < 0) {
      [b, c] = [c, b];
      n = Vector3.Cross(b.subtract(a), c.subtract(a)).normalize();
    }
    const facetTone = 0.84 + ((facet * 17 + seed * 11) % 9) * .025;
    const start = positions.length / 3;
    for (const v of [a, b, c]) {
      positions.push(v.x, v.y, v.z);
      normals.push(n.x, n.y, n.z);
      uvs.push(.5 + v.x / (radius * 2), .5 + v.y / height);
      colors.push(
        Math.min(1, baseColor[0] * facetTone),
        Math.min(1, baseColor[1] * facetTone),
        Math.min(1, baseColor[2] * facetTone),
        1
      );
    }
    indices.push(start, start + 1, start + 2);
  };
  for (let r = 0; r < ringVertices.length - 1; r++) {
    const lower = ringVertices[r], upper = ringVertices[r + 1];
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      // Break each side into two slightly different facets.
      addFace(lower[i], lower[j], upper[j], r * sides + i);
      addFace(lower[i], upper[j], upper[i], r * sides + i + 3);
    }
  }
  const topRing = ringVertices[ringVertices.length - 1];
  for (let i = 0; i < sides; i++) addFace(topRing[i], topRing[(i + 1) % sides], tip, 31 + i);
  const bottomRing = ringVertices[0];
  for (let i = 0; i < sides; i++) addFace(base, bottomRing[(i + 1) % sides], bottomRing[i], 47 + i);

  const vd = new VertexData();
  vd.positions = positions; vd.normals = normals; vd.uvs = uvs; vd.colors = colors; vd.indices = indices;
  vd.applyToMesh(mesh);
  mesh.material = options.material ?? null;
  mesh.isPickable = options.isPickable ?? true;
  mesh.metadata = { ...(mesh.metadata || {}), crystalSeed: seed, naturalGrowth: true };
  return mesh;
}

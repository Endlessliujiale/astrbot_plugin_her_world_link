import * as THREE from "three";

export const TOWN = { size: 56, half: 28 };

export const C = {
  ink: "#2b2630",
  road: "#4b4c54",
  roadDark: "#3e3f47",
  sidewalk: "#c9c0b0",
  sidewalkEdge: "#a79d8d",
  grass: "#8fa06f",
  grassDeep: "#7a8c5f",
  soil: "#9a8468",
  stone: "#a9a396",
  stoneDark: "#8b857a",
  wood: "#9b7653",
  woodDark: "#6f5238",
  cream: "#f7efe2",
  creamDeep: "#e9dcc8",
  navy: "#3c4a66",
  indigo: "#343a52",
  red: "#c1605a",
  vermilion: "#c9503f",
  sakura: "#f2c4cd",
  sakuraDeep: "#e39cae",
  sakuraPale: "#f9e0e3",
  leaf: "#6f8f63",
  leafDeep: "#55704f",
  water: "#3f7f8c",
  glass: "#a8dbe8",
  warm: "#ffd49a",
  brass: "#c8a468",
};

export const gradientMap = (() => {
  const data = new Uint8Array([72, 140, 205, 255]);
  const texture = new THREE.DataTexture(data, data.length, 1, THREE.RedFormat);
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
})();

const plainToonCache = new Map();

export function toon(color, opts = {}) {
  if (Object.keys(opts).length === 0) {
    let material = plainToonCache.get(color);
    if (!material) {
      material = new THREE.MeshToonMaterial({ color, gradientMap });
      plainToonCache.set(color, material);
    }
    return material;
  }
  const { flatShading, ...rest } = opts;
  return new THREE.MeshToonMaterial({ color, gradientMap, ...rest });
}

export function standard(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.68, metalness: 0.02, ...opts });
}

export function glow(color, intensity = 1) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: new THREE.Color(color),
    emissiveIntensity: intensity,
    roughness: 0.42,
    metalness: 0.02,
  });
}

export function glass(opacity = 0.22, color = C.glass) {
  return new THREE.MeshStandardMaterial({
    color,
    transparent: true,
    opacity,
    roughness: 0.08,
    metalness: 0.18,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
}

export function addOutline(mesh, color = C.ink, opacity = 0.44) {
  if (!mesh.parent) return null;
  const line = new THREE.LineSegments(
    new THREE.EdgesGeometry(mesh.geometry, 26),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity })
  );
  line.position.copy(mesh.position);
  line.rotation.copy(mesh.rotation);
  line.scale.copy(mesh.scale);
  line.userData.outline = true;
  mesh.parent.add(line);
  return line;
}

export function box(parent, w, h, d, color, x, y, z, opts = {}) {
  const material = opts.material || toon(color, opts.matOpts || {});
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow =
    opts.castShadow !== undefined ? opts.castShadow : w * h * d > 0.35;
  mesh.receiveShadow = true;
  if (opts.rotation) mesh.rotation.set(opts.rotation[0] || 0, opts.rotation[1] || 0, opts.rotation[2] || 0);
  parent.add(mesh);
  const wantOutline = opts.outline === undefined ? w * h * d > 0.22 : Boolean(opts.outline);
  if (wantOutline) {
    addOutline(mesh, opts.outlineColor || C.ink, opts.outlineOpacity ?? 0.4);
  }
  return mesh;
}

export function cyl(parent, rt, rb, h, color, x, y, z, opts = {}) {
  const { segments = 12, outline = false, rotation, ...matOpts } = opts;
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(rt, rb, h, segments),
    opts.material || toon(color, matOpts)
  );
  mesh.position.set(x, y, z);
  if (rotation) mesh.rotation.set(rotation[0] || 0, rotation[1] || 0, rotation[2] || 0);
  mesh.castShadow =
    opts.castShadow !== undefined ? opts.castShadow : Math.max(rt, rb) * 2 * h > 0.35;
  mesh.receiveShadow = true;
  parent.add(mesh);
  if (outline) addOutline(mesh, opts.outlineColor || C.ink, 0.42);
  return mesh;
}

export function sphere(parent, r, color, x, y, z, opts = {}) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(r, opts.segments || 12, opts.rings || 10),
    opts.material || toon(color, opts.matOpts || {})
  );
  mesh.position.set(x, y, z);
  mesh.castShadow =
    opts.castShadow !== undefined ? opts.castShadow : r > 0.2;
  mesh.receiveShadow = true;
  if (opts.scale) mesh.scale.set(opts.scale[0], opts.scale[1], opts.scale[2]);
  parent.add(mesh);
  if (opts.outline) addOutline(mesh);
  return mesh;
}

export function plane(parent, w, d, color, x, z, y = 0.02, opts = {}) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d, opts.segX || 1, opts.segY || 1),
    opts.material || toon(color, { side: THREE.DoubleSide, ...(opts.matOpts || {}) })
  );
  mesh.rotation.x = -Math.PI / 2;
  if (opts.rotationZ) mesh.rotation.z = opts.rotationZ;
  mesh.position.set(x, y, z);
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function wall(parent, w, h, color, x, y, z, rotationY = 0, opts = {}) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    opts.material || toon(color, { side: THREE.DoubleSide, ...(opts.matOpts || {}) })
  );
  mesh.position.set(x, y, z);
  mesh.rotation.y = rotationY;
  parent.add(mesh);
  return mesh;
}

export function canvasTexture(w, h, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  draw(ctx, w, h);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function signTexture(text, sub = "", bg = C.cream, fg = C.navy) {
  return canvasTexture(512, 160, (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(52, 67, 94, 0.24)";
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = fg;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "700 62px 'Microsoft YaHei', 'PingFang SC', sans-serif";
    ctx.fillText(text, w / 2, sub ? 64 : 82);
    if (sub) {
      ctx.font = "600 24px 'Microsoft YaHei', 'PingFang SC', sans-serif";
      ctx.globalAlpha = 0.72;
      ctx.fillText(sub, w / 2, 122);
      ctx.globalAlpha = 1;
    }
  });
}

export function addSign(parent, text, sub, x, y, z, w, h, rotationY = 0, bg = C.cream, fg = C.navy) {
  const material = new THREE.MeshBasicMaterial({
    map: signTexture(text, sub, bg, fg),
    transparent: true,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  mesh.position.set(x, y, z);
  mesh.rotation.y = rotationY;
  parent.add(mesh);
  return mesh;
}

export function addLightbox(parent, text, sub, x, y, z, w, h, color = C.warm, refs = null) {
  const back = box(parent, w + 0.18, h + 0.18, 0.14, "#f6ead2", x, y, z - 0.03, {
    outline: false,
    matOpts: { emissive: new THREE.Color(color), emissiveIntensity: 0.4 },
  });
  const signMesh = addSign(parent, text, sub, x, y, z + 0.07, w, h);
  if (refs && refs.signMats) refs.signMats.push(back.material);
  return signMesh;
}

export function makeRNG(seed = 1) {
  let state = (seed >>> 0) || 1;
  return function rng() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
}

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length) % list.length];
}

export function range(rng, min, max) {
  return min + (max - min) * rng();
}

export function label(object, name, kind = "prop", extra = {}) {
  object.userData.label = name;
  object.userData.kind = kind;
  Object.assign(object.userData, extra);
  return object;
}

export function markInteractive(object, data) {
  object.userData.interactive = true;
  Object.assign(object.userData, data);
  return object;
}

export const windowTexture = (warm = true) =>
  canvasTexture(128, 128, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    if (warm) {
      grad.addColorStop(0, "#ffe6bb");
      grad.addColorStop(1, "#f2b87f");
    } else {
      grad.addColorStop(0, "#cfe6ee");
      grad.addColorStop(1, "#8fb6c6");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(120, 90, 70, 0.24)";
    for (let i = 0; i < 3; i += 1) {
      ctx.fillRect(10, 26 + i * 34, w - 20, 5);
    }
  });

export function tint(material, color, intensity = 1) {
  if (material && material.emissive) {
    material.emissive.set(color);
    material.emissiveIntensity = intensity;
  }
  return material;
}

export function disposeTree(root) {
  root.traverse((child) => {
    if (child.geometry) child.geometry.dispose();
    if (child.material) {
      const materials = Array.isArray(child.material) ? child.material : [child.material];
      materials.forEach((mat) => {
        if (mat.map) mat.map.dispose();
        mat.dispose();
      });
    }
  });
}

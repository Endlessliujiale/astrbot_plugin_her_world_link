import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const SIZE = 32;
const ORTHO_HEIGHT = 1500;

const C = {
  base: "#23222b",
  baseTop: "#403b48",
  trim: "#c7a66b",
  road: "#444650",
  sidewalk: "#b9b0a2",
  parking: "#4c4d55",
  sand: "#e6cfa8",
  wetSand: "#c9a97f",
  sea: "#2e6c84",
  foam: "#f7f2e6",
  cream: "#f7efe2",
  store: "#f3ead8",
  mint: "#9fcbb5",
  peach: "#f3a68b",
  navy: "#34435e",
  red: "#c85f55",
  wood: "#9b7653",
  glass: "#a8dbe8",
  warm: "#ffd49a",
};

const gradientMap = (() => {
  const data = new Uint8Array([80, 140, 205, 255]);
  const texture = new THREE.DataTexture(data, data.length, 1, THREE.RedFormat);
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
})();

const animated = {
  doorLeft: null,
  doorRight: null,
  doorGlow: null,
  fan: null,
  signMats: [],
  puddleMats: [],
  fogPlanes: [],
  beam: null,
  trafficMats: [],
  drip: null,
  ripples: [],
  posters: [],
  palms: [],
  chime: null,
  foamLines: [],
  waterUniforms: null,
  lighthouseLight: null,
};

function toon(color, opts = {}) {
  return new THREE.MeshToonMaterial({
    color,
    gradientMap,
    ...opts,
  });
}

function glowMat(color, intensity = 1) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: new THREE.Color(color),
    emissiveIntensity: intensity,
    roughness: 0.45,
    metalness: 0.02,
  });
}

function glassMat(opacity = 0.22) {
  return new THREE.MeshStandardMaterial({
    color: C.glass,
    transparent: true,
    opacity,
    roughness: 0.08,
    metalness: 0.16,
    side: THREE.DoubleSide,
  });
}

function addOutline(mesh, color = "#2b2630") {
  const line = new THREE.LineSegments(
    new THREE.EdgesGeometry(mesh.geometry, 28),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.55 })
  );
  line.position.copy(mesh.position);
  line.rotation.copy(mesh.rotation);
  line.scale.copy(mesh.scale);
  mesh.parent.add(line);
  return line;
}

function box(parent, w, h, d, color, x, y, z, opts = {}) {
  const material = opts.material || toon(color, opts.matOpts || {});
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = opts.castShadow !== false;
  mesh.receiveShadow = true;
  parent.add(mesh);
  if (opts.outline !== false && w * h * d > 0.08) addOutline(mesh);
  return mesh;
}

function cylinder(parent, rt, rb, h, color, x, y, z, opts = {}) {
  const { segments = 12, outline = false, ...matOpts } = opts;
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(rt, rb, h, segments),
    opts.material || toon(color, matOpts)
  );
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  if (outline) addOutline(mesh);
  return mesh;
}

function plane(parent, w, d, color, x, z, y = 0.02, opts = {}) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    opts.material || toon(color, { side: THREE.DoubleSide, ...(opts.matOpts || {}) })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y, z);
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function makeTextTexture(text, sub = "", bg = C.cream, fg = C.navy) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = "rgba(52, 67, 94, 0.28)";
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 152);
  ctx.fillStyle = fg;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "700 64px 'Microsoft YaHei', 'PingFang SC', sans-serif";
  ctx.fillText(text, 256, sub ? 66 : 82);
  if (sub) {
    ctx.font = "600 25px 'Microsoft YaHei', 'PingFang SC', sans-serif";
    ctx.globalAlpha = 0.75;
    ctx.fillText(sub, 256, 122);
    ctx.globalAlpha = 1;
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function addSign(parent, text, sub, x, y, z, w, h, rotationY = 0, bg = C.cream, fg = C.navy) {
  const material = new THREE.MeshBasicMaterial({
    map: makeTextTexture(text, sub, bg, fg),
    transparent: true,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  mesh.position.set(x, y, z);
  mesh.rotation.y = rotationY;
  parent.add(mesh);
  return mesh;
}

function addLightbox(parent, text, sub, x, y, z, w, h, color = C.warm) {
  const back = box(parent, w + 0.18, h + 0.18, 0.16, "#f6ead2", x, y, z - 0.02, {
    outline: false,
    matOpts: { emissive: new THREE.Color(color), emissiveIntensity: 0.42 },
  });
  const signMesh = addSign(parent, text, sub, x, y, z + 0.08, w, h);
  animated.signMats.push(back.material);
  return signMesh;
}

function addPalm(parent, x, z, scale = 1) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  cylinder(group, 0.12, 0.18, 2.8 * scale, "#8a6a4a", 0, 1.4 * scale, 0, {
    outline: true,
  });
  for (let i = 0; i < 6; i += 1) {
    const angle = (i / 6) * Math.PI * 2;
    const leaf = new THREE.Mesh(
      new THREE.ConeGeometry(0.55 * scale, 2.0 * scale, 4),
      toon(i % 2 ? "#5f8a63" : "#78a06b")
    );
    leaf.position.set(Math.cos(angle) * 0.25 * scale, 2.75 * scale, Math.sin(angle) * 0.25 * scale);
    leaf.rotation.z = Math.PI / 2.4;
    leaf.rotation.y = -angle;
    leaf.castShadow = true;
    group.add(leaf);
  }
  parent.add(group);
  animated.palms.push(group);
  return group;
}

function addLamp(parent, x, z, height = 3.1) {
  cylinder(parent, 0.07, 0.1, height, "#4d4a51", x, height / 2, z, { outline: true });
  box(parent, 0.7, 0.08, 0.08, "#4d4a51", x + 0.3, height - 0.08, z);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), glowMat("#ffd49a", 1.4));
  bulb.position.set(x + 0.58, height - 0.22, z);
  parent.add(bulb);
  return bulb;
}

function addPowerPole(parent, x, z, height = 5.0) {
  cylinder(parent, 0.1, 0.14, height, "#6b6258", x, height / 2, z, { outline: true });
  box(parent, 1.1, 0.08, 0.08, "#5a5147", x, height - 0.45, z);
  box(parent, 0.8, 0.07, 0.07, "#5a5147", x, height - 0.15, z);
}

function addBicycle(parent, x, z, rotationY = 0) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;
  for (const dx of [-0.55, 0.55]) {
    const wheel = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.035, 6, 18),
      toon("#34343a")
    );
    wheel.position.set(dx, 0.36, 0);
    wheel.rotation.y = Math.PI / 2;
    wheel.castShadow = true;
    group.add(wheel);
  }
  box(group, 0.9, 0.05, 0.05, "#7c8f93", 0, 0.48, 0, { outline: false });
  box(group, 0.05, 0.42, 0.05, "#7c8f93", 0.1, 0.56, 0, { outline: false });
  box(group, 0.38, 0.28, 0.32, "#d8c7a5", -0.55, 0.72, 0, { outline: false });
  box(group, 0.26, 0.06, 0.1, "#4a3a30", 0.5, 0.7, 0, { outline: false });
  parent.add(group);
  return group;
}

function addVendingMachine(parent, x, z) {
  box(parent, 1.1, 1.9, 0.72, "#e8e2d4", x, 0.95, z, { outline: true });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.55), glowMat("#d9f0ef", 0.55));
  front.position.set(x, 1.0, z + 0.37);
  parent.add(front);
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      const colors = ["#d46a5f", "#e0bd58", "#6ea86e", "#6f8fc4"];
      box(
        parent,
        0.16,
        0.26,
        0.04,
        colors[(row + col) % colors.length],
        x - 0.33 + col * 0.22,
        1.5 - row * 0.38,
        z + 0.4,
        { outline: false }
      );
    }
  }
  addSign(parent, "つめたい", "", x, 1.78, z + 0.39, 0.8, 0.22, 0, "#2d5d7a", "#f7efe2");
}

function addShelf(parent, x, z, width = 6.4) {
  box(parent, width, 0.08, 0.62, "#d7d2c6", x, 0.45, z, { outline: false });
  box(parent, width, 0.08, 0.62, "#d7d2c6", x, 0.9, z, { outline: false });
  box(parent, width, 0.08, 0.62, "#d7d2c6", x, 1.35, z, { outline: false });
  box(parent, width, 0.08, 0.62, "#d7d2c6", x, 1.8, z, { outline: false });
  for (let level = 0; level < 4; level += 1) {
    const count = Math.floor(width / 0.42);
    for (let i = 0; i < count; i += 1) {
      const colors = ["#d46a5f", "#e0bd58", "#6ea86e", "#6f8fc4", "#d78fb4", "#e8d7b6"];
      box(
        parent,
        0.26,
        0.22,
        0.4,
        colors[(i + level) % colors.length],
        x - width / 2 + 0.25 + i * 0.42,
        0.63 + level * 0.45,
        z,
        { outline: false }
      );
    }
  }
}

function buildStore(group) {
  const store = new THREE.Group();
  group.add(store);

  plane(store, 13.2, 9.6, "#d8cdb8", 11.5, 8.3, 0.12);
  // 后墙与侧墙，正面玻璃，顶部留空以便看到店内
  box(store, 13.2, 3.25, 0.16, C.store, 11.5, 1.65, 3.55);
  box(store, 0.16, 3.25, 9.6, C.store, 4.95, 1.65, 8.3);
  box(store, 0.16, 3.25, 9.6, C.store, 18.05, 1.65, 8.3);
  box(store, 13.2, 0.18, 0.35, "#d6cbb8", 11.5, 3.28, 3.65);
  box(store, 0.35, 0.18, 9.6, "#d6cbb8", 5.05, 3.28, 8.3);
  box(store, 0.35, 0.18, 9.6, "#d6cbb8", 17.95, 3.28, 8.3);

  // 地面与店内灯
  for (const [x, z] of [[8.0, 6.2], [11.5, 6.2], [15.0, 6.2], [8.0, 10.5], [11.5, 10.5], [15.0, 10.5]]) {
    box(store, 3.6, 0.06, 0.18, "#fff4d8", x, 3.16, z, {
      outline: false,
      matOpts: { emissive: new THREE.Color("#ffe4b0"), emissiveIntensity: 1.1 },
    });
  }

  // 背面冷藏柜
  box(store, 9.2, 2.2, 0.55, "#e5edf0", 10.5, 1.1, 3.95);
  for (let i = 0; i < 6; i += 1) {
    const x = 6.4 + i * 1.45;
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 1.85), glassMat(0.28));
    pane.position.set(x, 1.1, 4.24);
    store.add(pane);
    for (let row = 0; row < 3; row += 1) {
      for (let col = 0; col < 3; col += 1) {
        const colors = ["#d46a5f", "#e0bd58", "#6ea86e", "#6f8fc4", "#d78fb4"];
        box(store, 0.17, 0.24, 0.12, colors[(row + col + i) % colors.length], x - 0.3 + col * 0.3, 0.55 + row * 0.42, 4.05, {
          outline: false,
        });
      }
    }
  }
  for (let i = 0; i < 3; i += 1) {
    const fog = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 1.5),
      new THREE.MeshBasicMaterial({
        color: "#eaf9ff",
        transparent: true,
        opacity: 0.12,
        depthWrite: false,
      })
    );
    fog.position.set(8.5 + i * 2.4, 1.0, 4.32);
    store.add(fog);
    animated.fogPlanes.push(fog);
  }

  // 货架
  addShelf(store, 9.8, 6.2, 6.8);
  addShelf(store, 9.8, 7.6, 6.8);
  addShelf(store, 9.8, 9.0, 6.8);

  // 收银台
  box(store, 3.4, 1.05, 0.8, "#e6ddcc", 7.0, 0.62, 11.25);
  box(store, 0.55, 0.32, 0.42, "#34343a", 6.3, 1.2, 11.25, { outline: false });
  box(store, 0.6, 0.42, 0.5, "#c85f55", 7.6, 1.25, 11.25, { outline: false });
  addSign(store, "レジ", "", 8.0, 1.3, 11.68, 0.7, 0.24, 0, "#f7efe2", C.navy);
  // 咖啡机
  box(store, 0.72, 0.9, 0.55, "#4e555a", 9.1, 1.1, 11.3, { outline: true });
  box(store, 0.34, 0.1, 0.22, "#22242a", 9.1, 0.75, 11.58, { outline: false });

  // 小风扇
  const fan = new THREE.Group();
  fan.position.set(10.1, 1.28, 11.25);
  const fanBlades = new THREE.Group();
  for (let i = 0; i < 4; i += 1) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.02, 0.08), toon("#d6e3e5"));
    blade.rotation.y = (i / 4) * Math.PI * 2;
    fanBlades.add(blade);
  }
  fan.add(fanBlades);
  store.add(fan);
  animated.fan = fanBlades;

  // 冰淇淋柜
  box(store, 2.5, 0.95, 1.0, "#eef3f3", 15.2, 0.5, 11.0);
  const iceGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.7), glassMat(0.3));
  iceGlass.position.set(15.2, 1.0, 11.52);
  store.add(iceGlass);
  for (let i = 0; i < 5; i += 1) {
    cylinder(store, 0.15, 0.15, 0.3, ["#e8a7b8", "#f2d18b", "#9fcbb5", "#e4b18b", "#f7efe2"][i], 14.4 + i * 0.38, 1.1, 11.0, {
      outline: false,
    });
  }

  // 杂志架
  for (let i = 0; i < 5; i += 1) {
    const magazine = box(store, 0.45, 0.6, 0.04, ["#f3a68b", "#9fcbb5", "#f2d18b", "#7fa4c9", "#e8a7b8"][i], 15.2 + i * 0.48, 0.75, 12.55, {
      outline: false,
    });
    magazine.rotation.x = -0.22;
  }

  // 夏日限定陈列
  box(store, 2.3, 0.55, 0.9, "#f4ead8", 15.3, 0.38, 9.8);
  box(store, 0.5, 0.42, 0.5, "#c85f55", 14.7, 0.86, 9.8, { outline: false });
  cylinder(store, 0.12, 0.12, 0.34, "#f2d18b", 15.4, 0.83, 9.8, { outline: false });
  const swimRing = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.08, 8, 16), toon("#f3a68b"));
  swimRing.rotation.x = Math.PI / 2;
  swimRing.position.set(16.2, 0.75, 9.8);
  store.add(swimRing);
  addSign(store, "夏祭り", "", 15.3, 1.35, 10.28, 1.4, 0.3, 0, "#f7efe2", C.red);

  // 后场门与储物柜
  box(store, 1.2, 2.0, 0.08, "#8f7b64", 5.2, 1.0, 8.6, { outline: true });
  box(store, 0.04, 0.08, 0.08, "#e8d7b6", 5.55, 1.0, 8.66, { outline: false });
  for (let i = 0; i < 3; i += 1) {
    box(store, 0.75, 1.8, 0.55, "#79848a", 11.0 + i * 0.85, 0.9, 3.95, { outline: true });
  }

  // 玻璃正面与门
  const glassFront = new THREE.Mesh(new THREE.PlaneGeometry(12.6, 2.8), glassMat(0.16));
  glassFront.position.set(11.5, 1.55, 13.0);
  store.add(glassFront);
  for (const x of [5.0, 7.2, 9.4, 11.6, 13.8, 16.0, 17.8]) {
    box(store, 0.08, 2.9, 0.12, "#5b5a58", x, 1.55, 13.05, { outline: false });
  }
  box(store, 13.0, 0.12, 0.14, "#5b5a58", 11.5, 2.9, 13.05, { outline: false });
  const doorLeft = box(store, 2.1, 2.55, 0.08, C.glass, 10.2, 1.4, 13.1, {
    outline: false,
    material: glassMat(0.26),
  });
  const doorRight = box(store, 2.1, 2.55, 0.08, C.glass, 12.3, 1.4, 13.1, {
    outline: false,
    material: glassMat(0.26),
  });
  animated.doorLeft = doorLeft;
  animated.doorRight = doorRight;
  animated.doorGlow = addSign(store, "いらっしゃいませ", "", 11.25, 2.3, 13.3, 3.2, 0.35);
  if (animated.doorGlow.material) {
    animated.doorGlow.material.transparent = true;
    animated.doorGlow.material.opacity = 0.9;
  }

  // 招牌、雨棚
  addLightbox(store, "潮風マート", "SHIOKAZE  ·  24H", 11.5, 3.65, 13.2, 8.6, 0.92);
  for (let i = 0; i < 7; i += 1) {
    const stripe = box(store, 1.85, 0.08, 1.4, i % 2 ? "#f7efe2" : C.mint, 5.6 + i * 1.86, 3.08, 13.75, {
      outline: false,
    });
    stripe.rotation.x = -0.12;
  }
  box(store, 13.4, 0.08, 0.08, "#8f8a80", 11.5, 3.18, 14.35);

  // 门口地垫与拖鞋
  plane(store, 2.6, 1.2, "#7f8f86", 11.25, 13.62, 0.15);
  box(store, 0.24, 0.06, 0.42, "#d9b08b", 10.6, 0.14, 13.65, { outline: false });
  box(store, 0.24, 0.06, 0.42, "#d9b08b", 10.95, 0.14, 13.7, { outline: false });

  return store;
}

function buildStoreProps(group) {
  const props = new THREE.Group();
  group.add(props);

  addVendingMachine(props, 17.1, 12.35);

  // 自行车、冲浪板、垃圾桶
  addBicycle(props, 15.2, 14.0, Math.PI / 2.2);
  const board = box(props, 0.5, 2.35, 0.09, "#eef3ee", 16.65, 1.15, 13.7, {
    outline: true,
    material: new THREE.MeshStandardMaterial({
      color: "#eef3ee",
      roughness: 0.18,
      metalness: 0.12,
    }),
  });
  board.rotation.z = 0.2;
  board.rotation.y = -0.25;
  const boardStripe = box(props, 0.12, 1.9, 0.1, C.mint, 16.7, 1.15, 13.75, {
    outline: false,
    material: new THREE.MeshStandardMaterial({ color: C.mint, roughness: 0.3 }),
  });
  boardStripe.rotation.z = 0.2;
  boardStripe.rotation.y = -0.25;

  for (const [x, color] of [[13.1, "#6f8fc4"], [13.75, "#d46a5f"], [14.4, "#9fcbb5"]]) {
    box(props, 0.55, 0.8, 0.55, color, x, 0.42, 13.6, { outline: true });
    box(props, 0.42, 0.08, 0.3, "#34343a", x, 0.85, 13.6, { outline: false });
  }

  // 公告栏
  box(props, 2.2, 1.35, 0.12, "#b28a61", 7.4, 1.45, 13.75, { outline: true });
  for (let i = 0; i < 4; i += 1) {
    const poster = new THREE.Mesh(
      new THREE.PlaneGeometry(0.48, 0.62),
      new THREE.MeshBasicMaterial({
        map: makeTextTexture(i % 2 ? "花火" : "夏祭", "", ["#f3a68b", "#f2d18b", "#9fcbb5", "#e8a7b8"][i], C.navy),
      })
    );
    poster.position.set(6.65 + (i % 2) * 0.62, 1.62 - Math.floor(i / 2) * 0.7, 13.83);
    props.add(poster);
    animated.posters.push(poster);
  }
  box(props, 0.08, 1.5, 0.08, "#6b6258", 6.4, 0.75, 13.75, { outline: false });
  box(props, 0.08, 1.5, 0.08, "#6b6258", 8.4, 0.75, 13.75, { outline: false });

  // 空调外机与冷凝水
  box(props, 1.2, 0.85, 0.72, "#d9d7cd", 18.55, 0.62, 8.2, { outline: true });
  const acFan = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 16), toon("#7d8588"));
  acFan.rotation.z = Math.PI / 2;
  acFan.position.set(18.94, 0.65, 8.2);
  props.add(acFan);
  const drip = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 6, 5),
    new THREE.MeshBasicMaterial({ color: "#bfe9f2", transparent: true, opacity: 0.85 })
  );
  drip.position.set(18.95, 0.25, 8.65);
  props.add(drip);
  animated.drip = drip;
  for (let i = 0; i < 3; i += 1) {
    const ripple = new THREE.Mesh(
      new THREE.RingGeometry(0.08, 0.11, 18),
      new THREE.MeshBasicMaterial({ color: "#cdebf1", transparent: true, opacity: 0.0, side: THREE.DoubleSide })
    );
    ripple.rotation.x = -Math.PI / 2;
    ripple.position.set(18.95, 0.08, 8.65);
    props.add(ripple);
    animated.ripples.push(ripple);
  }

  // 路灯、电线杆、电线
  addLamp(props, 19.2, 14.4, 3.4);
  for (let i = 0; i < 3; i += 1) {
    addPowerPole(props, 2.5 + i * 13.0, 13.9, 5.0);
  }
  for (let i = 0; i < 2; i += 1) {
    const points = [2.5, 15.5, 28.5].map((x) => new THREE.Vector3(x, 4.7, 13.9));
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const line = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color: "#2d2a31" }));
    line.position.y = i * 0.28;
    props.add(line);
  }

  // 路牌、护栏、斑马线、排水沟、水洼
  box(props, 0.08, 2.6, 0.08, "#6b6258", 20.2, 1.3, 14.6, { outline: false });
  addSign(props, "海へ →", "", 20.2, 2.55, 14.6, 1.7, 0.5, 0, "#6f8fc4", "#f7efe2");
  for (let i = 0; i < 9; i += 1) {
    box(props, 0.08, 0.7, 0.08, "#6b6258", 3.2 + i * 3.1, 0.35, 18.65, { outline: false });
  }
  box(props, 28.0, 0.1, 0.1, "#6b6258", 15.8, 0.7, 18.65, { outline: false });
  for (let i = 0; i < 6; i += 1) {
    box(props, 0.5, 0.02, 3.7, "#e8e4d8", 7.0 + i * 1.1, 0.13, 15.6, { outline: false });
  }
  box(props, 0.8, 0.03, 0.5, "#323238", 12.4, 0.14, 14.0, { outline: false });
  for (let i = 0; i < 5; i += 1) {
    box(props, 0.06, 0.015, 0.4, "#9a9a95", 12.1 + i * 0.14, 0.16, 14.0, { outline: false });
  }
  for (const [x, z, w, d, color] of [
    [10.0, 15.0, 2.4, 0.7, "#b9d5de"],
    [14.2, 16.4, 1.8, 0.6, "#d5c3b0"],
    [21.0, 16.0, 2.2, 0.7, "#b9d5de"],
  ]) {
    const puddle = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshStandardMaterial({
        color,
        transparent: true,
        opacity: 0.55,
        roughness: 0.05,
        metalness: 0.35,
        emissive: new THREE.Color("#f2b38c"),
        emissiveIntensity: 0.2,
      })
    );
    puddle.rotation.x = -Math.PI / 2;
    puddle.position.set(x, 0.18, z);
    props.add(puddle);
    animated.puddleMats.push(puddle.material);
  }

  // 风铃
  const chime = new THREE.Group();
  chime.position.set(12.6, 3.0, 14.2);
  for (let i = 0; i < 4; i += 1) {
    const tube = cylinder(chime, 0.025, 0.025, 0.38, "#d9e4e6", -0.28 + i * 0.18, -0.2, 0.05 * (i % 2), {
      outline: false,
    });
    tube.rotation.z = 0.08 * (i - 1.5);
  }
  const chimeTop = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), toon("#f7efe2"));
  chime.add(chimeTop);
  props.add(chime);
  animated.chime = chime;
}

function buildParking(group) {
  const parking = new THREE.Group();
  group.add(parking);
  plane(parking, 9.5, 9.0, C.parking, 23.2, 8.5, 0.12);  for (let i = 0; i < 4; i += 1) {
    box(parking, 0.1, 0.02, 4.0, "#e8e4d8", 19.6 + i * 2.1, 0.15, 10.8, { outline: false });
  }
  box(parking, 9.4, 0.06, 0.14, "#e8e4d8", 23.2, 0.15, 13.0, { outline: false });

  // 浅蓝色小货车
  const truck = new THREE.Group();
  truck.position.set(22.8, 0, 8.0);
  box(truck, 2.8, 1.3, 1.6, "#9dc7d4", 0, 0.95, 0, { outline: true });
  box(truck, 1.3, 0.9, 1.5, "#d8eef2", -0.75, 1.8, 0, { outline: true });
  box(truck, 0.6, 0.35, 1.1, "#6f8fa4", 0.72, 1.35, 0, { outline: false });
  for (const [dx, dz] of [[-0.85, 0.84], [0.85, 0.84], [-0.85, -0.84], [0.85, -0.84]]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.12, 12), toon("#2c2c30"));
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(dx, 0.28, dz);
    truck.add(wheel);
  }
  addSign(truck, "海の家", "", 0, 1.45, 0.82, 1.3, 0.25, 0, "#f7efe2", "#4d6f80");
  parking.add(truck);
}

function buildBeach(group) {
  const beach = new THREE.Group();
  group.add(beach);
  plane(beach, 29, 5.0, C.sand, 16, 23.6, 0.14);
  plane(beach, 29, 1.3, C.wetSand, 16, 25.25, 0.15);

  // 小巷与木阶梯
  plane(beach, 2.6, 8.2, "#aa9a80", 19.3, 17.2, 0.12);
  for (let i = 0; i < 4; i += 1) {
    box(beach, 2.8, 0.18, 0.6, C.wood, 19.3, 0.2 + i * 0.12, 20.4 + i * 0.55, { outline: true });
  }
  for (let i = 0; i < 5; i += 1) {
    box(beach, 0.08, 1.0, 0.08, "#6b5140", 18.1 + i * 0.62, 0.5, 21.8, { outline: false });
  }

  // 收起的沙滩伞、救生圈、贝壳与海玻璃
  cylinder(beach, 0.05, 0.07, 2.0, "#7c756a", 21.4, 1.0, 22.4, { outline: true });
  const folded = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.1, 7), toon("#f3a68b"));
  folded.position.set(21.4, 1.55, 22.4);
  beach.add(folded);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.09, 8, 18), toon("#f7efe2"));
  ring.rotation.x = Math.PI / 2;
  ring.position.set(24.5, 0.23, 23.9);
  beach.add(ring);
  for (let i = 0; i < 14; i += 1) {
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(0.06 + Math.random() * 0.03, 6, 5),
      toon(["#f7e8d5", "#d9c6ae", "#e8a7b8", "#9fcbb5"][i % 4])
    );
    shell.scale.y = 0.35;
    shell.position.set(8 + Math.random() * 16, 0.16, 22.5 + Math.random() * 2.8);
    beach.add(shell);
  }

  // 防波堤与消波块
  box(beach, 28, 0.35, 0.4, "#a9a396", 16, 0.25, 25.55, { outline: true });
  for (let i = 0; i < 9; i += 1) {
    const block = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), toon("#8e8b80"));
    block.position.set(4.0 + i * 3.0, 0.32, 26.1 + (i % 2) * 0.28);
    block.rotation.set(i * 0.4, i * 0.7, i * 0.2);
    block.castShadow = true;
    beach.add(block);
  }

  addPalm(beach, 6.2, 22.8, 0.9);
  addPalm(beach, 26.0, 23.2, 1.0);
  return beach;
}

function buildSea(group) {
  const sea = new THREE.Group();
  group.add(sea);

  const uniforms = { uTime: { value: 0 } };
  animated.waterUniforms = uniforms;
  const waterMaterial = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    side: THREE.DoubleSide,
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        p.z += sin(p.x * 0.75 + uTime * 0.9) * 0.045;
        p.z += sin(p.y * 1.35 - uTime * 0.55) * 0.03;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float bands = sin(vUv.x * 42.0 + uTime * 1.2) * 0.5 + 0.5;
        vec3 deep = vec3(0.13, 0.30, 0.42);
        vec3 shallow = vec3(0.36, 0.65, 0.69);
        vec3 color = mix(deep, shallow, clamp(vUv.y * 0.65 + bands * 0.08, 0.0, 1.0));
        float foam = smoothstep(0.91, 0.995, vUv.y + 0.035 * sin(vUv.x * 28.0 + uTime));
        color = mix(color, vec3(0.96, 0.94, 0.88), foam * 0.8);
        gl_FragColor = vec4(color, 0.9);
      }
    `,
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(29.5, 5.6, 60, 16), waterMaterial);
  water.rotation.x = -Math.PI / 2;
  water.position.set(16, 0.16, 28.7);
  sea.add(water);

  for (let i = 0; i < 4; i += 1) {
    const foam = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 0.08),
      new THREE.MeshBasicMaterial({
        color: C.foam,
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
      })
    );
    foam.rotation.x = -Math.PI / 2;
    foam.position.set(8 + i * 5.5, 0.17, 26.1);
    sea.add(foam);
    animated.foamLines.push(foam);
  }

  // 海水在底座边缘的半透明树脂切面
  const edge = box(sea, 29.8, 0.48, 0.8, C.sea, 16, 0.24, 31.45, {
    outline: false,
    material: new THREE.MeshPhysicalMaterial({
      color: "#5d9eaf",
      transparent: true,
      opacity: 0.62,
      roughness: 0.08,
      metalness: 0.12,
      transmission: 0.2,
    }),
  });
  edge.castShadow = false;

  // 灯塔与光束
  const lighthouse = new THREE.Group();
  lighthouse.position.set(28.0, 0, 28.5);
  box(lighthouse, 2.2, 0.4, 2.2, "#8e8b80", 0, 0.2, 0, { outline: true });
  cylinder(lighthouse, 0.36, 0.55, 3.6, "#f3ead8", 0, 2.2, 0, { outline: true });
  for (let i = 0; i < 3; i += 1) {
    cylinder(lighthouse, 0.38, 0.42, 0.32, C.red, 0, 1.2 + i * 0.9, 0, {
      outline: false,
      segments: 12,
    });
  }
  cylinder(lighthouse, 0.5, 0.4, 0.35, "#343a43", 0, 4.2, 0, { outline: true });
  const light = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), glowMat("#ffe3a1", 2.2));
  light.position.set(0, 4.45, 0);
  lighthouse.add(light);
  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(1.2, 6.2, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: "#ffe6b0",
      transparent: true,
      opacity: 0.13,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  beam.position.set(0, 4.3, 3.0);
  beam.rotation.x = Math.PI / 2;
  lighthouse.add(beam);
  animated.beam = beam;
  const beamLight = new THREE.PointLight("#ffe0a0", 1.0, 9, 2);
  beamLight.position.set(0, 4.4, 0);
  lighthouse.add(beamLight);
  animated.lighthouseLight = beamLight;
  sea.add(lighthouse);

  return sea;
}

function buildStreet(group) {
  const street = new THREE.Group();
  group.add(street);
  plane(street, 32, 5.3, C.road, 16, 16.2, 0.12);
  plane(street, 32, 1.0, C.sidewalk, 16, 13.45, 0.13);
  plane(street, 32, 1.0, C.sidewalk, 16, 18.9, 0.13);
  plane(street, 32, 0.38, "#d8d2c4", 16, 15.65, 0.14);
  for (let x = 1.5; x < 32; x += 4.0) {
    box(street, 1.5, 0.02, 0.09, "#d9b45e", x, 0.16, 16.2, { outline: false });
  }
  // 交通灯
  const pole = cylinder(street, 0.08, 0.1, 3.0, "#4d4a51", 20.8, 1.5, 13.9, { outline: true });
  box(street, 0.85, 0.28, 0.3, "#33343a", 20.8, 2.95, 13.9, { outline: true });
  const lights = ["#d95757", "#e0bd58", "#6ea86e"].map((color, i) => {
    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive: new THREE.Color(color),
      emissiveIntensity: i === 0 ? 1.1 : 0.15,
      roughness: 0.4,
    });
    animated.trafficMats.push(mat);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), mat);
    lamp.position.set(20.52 + i * 0.28, 2.95, 14.07);
    street.add(lamp);
    return lamp;
  });
  // 排水沟与井盖
  box(street, 1.0, 0.04, 0.3, "#3c3c42", 9.5, 0.15, 13.95, { outline: false });
  for (let i = 0; i < 4; i += 1) {
    box(street, 0.06, 0.015, 0.24, "#8f8f8a", 9.1 + i * 0.22, 0.17, 13.95, { outline: false });
  }
}

function createWorld() {
  animated.signMats.length = 0;
  animated.puddleMats.length = 0;
  animated.fogPlanes.length = 0;
  animated.trafficMats.length = 0;
  animated.ripples.length = 0;
  animated.posters.length = 0;
  animated.palms.length = 0;
  animated.foamLines.length = 0;

  const app = document.getElementById("app");
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  app.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog("#6d6a80", 46, 90);

  const camera = new THREE.OrthographicCamera(
    (-ORTHO_HEIGHT / 2) * (window.innerWidth / window.innerHeight),
    (ORTHO_HEIGHT / 2) * (window.innerWidth / window.innerHeight),
    ORTHO_HEIGHT / 2,
    -ORTHO_HEIGHT / 2,
    0.1,
    1000
  );
  camera.position.set(18, 18, 24);
  camera.zoom = 42;
  camera.lookAt(0, 1.2, 0);
  camera.updateProjectionMatrix();

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 1.2, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.enablePan = false;
  controls.minZoom = 16;
  controls.maxZoom = 120;
  controls.minPolarAngle = 0.45;
  controls.maxPolarAngle = 1.34;
  controls.update();

  const ambient = new THREE.AmbientLight("#ffd8c2", 0.5);
  scene.add(ambient);
  const hemi = new THREE.HemisphereLight("#ffb98f", "#24324d", 0.55);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight("#ffb37a", 1.05);
  sun.position.set(24, 12, 30);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -22;
  sun.shadow.camera.right = 22;
  sun.shadow.camera.top = 22;
  sun.shadow.camera.bottom = -22;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 80;
  sun.shadow.bias = -0.0007;
  scene.add(sun);
  const fill = new THREE.DirectionalLight("#6b8fc4", 0.28);
  fill.position.set(-16, 10, -10);
  scene.add(fill);

  const world = new THREE.Group();
  world.position.set(-SIZE / 2, 0, -SIZE / 2);
  scene.add(world);

  // 方形展示底座
  box(world, SIZE + 0.7, 0.62, SIZE + 0.7, C.base, SIZE / 2, -0.31, SIZE / 2, {
    outline: false,
  });
  box(world, SIZE + 0.9, 0.08, SIZE + 0.9, C.trim, SIZE / 2, -0.64, SIZE / 2, {
    outline: false,
  });
  box(world, SIZE, 0.12, SIZE, C.baseTop, SIZE / 2, 0.04, SIZE / 2, {
    outline: false,
  });
  for (const [x, z, w, d] of [
    [SIZE / 2, 0.12, SIZE, 0.12],
    [SIZE / 2, SIZE - 0.12, SIZE, 0.12],
    [0.12, SIZE / 2, 0.12, SIZE],
    [SIZE - 0.12, SIZE / 2, 0.12, SIZE],
  ]) {
    box(world, w, 0.04, d, C.trim, x, 0.11, z, { outline: false });
  }

  plane(world, SIZE, SIZE, "#7d8b6f", SIZE / 2, SIZE / 2, 0.115);

  buildStreet(world);
  buildStore(world);
  buildStoreProps(world);
  buildParking(world);
  buildBeach(world);
  buildSea(world);

  // 店内暖光
  const storeLightA = new THREE.PointLight("#ffd89a", 1.6, 10, 2);
  storeLightA.position.set(9, 2.7, 8.0);
  world.add(storeLightA);
  const storeLightB = new THREE.PointLight("#ffd89a", 1.3, 9, 2);
  storeLightB.position.set(14, 2.7, 9.0);
  world.add(storeLightB);
  const lampLight = new THREE.PointLight("#ffb46b", 1.0, 7, 2);
  lampLight.position.set(19.8, 3.0, 14.4);
  world.add(lampLight);

  // 湿路面上的晚霞反射
  for (let i = 0; i < 4; i += 1) {
    const reflection = new THREE.Mesh(
      new THREE.PlaneGeometry(0.9, 0.08),
      new THREE.MeshBasicMaterial({
        color: i % 2 ? "#f3a68b" : "#ffd49a",
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
      })
    );
    reflection.rotation.x = -Math.PI / 2;
    reflection.position.set(8.5 + i * 3.4, 0.18, 16.0 + (i % 2) * 0.8);
    world.add(reflection);
  }

  const clock = new THREE.Clock();

  function update() {
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    if (animated.waterUniforms) animated.waterUniforms.uTime.value = t;

    // 自动门
    const phase = t % 18;
    const open = phase > 8 && phase < 11.5;
    const target = open ? 1.15 : 0;
    if (animated.doorLeft) {
      animated.doorLeft.position.x += (10.2 - target - animated.doorLeft.position.x) * Math.min(1, dt * 2.4);
      animated.doorRight.position.x += (12.3 + target - animated.doorRight.position.x) * Math.min(1, dt * 2.4);
    }
    if (animated.doorGlow && animated.doorGlow.material) {
      animated.doorGlow.material.opacity = 0.55 + Math.sin(t * 1.4) * 0.12;
    }

    if (animated.fan) animated.fan.rotation.z += dt * 2.6;
    for (const material of animated.signMats) {
      material.emissiveIntensity = 1.0 + Math.sin(t * 2.2) * 0.04 + Math.sin(t * 7.7) * 0.015;
    }
    for (let i = 0; i < animated.fogPlanes.length; i += 1) {
      const fog = animated.fogPlanes[i];
      fog.position.y = 1.0 + Math.sin(t * 0.5 + i) * 0.35;
      fog.material.opacity = 0.07 + (Math.sin(t * 0.7 + i) + 1) * 0.035;
    }
    for (let i = 0; i < animated.puddleMats.length; i += 1) {
      animated.puddleMats[i].emissiveIntensity = 0.15 + (Math.sin(t * 1.3 + i) + 1) * 0.08;
    }
    if (animated.beam) {
      animated.beam.rotation.z = Math.sin(t * 0.35) * 0.35;
      animated.beam.rotation.y = t * 0.35;
    }
    if (animated.lighthouseLight) {
      animated.lighthouseLight.intensity = 0.8 + Math.sin(t * 2.0) * 0.25;
    }

    for (let i = 0; i < animated.foamLines.length; i += 1) {
      const foam = animated.foamLines[i];
      foam.position.z = 26.05 + Math.sin(t * 0.75 + i) * 0.16;
      foam.material.opacity = 0.45 + (Math.sin(t * 1.1 + i) + 1) * 0.2;
    }

    // 交通灯
    if (animated.trafficMats.length === 3) {
      const slot = Math.floor(t / 4) % 3;
      animated.trafficMats.forEach((material, index) => {
        material.emissiveIntensity = index === slot ? 1.2 : 0.1;
      });
    }

    // 冷凝水与涟漪
    if (animated.drip) {
      const cycle = t % 4.2;
      animated.drip.position.y = 0.75 - (cycle / 4.2) * 0.6;
      animated.drip.material.opacity = cycle > 3.8 ? 0.2 : 0.8;
      animated.drip.material.transparent = true;
    }
    animated.ripples.forEach((ripple, index) => {
      const cycle = (t + index * 1.4) % 4.2;
      const p = cycle / 4.2;
      ripple.scale.setScalar(0.4 + p * 3.2);
      ripple.material.opacity = p < 0.15 ? 0 : Math.max(0, 0.55 * (1 - p));
    });

    for (let i = 0; i < animated.posters.length; i += 1) {
      animated.posters[i].rotation.z = Math.sin(t * 1.5 + i) * 0.035;
    }
    for (let i = 0; i < animated.palms.length; i += 1) {
      animated.palms[i].rotation.z = Math.sin(t * 0.9 + i) * 0.018;
    }
    if (animated.chime) {
      animated.chime.rotation.z = Math.sin(t * 1.7) * 0.12;
    }

    controls.update();
    renderer.render(scene, camera);
    requestAnimationFrame(update);
  }

  function resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const aspect = width / height;
    camera.left = (-ORTHO_HEIGHT / 2) * aspect;
    camera.right = (ORTHO_HEIGHT / 2) * aspect;
    camera.top = ORTHO_HEIGHT / 2;
    camera.bottom = -ORTHO_HEIGHT / 2;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
  }
  window.addEventListener("resize", resize);

  requestAnimationFrame(update);
  return { scene, camera, renderer, controls };
}

createWorld();

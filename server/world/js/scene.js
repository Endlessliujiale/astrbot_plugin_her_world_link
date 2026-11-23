import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const ORTHO_HEIGHT = 1400;
const BASE_ZOOM = 45;
const TOWN_W = 40;
const TOWN_D = 30;

const COLORS = {
  grass: "#72855d",
  asphalt: "#3b3a43",
  sidewalk: "#8b877d",
  wall: "#e8e2d0",
  darkWall: "#4a3f35",
  wood: "#6b4a32",
  darkWood: "#4e3a2c",
  cream: "#f2eadc",
  sky: "#87ceeb",
  night: "#1a1625",
  red: "#b84a42",
  pink: "#e8a7b8",
};

const glowMaterials = [];

function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.82,
    metalness: 0.04,
    flatShading: true,
    ...opts,
  });
}

function box(parent, w, h, d, color, x, y, z, opts = {}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, opts));
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function cylinder(parent, radiusTop, radiusBottom, height, color, x, y, z, opts = {}) {
  const { segments = 10, ...materialOpts } = opts;
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments),
    mat(color, materialOpts)
  );
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function plane(parent, w, d, color, x, z, y = 0.02, opts = {}) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat(color, opts));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y, z);
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addFloorLabel(parent, text, x, z, width = 1.9) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "rgba(26, 22, 37, 0.55)";
  ctx.beginPath();
  ctx.roundRect(20, 10, 216, 44, 22);
  ctx.fill();
  ctx.fillStyle = "#eadcc8";
  ctx.font = "600 27px 'Microsoft YaHei', 'PingFang SC', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 128, 33);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, width * 0.246),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, 0.075, z);
  mesh.renderOrder = 3;
  parent.add(mesh);
  return mesh;
}

function addSign(parent, text, x, y, z, width, height, rotationY = 0, bg = "#1f2733") {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(6, 6, 500, 116, 18);
  ctx.fill();
  ctx.strokeStyle = "rgba(240, 198, 116, 0.5)";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = "#f5ead9";
  ctx.font = "700 58px 'Microsoft YaHei', 'PingFang SC', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 256, 68);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  mesh.position.set(x, y, z);
  mesh.rotation.y = rotationY;
  parent.add(mesh);
  return mesh;
}

function addGlowPanel(parent, w, h, x, y, z, color = "#ffe3a8", intensity = 1.1, rotationY = 0) {
  const material = new THREE.MeshStandardMaterial({
    color,
    emissive: new THREE.Color(color),
    emissiveIntensity: intensity,
    roughness: 0.45,
    transparent: true,
    opacity: 0.9,
  });
  glowMaterials.push(material);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  mesh.position.set(x, y, z);
  mesh.rotation.y = rotationY;
  parent.add(mesh);
  return mesh;
}

function addTree(parent, x, z, scale = 1, pink = false) {
  cylinder(parent, 0.11 * scale, 0.15 * scale, 1.25 * scale, "#5a4030", x, 0.62 * scale, z);
  const colors = pink ? ["#e8a7b8", "#f2c1cd", "#d991a6"] : ["#4f6b4a", "#5d7a55", "#3f5a3c"];
  for (const [dx, dy, dz, radius, color] of [
    [0, 1.45, 0, 0.65, colors[0]],
    [-0.38, 1.78, 0.1, 0.48, colors[1]],
    [0.4, 1.75, -0.08, 0.45, colors[2]],
    [0.05, 2.15, -0.05, 0.38, colors[0]],
  ]) {
    const crown = new THREE.Mesh(
      new THREE.SphereGeometry(radius * scale, 7, 6),
      mat(color)
    );
    crown.position.set(x + dx * scale, dy * scale, z + dz * scale);
    crown.castShadow = true;
    parent.add(crown);
  }
}

function addBench(parent, x, z, rotationY = 0) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;
  box(group, 1.4, 0.1, 0.45, "#7b5a3d", 0, 0.45, 0);
  box(group, 1.4, 0.42, 0.08, "#7b5a3d", 0, 0.67, -0.22);
  box(group, 0.1, 0.42, 0.1, "#5c4128", -0.55, 0.22, 0.14);
  box(group, 0.1, 0.42, 0.1, "#5c4128", 0.55, 0.22, 0.14);
  parent.add(group);
  return group;
}

function addCar(parent, x, z, color = "#c94f4f", rotationY = 0) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;
  box(group, 1.9, 0.42, 0.95, color, 0, 0.36, 0);
  box(group, 1.05, 0.38, 0.82, "#e9e4d8", -0.1, 0.75, 0);
  box(group, 0.7, 0.28, 0.84, "#6c8fa8", 0.28, 0.78, 0);
  for (const [dx, dz] of [[-0.68, 0.48], [0.68, 0.48], [-0.68, -0.48], [0.68, -0.48]]) {
    const wheel = cylinder(group, 0.18, 0.18, 0.12, "#232327", dx, 0.2, dz, {
      segments: 10,
    });
    wheel.rotation.z = Math.PI / 2;
  }
  parent.add(group);
  return group;
}

function addLamp(parent, x, z, height = 2.5) {
  cylinder(parent, 0.06, 0.09, height, "#4b4854", x, height / 2, z);
  box(parent, 0.55, 0.07, 0.07, "#4b4854", x + 0.24, height - 0.08, z);
  const material = new THREE.MeshStandardMaterial({
    color: "#ffd9a0",
    emissive: new THREE.Color("#ffb46b"),
    emissiveIntensity: 1.1,
    roughness: 0.4,
  });
  glowMaterials.push(material);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), material);
  head.position.set(x + 0.48, height - 0.2, z);
  parent.add(head);
}

function buildGround(group) {
  box(group, TOWN_W + 0.8, 0.36, TOWN_D + 0.8, "#241f2e", TOWN_W / 2, -0.18, TOWN_D / 2);
  box(group, TOWN_W + 0.9, 0.05, TOWN_D + 0.9, "#3b3247", TOWN_W / 2, -0.37, TOWN_D / 2);
  plane(group, TOWN_W, TOWN_D, COLORS.grass, TOWN_W / 2, TOWN_D / 2, 0.01);

  // 主路：横向 z 13-17，纵向 x 14-16 / 24-26 / 34-36
  plane(group, TOWN_W, 4, COLORS.asphalt, TOWN_W / 2, 15, 0.025);
  plane(group, 4, TOWN_D, COLORS.asphalt, 15, TOWN_D / 2, 0.026);
  plane(group, 4, TOWN_D, COLORS.asphalt, 25, TOWN_D / 2, 0.027);
  plane(group, 4, TOWN_D, COLORS.asphalt, 35, TOWN_D / 2, 0.028);

  // 人行道
  plane(group, TOWN_W, 1.2, COLORS.sidewalk, TOWN_W / 2, 12.5, 0.045);
  plane(group, TOWN_W, 1.2, COLORS.sidewalk, TOWN_W / 2, 17.5, 0.046);
  for (const x of [13.4, 16.6, 23.4, 26.6, 33.4, 36.6]) {
    plane(group, 1.0, TOWN_D, COLORS.sidewalk, x, TOWN_D / 2, 0.047);
  }

  // 斑马线
  for (let i = 0; i < 7; i += 1) {
    box(group, 0.45, 0.012, 3.2, "#e8e4d8", 18.2 + i * 0.55, 0.055, 15);
  }
  // 车道虚线
  for (let x = 2; x < TOWN_W; x += 3.6) {
    box(group, 1.4, 0.012, 0.08, "#d9b45e", x, 0.052, 15);
  }
  for (const x of [15, 25, 35]) {
    for (let z = 2; z < TOWN_D; z += 3.6) {
      box(group, 0.08, 0.012, 1.4, "#d9b45e", x, 0.052, z);
    }
  }

  // 街区边缘的小草带
  for (const [x, z, w, d] of [
    [8, 0.8, 12, 1.2],
    [30, 0.8, 8, 1.2],
    [8, 29.2, 12, 1.2],
  ]) {
    plane(group, w, d, "#5f734e", x, z, 0.035);
  }
}

function buildHome(group) {
  const home = new THREE.Group();
  group.add(home);

  plane(home, 6, 5, "#8b7355", 5, 4.5, 0.03);
  plane(home, 6, 5, "#7a5c45", 11, 4.5, 0.031);
  plane(home, 6, 5, "#8a7a62", 5, 9.5, 0.032);
  plane(home, 6, 5, "#6d5b4a", 11, 9.5, 0.033);

  // 外墙与内墙，正面留空做剖视
  box(home, 12.2, 2.9, 0.14, COLORS.darkWall, 8, 1.45, 2.07);
  box(home, 0.14, 2.9, 10, COLORS.darkWall, 2.07, 1.45, 7);
  box(home, 0.14, 2.9, 1.4, COLORS.darkWall, 13.93, 1.45, 2.7);
  box(home, 0.14, 2.9, 1.6, COLORS.darkWall, 13.93, 1.45, 11.2);
  box(home, 0.12, 2.7, 4.6, "#5a4a3b", 8.02, 1.35, 4.4);
  box(home, 0.12, 2.7, 2.2, "#5a4a3b", 8.02, 1.35, 10.7);
  box(home, 5.4, 2.7, 0.12, "#5a4a3b", 5.2, 1.35, 6.96);
  box(home, 2.2, 2.7, 0.12, "#5a4a3b", 11.4, 1.35, 6.96);
  box(home, 12.2, 0.16, 0.34, "#3b3028", 8, 2.92, 2.14);
  box(home, 0.34, 0.16, 10, "#3b3028", 2.14, 2.92, 7);

  // 卧室
  box(home, 2.2, 0.9, 0.14, "#5a3b28", 5.05, 0.45, 2.25);
  box(home, 2.3, 0.32, 1.75, COLORS.wood, 5.05, 0.16, 3.2);
  box(home, 2.12, 0.2, 1.58, COLORS.cream, 5.05, 0.42, 3.2);
  plane(home, 1.4, 1.5, "#cdd9d2", 5.55, 3.2, 0.54);
  box(home, 1.0, 0.14, 0.5, "#fffaf0", 5.05, 0.59, 2.55);
  box(home, 0.85, 2.2, 0.6, COLORS.darkWood, 7.1, 1.1, 2.68);
  box(home, 0.5, 0.5, 0.5, COLORS.wood, 2.75, 0.25, 2.65);
  addGlowPanel(home, 0.22, 0.16, 2.75, 0.74, 2.65, "#ffcf94", 1.2, Math.PI / 2);
  box(home, 1.5, 1.0, 0.08, "#3a3028", 5.0, 1.8, 2.16);
  addGlowPanel(home, 1.2, 0.76, 5.0, 1.8, 2.21, COLORS.sky, 0.7);

  // 客厅
  box(home, 3.2, 0.42, 1.15, "#6f5a62", 11, 0.29, 3.0);
  box(home, 3.2, 0.72, 0.26, "#7d6670", 11, 0.72, 2.58);
  box(home, 0.26, 0.62, 1.15, "#7d6670", 9.46, 0.55, 3.0);
  box(home, 0.26, 0.62, 1.15, "#7d6670", 12.54, 0.55, 3.0);
  box(home, 1.35, 0.13, 0.92, "#a38a91", 10.35, 0.57, 3.02);
  box(home, 1.35, 0.13, 0.92, "#a38a91", 11.65, 0.57, 3.02);
  box(home, 1.8, 0.1, 0.9, COLORS.wood, 11, 0.42, 4.45);
  box(home, 2.7, 0.5, 0.45, COLORS.darkWood, 11, 0.25, 6.35);
  box(home, 2.2, 1.15, 0.1, "#141218", 11, 1.15, 6.28);
  addGlowPanel(home, 1.9, 0.95, 11, 1.15, 6.22, "#4f7fa8", 0.45);
  cylinder(home, 0.22, 0.28, 0.42, "#8a5a44", 13.2, 0.21, 6.4);
  const leaves = new THREE.Mesh(new THREE.SphereGeometry(0.34, 7, 6), mat("#4f6b4a"));
  leaves.position.set(13.2, 0.9, 6.4);
  home.add(leaves);

  // 厨房
  box(home, 3.0, 0.82, 0.64, "#6f5b48", 3.6, 0.41, 11.55);
  box(home, 3.1, 0.07, 0.7, "#d8cbb8", 3.6, 0.86, 11.55);
  box(home, 0.92, 1.9, 0.82, "#cfd6d8", 7.1, 0.95, 11.5);
  cylinder(home, 0.78, 0.78, 0.08, "#b58d62", 5, 0.76, 9.55, { segments: 18 });
  cylinder(home, 0.08, 0.12, 0.72, "#7b5a3d", 5, 0.38, 9.55);
  for (const [x, z] of [[4.1, 9.4], [5.9, 9.4]]) {
    box(home, 0.5, 0.08, 0.5, "#7b5a3d", x, 0.48, z);
    box(home, 0.08, 0.48, 0.08, "#5c4128", x - 0.18, 0.24, z - 0.18);
    box(home, 0.08, 0.48, 0.08, "#5c4128", x + 0.18, 0.24, z - 0.18);
    box(home, 0.5, 0.45, 0.08, "#7b5a3d", x, 0.7, z + 0.21);
  }
  addGlowPanel(home, 0.55, 0.55, 5, 0.9, 9.55, "#ffe3a8", 0.8);

  // 玄关
  box(home, 1.3, 0.9, 0.5, COLORS.wood, 9.0, 0.45, 11.55);
  plane(home, 1.4, 1.8, "#5c4f45", 11.8, 10.2, 0.04);

  addSign(home, "朝霧邸", 8, 3.25, 2.0, 2.2, 0.55);
}

function buildKonbini(group) {
  const store = new THREE.Group();
  group.add(store);
  plane(store, 8, 6, "#d8d3c4", 20, 6, 0.04);
  plane(store, 8, 3, COLORS.asphalt, 20, 10.5, 0.035);
  for (const x of [17.2, 19.0, 20.8, 22.6]) {
    box(store, 0.12, 0.012, 2.6, "#e8e4d8", x, 0.06, 10.6);
  }

  box(store, 8.2, 2.9, 0.16, "#f2f0e8", 20, 1.45, 3.08);
  box(store, 0.16, 2.9, 5.8, "#e0ddd2", 16.1, 1.45, 6);
  box(store, 0.16, 2.9, 5.8, "#e0ddd2", 23.9, 1.45, 6);
  box(store, 8.2, 0.18, 0.3, "#c8c4b8", 20, 2.95, 3.15);
  // 玻璃门面
  addGlowPanel(store, 7.4, 2.2, 20, 1.32, 8.93, "#bfe3ea", 0.5);
  for (const x of [16.8, 18.4, 20, 21.6, 23.2]) {
    box(store, 0.1, 2.3, 0.08, "#4b4a48", x, 1.35, 9.0);
  }
  box(store, 7.6, 0.12, 0.1, "#4b4a48", 20, 2.4, 9.0);
  addGlowPanel(store, 7.8, 0.55, 20, 2.72, 9.02, "#e8f3f5", 0.9);
  addSign(store, "24H コンビニ", 20, 2.68, 9.08, 5.6, 0.62, 0, "#2a5c86");

  // 货架与商品
  for (const z of [4.6, 5.7, 6.8]) {
    box(store, 5.2, 0.85, 0.45, "#c9c6bb", 20, 0.43, z);
    for (let i = 0; i < 10; i += 1) {
      const colors = ["#d46a5f", "#e0bd58", "#6ea86e", "#6f8fc4", "#d78fb4"];
      box(store, 0.36, 0.24, 0.4, colors[i % colors.length], 17.8 + i * 0.48, 0.98, z);
    }
  }
  box(store, 1.4, 0.85, 0.6, "#9c9482", 18.5, 0.43, 8.3);
  box(store, 0.55, 0.3, 0.42, "#2d2c2b", 18.5, 0.95, 8.3);
  box(store, 1.5, 1.9, 0.55, "#d9e3e5", 22.6, 1.25, 3.65);
  addGlowPanel(store, 1.2, 1.3, 22.6, 1.35, 3.96, "#d4f0f4", 0.55);

  // 停车和周边
  addCar(store, 18.2, 10.5, "#5f8d8f", Math.PI / 2);
  box(store, 0.55, 1.5, 0.48, "#b84a42", 23.2, 0.75, 10.2);
  addGlowPanel(store, 0.36, 0.7, 23.2, 0.9, 10.45, "#ffd9a0", 0.8);
  cylinder(store, 0.05, 0.05, 1.0, "#3c3a3a", 17.0, 0.5, 10.8).rotation.z = Math.PI / 2;
  addFloorLabel(store, "便利店", 20, 11.7);
}

function buildKFC(group) {
  const shop = new THREE.Group();
  group.add(shop);
  plane(shop, 8, 6, "#d8d3c4", 30, 6, 0.04);
  plane(shop, 8, 3, COLORS.asphalt, 30, 10.5, 0.035);
  box(shop, 8.2, 3.1, 0.16, "#f4efe2", 30, 1.55, 3.08);
  box(shop, 0.16, 3.1, 5.8, "#efe8d9", 26.1, 1.55, 6);
  box(shop, 0.16, 3.1, 5.8, "#efe8d9", 33.9, 1.55, 6);
  box(shop, 8.3, 0.6, 0.2, "#b83e36", 30, 2.55, 3.1);
  addGlowPanel(shop, 7.4, 2.0, 30, 1.25, 8.93, "#f0d9b8", 0.45);
  for (const x of [26.8, 28.6, 30.4, 32.2, 33.4]) {
    box(shop, 0.1, 2.1, 0.08, "#7a4a36", x, 1.3, 9.0);
  }
  addSign(shop, "KFC", 30, 2.98, 9.1, 4.4, 0.9, 0, "#b83e36");

  // 店内桌椅
  for (const x of [28.2, 30.0, 31.8]) {
    cylinder(shop, 0.42, 0.42, 0.08, "#d6b08a", x, 0.72, 6.3, { segments: 14 });
    cylinder(shop, 0.07, 0.09, 0.7, "#6c4b34", x, 0.36, 6.3);
    for (const dx of [-0.65, 0.65]) {
      box(shop, 0.42, 0.08, 0.42, "#b84a42", x + dx, 0.46, 6.3);
      box(shop, 0.42, 0.42, 0.07, "#b84a42", x + dx, 0.65, 6.08);
    }
  }
  box(shop, 2.2, 0.95, 0.6, "#8f5b42", 30, 0.48, 4.1);
  box(shop, 1.2, 0.5, 0.4, "#e8d7b8", 30, 1.15, 4.1);
  addSign(shop, "FINGER LICKIN'", 30, 1.78, 3.18, 2.6, 0.36, 0, "#7c2b26");

  // 桶
  cylinder(shop, 0.34, 0.28, 0.8, "#f4efe2", 34.9, 0.62, 10.0, { segments: 16 });
  for (let i = 0; i < 3; i += 1) {
    cylinder(shop, 0.35 - i * 0.015, 0.35 - i * 0.015, 0.1, "#b83e36", 34.9, 0.3 + i * 0.26, 10.0, {
      segments: 16,
    });
  }
  addCar(shop, 28.0, 10.6, "#d8cbb8", Math.PI / 2);
  addFloorLabel(shop, "KFC", 30, 11.7);
}

function buildSchool(group) {
  const school = new THREE.Group();
  group.add(school);
  plane(school, 12, 9, "#7f8f67", 32, 24.5, 0.03);
  plane(school, 12, 6.2, "#d6cbb4", 32, 21.2, 0.035);
  plane(school, 12, 3.0, "#b7a98c", 32, 27.4, 0.036);

  // 后侧教学楼
  box(school, 11.6, 3.4, 2.8, "#e8e2d0", 32, 1.7, 21.5);
  for (const y of [0.9, 1.85, 2.75]) {
    for (let i = 0; i < 6; i += 1) {
      addGlowPanel(school, 0.9, 0.5, 27.4 + i * 1.55, y, 20.02, "#8fb4c9", 0.35);
    }
  }
  box(school, 11.8, 0.16, 2.95, "#b9b0a0", 32, 3.42, 21.5);
  addSign(school, "朝霧小学校", 32, 3.15, 19.98, 5.2, 0.62, 0, "#3c5a72");
  // 钟
  cylinder(school, 0.42, 0.42, 0.1, "#f2efe4", 32, 3.65, 20.0, { segments: 18 }).rotation.x =
    Math.PI / 2;
  box(school, 0.05, 0.26, 0.02, "#3a3a3a", 32, 3.72, 19.94);
  box(school, 0.18, 0.05, 0.02, "#3a3a3a", 32.06, 3.65, 19.94);

  // 剖视教室
  box(school, 0.14, 2.2, 3.0, "#d8ccb4", 27.9, 1.1, 24.5);
  box(school, 0.14, 2.2, 3.0, "#d8ccb4", 36.1, 1.1, 24.5);
  box(school, 8.0, 0.14, 0.12, "#d8ccb4", 32, 2.15, 23.05);
  box(school, 5.2, 0.9, 0.08, "#2f3a3c", 32, 1.6, 23.12);
  addGlowPanel(school, 4.6, 0.7, 32, 1.6, 23.17, "#a9d0c9", 0.25);
  for (const [x, z] of [[30.0, 24.4], [31.4, 24.4], [30.0, 25.5], [31.4, 25.5], [32.8, 24.4], [32.8, 25.5]]) {
    box(school, 0.55, 0.05, 0.4, "#b58d62", x, 0.62, z);
    box(school, 0.06, 0.6, 0.06, "#5c4128", x, 0.31, z);
  }
  // 操场与围栏
  const track = new THREE.Mesh(
    new THREE.RingGeometry(3.2, 4.4, 32),
    mat("#c98c72", { side: THREE.DoubleSide })
  );
  track.rotation.x = -Math.PI / 2;
  track.scale.z = 0.55;
  track.position.set(32, 0.05, 27.6);
  school.add(track);
  for (let i = 0; i < 8; i += 1) {
    cylinder(school, 0.05, 0.05, 1.1, "#8d877a", 26.4 + i * 1.55, 0.55, 29.0);
  }
  addTree(school, 27.2, 27.3, 1.1, true);
  addTree(school, 36.8, 27.2, 1.1, true);
  addTree(school, 37.0, 22.5, 0.9, true);
  addFloorLabel(school, "学校", 32, 28.7, 2.3);
}

function buildPark(group) {
  const park = new THREE.Group();
  group.add(park);
  plane(park, 8, 8, "#7c9a63", 20, 24, 0.03);
  plane(park, 1.2, 7.2, "#c2b394", 20, 24, 0.04);
  plane(park, 7.2, 1.2, "#c2b394", 20, 24, 0.041);
  const pond = new THREE.Mesh(
    new THREE.CircleGeometry(1.5, 22),
    mat("#5b8fa8", { roughness: 0.35, metalness: 0.15 })
  );
  pond.rotation.x = -Math.PI / 2;
  pond.scale.z = 0.7;
  pond.position.set(22.2, 0.05, 22.0);
  park.add(pond);
  addBench(park, 19.2, 23.6);
  addBench(park, 18.0, 25.6, Math.PI);
  addTree(park, 17.2, 21.0, 1.05, true);
  addTree(park, 23.2, 26.6, 1.15, true);
  addTree(park, 17.2, 26.8, 0.9, true);
  addLamp(park, 21.5, 24.8, 2.3);
  box(park, 1.2, 0.1, 0.12, "#6d6a60", 18.6, 1.55, 26.0);
  box(park, 0.08, 1.5, 0.08, "#6d6a60", 18.05, 0.78, 26.0);
  box(park, 0.08, 1.5, 0.08, "#6d6a60", 19.15, 0.78, 26.0);
  addFloorLabel(park, "公园", 20, 27.7, 2.1);
}

function buildStation(group) {
  const station = new THREE.Group();
  group.add(station);
  plane(station, 12, 8, "#c9c2b2", 8, 24, 0.03);
  plane(station, 12, 2.0, "#4a4852", 8, 19.7, 0.04);
  for (const z of [19.25, 20.15]) {
    box(station, 11.2, 0.08, 0.08, "#d9d4c8", 8, 0.15, z);
    box(station, 11.2, 0.06, 0.06, "#7b7670", 8, 0.1, z + 0.18);
  }
  // 列车
  box(station, 10.5, 1.5, 1.1, "#eef0e9", 8, 0.85, 18.85);
  box(station, 10.5, 0.18, 1.12, "#6f9a73", 8, 1.55, 18.85);
  for (let i = 0; i < 7; i += 1) {
    addGlowPanel(station, 0.8, 0.5, 4.0 + i * 1.3, 1.0, 18.28, "#9fc7d8", 0.45);
  }
  // 站台
  box(station, 8.4, 0.32, 3.0, "#d4ccba", 8, 0.16, 22.0);
  box(station, 8.4, 0.08, 0.2, "#ede5d2", 8, 0.36, 20.55);
  for (const x of [4.5, 7.0, 9.5, 11.5]) {
    cylinder(station, 0.06, 0.06, 2.0, "#6f6b62", x, 1.3, 22.8);
  }
  box(station, 8.2, 0.12, 2.2, "#6a655c", 8, 2.3, 22.8);
  addSign(station, "朝霧駅", 8, 2.55, 21.6, 3.4, 0.55, 0, "#365a72");
  addBench(station, 6.2, 22.2);
  addBench(station, 9.8, 22.2);
  cylinder(station, 0.3, 0.3, 0.08, "#f2efe4", 8, 1.3, 23.4, { segments: 16 }).rotation.x =
    Math.PI / 2;
  // 站房
  box(station, 7.0, 2.4, 2.8, "#e8e2d0", 8, 1.2, 26.2);
  box(station, 2.0, 1.8, 0.1, "#6f8f9c", 8, 1.0, 24.76);
  addSign(station, "改札口", 8, 2.55, 24.72, 2.2, 0.4, 0, "#4a4a4a");
  addTree(station, 3.0, 27.2, 0.9, true);
  addFloorLabel(station, "车站", 8, 28.0, 2.1);
}

function buildShrine(group) {
  const shrine = new THREE.Group();
  group.add(shrine);
  plane(shrine, 5, 7, "#8c8a76", 37, 6, 0.03);
  plane(shrine, 1.1, 6.4, "#d7cfb9", 37, 6, 0.04);
  // 鸟居
  for (const x of [35.8, 38.2]) {
    cylinder(shrine, 0.16, 0.2, 3.0, "#b83e36", x, 1.5, 8.1);
  }
  box(shrine, 3.2, 0.24, 0.32, "#b83e36", 37, 2.85, 8.1);
  box(shrine, 3.7, 0.18, 0.4, "#8f2f2c", 37, 3.15, 8.1);
  box(shrine, 0.16, 0.5, 0.16, "#b83e36", 37, 3.3, 8.1);
  // 小神社
  box(shrine, 2.4, 1.6, 1.8, "#c9b695", 37, 0.8, 4.5);
  box(shrine, 2.8, 0.18, 2.2, "#54463b", 37, 1.68, 4.5);
  box(shrine, 1.2, 0.8, 0.06, "#5b4a3b", 37, 0.6, 3.58);
  for (const [x, z] of [[35.4, 6.4], [38.6, 6.4]]) {
    cylinder(shrine, 0.18, 0.24, 0.7, "#b9b3a5", x, 0.35, z);
    box(shrine, 0.34, 0.25, 0.34, "#d7cfb9", x, 0.85, z);
  }
  addTree(shrine, 35.2, 3.4, 0.8, true);
  addTree(shrine, 38.8, 3.6, 0.8, true);
  addFloorLabel(shrine, "神社", 37, 9.4, 1.8);
}

function buildStreetProps(group) {
  for (const x of [6, 12, 18, 24, 30, 36]) {
    addLamp(group, x, 12.35, 2.5);
    addLamp(group, x, 17.65, 2.5);
  }
  addTree(group, 3.0, 18.6, 0.9, true);
  addTree(group, 21.0, 18.7, 0.9, true);
  addTree(group, 32.0, 18.6, 0.9, true);
  addCar(group, 8.0, 14.0, "#6f8fc4", Math.PI / 2);
  addCar(group, 31.0, 16.1, "#d8cbb8", -Math.PI / 2);
  box(group, 0.9, 1.5, 0.6, "#3d5a63", 13.2, 0.75, 18.4);
  addGlowPanel(group, 0.6, 1.0, 13.2, 0.85, 18.72, "#9ed8e0", 0.6);
  box(group, 0.7, 1.3, 0.5, "#b84a42", 36.8, 0.65, 18.5);
  addGlowPanel(group, 0.45, 0.8, 36.8, 0.75, 18.78, "#ffd9a0", 0.7);
  // 电线杆和电线
  for (const x of [4.5, 14.5, 24.5, 34.5]) {
    cylinder(group, 0.09, 0.12, 4.2, "#6a6259", x, 2.1, 18.9);
  }
  for (const y of [3.6, 3.9]) {
    const points = [4.5, 14.5, 24.5, 34.5].map(
      (x) => new THREE.Vector3(x, y, 18.9)
    );
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const line = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color: "#25232a" }));
    group.add(line);
  }
}

function buildNpc(parent, color, x, z, minX, maxX, speed, dir = 1) {
  const npc = new THREE.Group();
  npc.position.set(x, 0, z);
  const body = box(npc, 0.34, 0.5, 0.24, color, 0, 0.62, 0);
  body.castShadow = true;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), mat("#f1d0b8"));
  head.position.y = 1.02;
  head.castShadow = true;
  npc.add(head);
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.38, 6), mat("#4a4a55"));
    leg.position.set(side * 0.08, 0.2, 0);
    leg.castShadow = true;
    npc.add(leg);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.36, 6), mat("#f1d0b8"));
    arm.position.set(side * 0.22, 0.62, 0);
    arm.rotation.z = side * 0.12;
    npc.add(arm);
  }
  npc.userData = { minX, maxX, speed, dir };
  parent.add(npc);
  return npc;
}

function buildCat(parent, x, z, color = "#f4efe4") {
  const cat = new THREE.Group();
  cat.position.set(x, 0, z);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.18, 4, 8), mat(color));
  body.rotation.z = Math.PI / 2;
  body.position.y = 0.16;
  body.castShadow = true;
  cat.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), mat(color));
  head.position.set(0.2, 0.24, 0);
  head.castShadow = true;
  cat.add(head);
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.1, 4), mat(color));
    ear.position.set(0.2 + side * 0.055, 0.34, 0);
    ear.rotation.z = side * 0.18;
    cat.add(ear);
  }
  const tailPivot = new THREE.Group();
  tailPivot.position.set(-0.18, 0.2, 0);
  cat.add(tailPivot);
  const tail = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.03, 0.32, 6),
    mat(color)
  );
  tail.position.y = 0.12;
  tail.rotation.z = 0.5;
  tailPivot.add(tail);
  cat.userData.tail = tailPivot;
  parent.add(cat);
  return cat;
}

function buildAmbient(group) {
  const npcs = [
    buildNpc(group, "#6f8f9c", 6, 12.2, 2.0, 13.0, 0.55),
    buildNpc(group, "#b87a6e", 27, 17.8, 16.0, 34.0, 0.45, -1),
    buildNpc(group, "#8f7fb0", 9, 18.6, 3.0, 12.0, 0.4),
  ];
  const cats = [
    buildCat(group, 37.6, 9.6),
    buildCat(group, 17.0, 26.8, "#d9a06a"),
  ];
  const count = 140;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    positions[i * 3] = 1 + Math.random() * 38;
    positions[i * 3 + 1] = 1.5 + Math.random() * 6;
    positions[i * 3 + 2] = 1 + Math.random() * 28;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const petals = new THREE.Points(
    geometry,
    new THREE.PointsMaterial({
      color: "#f2c1cd",
      size: 0.09,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    })
  );
  group.add(petals);

  function update(dt) {
    for (const npc of npcs) {
      const data = npc.userData;
      npc.position.x += data.speed * data.dir * dt;
      if (npc.position.x >= data.maxX) {
        npc.position.x = data.maxX;
        data.dir = -1;
      } else if (npc.position.x <= data.minX) {
        npc.position.x = data.minX;
        data.dir = 1;
      }
      npc.rotation.y = data.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      npc.position.y = Math.abs(Math.sin(performance.now() * 0.004)) * 0.025;
    }
    for (const cat of cats) {
      const tail = cat.userData.tail;
      tail.rotation.y = Math.sin(performance.now() * 0.003) * 0.25;
    }
    const attr = geometry.getAttribute("position");
    for (let i = 0; i < count; i += 1) {
      attr.array[i * 3 + 1] -= dt * 0.22;
      attr.array[i * 3] += Math.sin(performance.now() * 0.0004 + i) * dt * 0.08;
      if (attr.array[i * 3 + 1] < 0.1) {
        attr.array[i * 3 + 1] = 7.5;
        attr.array[i * 3] = 1 + Math.random() * 38;
        attr.array[i * 3 + 2] = 1 + Math.random() * 28;
      }
    }
    attr.needsUpdate = true;
  }

  return { update };
}

export function createWorld(container) {
  glowMaterials.length = 0;
  const app = container || document.getElementById("app");
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  app.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COLORS.night);
  scene.fog = new THREE.Fog(COLORS.night, 55, 120);

  const camera = new THREE.OrthographicCamera(
    (-ORTHO_HEIGHT / 2) * (window.innerWidth / window.innerHeight),
    (ORTHO_HEIGHT / 2) * (window.innerWidth / window.innerHeight),
    ORTHO_HEIGHT / 2,
    -ORTHO_HEIGHT / 2,
    0.1,
    1000
  );
  camera.position.set(12, 12, 12);
  camera.zoom = BASE_ZOOM;
  camera.lookAt(0, 0.5, 0);
  camera.updateProjectionMatrix();

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0.5, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.enablePan = false;
  controls.minZoom = 14;
  controls.maxZoom = 140;
  controls.minPolarAngle = 0.55;
  controls.maxPolarAngle = 1.34;
  controls.update();

  const ambient = new THREE.AmbientLight("#ffd9b3", 0.6);
  scene.add(ambient);
  const hemi = new THREE.HemisphereLight("#ffd9b3", "#2a2030", 0.35);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight("#fff1d6", 0.8);
  sun.position.set(16, 28, 14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -26;
  sun.shadow.camera.right = 26;
  sun.shadow.camera.top = 26;
  sun.shadow.camera.bottom = -26;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 80;
  sun.shadow.bias = -0.0007;
  scene.add(sun);
  scene.add(sun.target);

  const worldGroup = new THREE.Group();
  worldGroup.position.set(-TOWN_W / 2, 0, -TOWN_D / 2);
  scene.add(worldGroup);

  buildGround(worldGroup);
  buildHome(worldGroup);
  buildKonbini(worldGroup);
  buildKFC(worldGroup);
  buildSchool(worldGroup);
  buildPark(worldGroup);
  buildStation(worldGroup);
  buildShrine(worldGroup);
  buildStreetProps(worldGroup);
  const ambientSystem = buildAmbient(worldGroup);

  const interactables = [];
  function clickZone(x, y, z, w, h, d, action) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    mesh.position.set(x, y, z);
    mesh.userData.herAction = action;
    worldGroup.add(mesh);
    interactables.push(mesh);
    return mesh;
  }
  clickZone(5, 0.8, 3.2, 2.4, 1.4, 1.8, { type: "toggle_sleep" });
  clickZone(11, 0.7, 3.0, 3.4, 1.2, 1.4, {
    type: "command",
    action: "go",
    zone: "living",
    pose: "sit",
    doing: "在沙发上坐下",
  });
  clickZone(5, 0.8, 9.55, 2.0, 1.0, 2.0, {
    type: "command",
    action: "go",
    zone: "kitchen",
    pose: "eat",
    doing: "在餐桌边坐下吃东西",
  });
  clickZone(20, 1.2, 9.0, 2.0, 2.4, 1.0, {
    type: "command",
    action: "go",
    zone: "konbini",
    pose: "stand",
    doing: "在便利店里逛",
  });
  clickZone(30, 2.0, 9.1, 2.5, 1.2, 1.0, {
    type: "command",
    action: "go",
    zone: "kfc",
    pose: "eat",
    doing: "在KFC里吃炸鸡",
  });
  clickZone(27, 1.5, 19.0, 2.0, 3.0, 2.0, {
    type: "command",
    action: "go",
    zone: "school",
    pose: "sit",
    doing: "在教室里上课",
  });
  clickZone(19.2, 0.8, 23.6, 1.6, 1.2, 1.2, {
    type: "command",
    action: "go",
    zone: "park",
    pose: "sit",
    doing: "在公园长椅上坐下",
  });
  clickZone(8, 1.0, 20.8, 3.0, 2.0, 1.5, {
    type: "command",
    action: "go",
    zone: "station",
    pose: "stand",
    doing: "在站台等车",
  });
  clickZone(37, 1.8, 8.1, 3.4, 3.4, 1.2, {
    type: "command",
    action: "go",
    zone: "shrine",
    pose: "stand",
    doing: "在神社参拜",
  });

  const homeLamp = new THREE.PointLight("#ffb46b", 1.2, 7, 2);
  homeLamp.position.set(2.75, 1.0, 2.65);
  worldGroup.add(homeLamp);
  const storeLamp = new THREE.PointLight("#cfeff4", 0.8, 9, 2);
  storeLamp.position.set(20, 2.5, 6.2);
  worldGroup.add(storeLamp);
  const kfcLamp = new THREE.PointLight("#ffcf94", 0.7, 9, 2);
  kfcLamp.position.set(30, 2.5, 6.0);
  worldGroup.add(kfcLamp);
  const stationLamp = new THREE.PointLight("#ffb46b", 0.8, 8, 2);
  stationLamp.position.set(8, 2.2, 22.0);
  worldGroup.add(stationLamp);
  const shrineLamp = new THREE.PointLight("#ffb46b", 0.6, 6, 2);
  shrineLamp.position.set(37, 1.6, 4.6);
  worldGroup.add(shrineLamp);

  const avatarLayer = new THREE.Group();
  avatarLayer.name = "avatar-layer";
  worldGroup.add(avatarLayer);

  let targetLight = 0.3;
  let currentLight = 0.3;

  function setHourLight(value) {
    const numeric = Number(value);
    if (Number.isFinite(numeric)) {
      targetLight = Math.min(1, Math.max(0.15, numeric));
    }
  }

  function update(dt) {
    currentLight += (targetLight - currentLight) * (1 - Math.exp(-2.4 * dt));
    ambient.intensity = 0.25 + currentLight * 0.35;
    hemi.intensity = 0.12 + currentLight * 0.22;
    sun.intensity = 0.18 + currentLight * 0.62;
    homeLamp.intensity = (1 - currentLight) * 1.5 + 0.12;
    storeLamp.intensity = (1 - currentLight) * 0.65 + 0.3;
    kfcLamp.intensity = (1 - currentLight) * 0.55 + 0.25;
    stationLamp.intensity = (1 - currentLight) * 1.2 + 0.2;
    shrineLamp.intensity = (1 - currentLight) * 0.8 + 0.15;
    for (const material of glowMaterials) {
      material.emissiveIntensity = 0.35 + currentLight * 0.85;
    }
    scene.background.setHSL(0.72, 0.2, 0.08 + currentLight * 0.045);
    scene.fog.color.copy(scene.background);
    ambientSystem.update(dt);
    controls.update();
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

  function render() {
    renderer.render(scene, camera);
  }

  window.addEventListener("resize", resize);

  return {
    scene,
    camera,
    renderer,
    controls,
    worldGroup,
    avatarLayer,
    interactables,
    setHourLight,
    update,
    render,
    resize,
  };
}

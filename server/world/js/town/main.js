import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { buildLand, buildSky, applySky } from "./land.js";
import { buildBuildings, buildingAt, SHRINE_HALL } from "./buildings.js";
import { buildInteriors } from "./interiors.js";
import { createNpcs } from "./npcs.js";
import { createCatgirl } from "./catgirl.js";
import { createCalicoCat } from "./cat.js";
import { FURNITURE, furnitureActionLabel } from "./furniture.js";
import { makeRNG, C } from "./kit.js";

const WORLD_BASE = "http://127.0.0.1:8770";
const PAGE_VERSION = 5;
const DAY_SECONDS = 600;
const HOURS_PER_SECOND = 24 / DAY_SECONDS;
const params = new URLSearchParams(location.search);

function realHour() {
  const now = new Date();
  return (
    now.getHours() +
    now.getMinutes() / 60 +
    now.getSeconds() / 3600 +
    now.getMilliseconds() / 3600000
  );
}

function realDateText() {
  const now = new Date();
  const week = ["日", "一", "二", "三", "四", "五", "六"][now.getDay()];
  return `${now.getMonth() + 1}月${now.getDate()}日 · 周${week} · 朝雾町`;
}

let realTimeMode = params.get("hour") === null && params.get("speed") === null;

const $ = (id) => document.getElementById(id);

/* ── 渲染器与场景 ───────────────────────────────────── */
function detectGPU() {
  try {
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2") || probe.getContext("webgl");
    if (!gl) return "no-webgl";
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const name = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    return String(name || "unknown");
  } catch (error) {
    return "unknown";
  }
}

const GPU_NAME = detectGPU();
const SOFTWARE_GPU = /swiftshader|software|llvmpipe|basic render/i.test(GPU_NAME);
const QUALITY_KEY = "asagiri.quality";
const QUALITY_MODES = ["auto", "high", "medium", "low"];
let qualityMode = (() => {
  try {
    const saved = localStorage.getItem(QUALITY_KEY);
    return QUALITY_MODES.includes(saved) ? saved : "auto";
  } catch (error) {
    return "auto";
  }
})();
let targetFPS = 60;

const renderer = new THREE.WebGLRenderer({
  antialias: !SOFTWARE_GPU,
  alpha: true,
  powerPreference: "high-performance",
});
renderer.setPixelRatio(SOFTWARE_GPU ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setClearColor(0x000000, 0);
renderer.shadowMap.enabled = !SOFTWARE_GPU;
renderer.shadowMap.type = SOFTWARE_GPU ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap;
console.log("[town] GPU:", GPU_NAME, "software:", SOFTWARE_GPU);
window.__townPerf = { gpu: GPU_NAME, software: SOFTWARE_GPU };

let perfEl = null;
let perfFrames = 0;
let perfTime = 0;
let perfFps = 0;
if (params.get("perf") === "1") {
  perfEl = document.createElement("div");
  perfEl.id = "perf";
  perfEl.style.cssText =
    "position:fixed;left:12px;bottom:12px;z-index:99999;background:rgba(18,20,28,.82);color:#e8f0ff;" +
    "font:12px/1.55 monospace;padding:8px 10px;border-radius:8px;pointer-events:none;white-space:pre";
  document.body.appendChild(perfEl);
}
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
$("app").appendChild(renderer.domElement);

const town = new THREE.Scene();
town.fog = new THREE.Fog("#cdb4b4", 62, 128);

const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 500);
camera.position.set(8, 30, -24);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 1.2, 8);
controls.enableDamping = true;
controls.dampingFactor = 0.075;
controls.enablePan = false;
controls.minDistance = 5.5;
controls.maxDistance = 90;
controls.minPolarAngle = 0.28;
controls.maxPolarAngle = 1.36;
controls.update();

// 灯光
const hemi = new THREE.HemisphereLight("#a8c4e0", "#4a3a44", 0.72);
town.add(hemi);
const ambient = new THREE.AmbientLight("#a8b6d8", 0.52);
town.add(ambient);
const sun = new THREE.DirectionalLight("#ffd2a0", 1.2);
sun.position.set(28, 42, 40);
sun.castShadow = true;
sun.shadow.mapSize.set(SOFTWARE_GPU ? 1024 : 2048, SOFTWARE_GPU ? 1024 : 2048);
sun.shadow.camera.left = -34;
sun.shadow.camera.right = 34;
sun.shadow.camera.top = 34;
sun.shadow.camera.bottom = -34;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 120;
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.02;
town.add(sun);
const fill = new THREE.DirectionalLight("#8fa8d8", 0.32);
fill.position.set(-24, 20, -22);
town.add(fill);

/* ── 世界 ───────────────────────────────────────────── */
const refs = {
  windowMats: [],
  lampBulbs: [],
  lampLights: [],
  signMats: [],
  sakura: [],
  puddleMats: [],
  steam: [],
  fans: [],
  posters: [],
  drips: [],
  slidingDoors: [],
};
const rng = makeRNG(20260617);

const townRoot = new THREE.Group();
town.add(townRoot);

const skyGroup = new THREE.Group();
town.add(skyGroup);
buildSky(skyGroup, refs);

const land = buildLand(townRoot, refs, rng);
const buildings = buildBuildings(townRoot, refs, rng);

// 地面点击层
const pickPlane = new THREE.Mesh(
  new THREE.PlaneGeometry(56, 56),
  new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
);
pickPlane.rotation.x = -Math.PI / 2;
pickPlane.position.y = 0.145;
townRoot.add(pickPlane);

// 猫娘
const catgirl = createCatgirl();
town.add(catgirl);
catgirl.teleport(-2, 5.4, 0.13);
catgirl.rotation.y = Math.PI;

// 她脚下的柔光标记，方便在鸟瞰时找到她
const marker = new THREE.Mesh(
  new THREE.RingGeometry(0.46, 0.78, 32),
  new THREE.MeshBasicMaterial({
    color: "#f3c8cf",
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
);
marker.rotation.x = -Math.PI / 2;
marker.position.y = 0.035;
catgirl.add(marker);

const beacon = new THREE.Mesh(
  new THREE.OctahedronGeometry(0.13),
  new THREE.MeshBasicMaterial({
    color: "#ffd9e2",
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
);
beacon.position.set(0, 2.2, 0);
catgirl.add(beacon);

const pillar = new THREE.Mesh(
  new THREE.CylinderGeometry(0.04, 0.16, 2.2, 10, 1, true),
  new THREE.MeshBasicMaterial({
    color: "#ffc8d6",
    transparent: true,
    opacity: 0.1,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
);
pillar.position.y = 1.2;
catgirl.add(pillar);

const glowCanvas = document.createElement("canvas");
glowCanvas.width = 64;
glowCanvas.height = 64;
{
  const ctx = glowCanvas.getContext("2d");
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "rgba(255, 240, 244, 0.95)");
  gradient.addColorStop(0.32, "rgba(255, 200, 214, 0.55)");
  gradient.addColorStop(1, "rgba(255, 190, 210, 0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
}
const glowTexture = new THREE.CanvasTexture(glowCanvas);
const herGlow = new THREE.Sprite(
  new THREE.SpriteMaterial({
    map: glowTexture,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
);
herGlow.scale.set(1.05, 1.05, 1);
herGlow.position.y = 2.1;
catgirl.add(herGlow);

// NPC
const npcSystem = createNpcs(town, refs, (x, z) => townGroundHeight(x, z));

/* ── 便利店门口的三花猫（两点半换关东煮时来） ─────────── */
const calicoCat = createCalicoCat();
{
  const cx = -18.6;
  const cz = 5.2;
  calicoCat.group.position.set(cx, townGroundHeight(cx, cz), cz);
  calicoCat.setYaw(Math.PI); // 面朝街道
  calicoCat.setVisible(false);
  town.add(calicoCat.group);
}

// 室内
const interiors = buildInteriors();
let activeScene = town;

/* ── 天气系统 ───────────────────────────────────────── */
const weatherState = {
  kind: "clear",
  label: "晴",
  icon: "☀",
  temp: 18,
  wind: 2,
  wet: false,
  dim: 0,
};

const WEATHER_DIM = {
  clear: 0,
  cloudy: 0.18,
  rain: 0.36,
  heavy_rain: 0.55,
  fog: 0.3,
};

const rainCount = SOFTWARE_GPU ? 520 : 1400;
const rainGeometry = new THREE.BufferGeometry();
const rainPositions = new Float32Array(rainCount * 3);
const rainSpeeds = new Float32Array(rainCount);
for (let i = 0; i < rainCount; i += 1) {
  rainPositions[i * 3] = (Math.random() - 0.5) * 46;
  rainPositions[i * 3 + 1] = Math.random() * 20;
  rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 46;
  rainSpeeds[i] = 0.65 + Math.random() * 0.75;
}
rainGeometry.setAttribute("position", new THREE.BufferAttribute(rainPositions, 3));
const rainMaterial = new THREE.PointsMaterial({
  color: "#cfe2ff",
  size: 0.055,
  transparent: true,
  opacity: 0.66,
  depthWrite: false,
  sizeAttenuation: true,
});
const rain = new THREE.Points(rainGeometry, rainMaterial);
rain.frustumCulled = false;
rain.visible = false;
town.add(rain);

function makeCloudTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  for (let i = 0; i < 7; i += 1) {
    const x = 22 + Math.random() * 84;
    const y = 24 + Math.random() * 24;
    const r = 12 + Math.random() * 16;
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
    gradient.addColorStop(0, "rgba(246, 248, 252, 0.9)");
    gradient.addColorStop(1, "rgba(246, 248, 252, 0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 64);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const cloudGroup = new THREE.Group();
const cloudTexture = makeCloudTexture();
for (let i = 0; i < 10; i += 1) {
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: cloudTexture,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      color: "#e8edf6",
    })
  );
  const angle = (i / 10) * Math.PI * 2 + Math.random() * 0.4;
  const radius = 34 + Math.random() * 12;
  sprite.position.set(
    Math.cos(angle) * radius,
    5 + Math.random() * 5,
    Math.sin(angle) * radius
  );
  sprite.scale.set(12 + Math.random() * 12, 5 + Math.random() * 4, 1);
  sprite.userData.drift = 0.35 + Math.random() * 0.5;
  cloudGroup.add(sprite);
}
town.add(cloudGroup);

function applyWeather(data) {
  if (!data || !data.kind) return;
  weatherState.kind = String(data.kind);
  weatherState.label = data.label || "晴";
  weatherState.icon = data.icon || "";
  weatherState.temp = Number(data.temp) || 18;
  weatherState.wind = Number(data.wind) || 0;
  weatherState.wet = Boolean(data.wet) || /rain/.test(weatherState.kind);
  weatherState.dim = WEATHER_DIM[weatherState.kind] ?? 0.2;
  const label = $("weather-label");
  const icon = $("weather-icon");
  const temp = $("weather-temp");
  const wind = $("weather-wind");
  if (label) label.textContent = weatherState.label;
  if (icon) icon.textContent = weatherState.icon;
  if (temp) temp.textContent = `${Math.round(weatherState.temp)}°C`;
  if (wind) wind.textContent = `风 ${weatherState.wind.toFixed(1)} m/s`;
  const tint = $("weather-tint");
  if (tint) {
    const tints = {
      clear: "transparent",
      cloudy: "rgba(58, 62, 82, 0.16)",
      rain: "rgba(44, 56, 78, 0.28)",
      heavy_rain: "rgba(30, 38, 56, 0.4)",
      fog: "rgba(205, 212, 220, 0.3)",
    };
    tint.style.background = tints[weatherState.kind] || "transparent";
  }
  updateSky(true);
}

const weatherParam = params.get("weather");
const weatherLocked = Boolean(weatherParam);
const initialWeather = (() => {
  if (!weatherParam) return null;
  const fake = {
    clear: ["晴", "☀", 20, 1.2, false],
    cloudy: ["多云", "☁", 17, 2.4, false],
    rain: ["小雨", "🌧", 14, 3.2, true],
    heavy_rain: ["大雨", "⛈", 12, 5.4, true],
    fog: ["薄雾", "🌫", 13, 0.8, false],
  }[weatherParam] || ["小雨", "🌧", 14, 3.2, true];
  return {
    kind: weatherParam,
    label: fake[0],
    icon: fake[1],
    temp: fake[2],
    wind: fake[3],
    wet: fake[4],
  };
})();

async function refreshWeather() {
  if (weatherLocked) return;
  try {
    const response = await fetch(`${WORLD_BASE}/town/weather`);
    const data = await response.json();
    if (data && data.ok) applyWeather(data);
  } catch (error) {
    /* 天气服务暂时不可用时保持上一场天气 */
  }
}

/* ── 她的小金库 ─────────────────────────────────────── */
const economyState = {
  money: null,
  satiety: null,
  working: false,
  inventory: [],
  transactions: [],
};

function satietyWord(value) {
  const satiety = Number(value) || 0;
  if (satiety > 82) return "吃得很饱";
  if (satiety > 58) return "还不饿";
  if (satiety > 34) return "有点想吃点心";
  if (satiety > 16) return "肚子在叫";
  return "饿得没力气了";
}

function renderEconomy(data) {
  if (!data || !data.ok) return;
  economyState.money = data.money;
  economyState.satiety = data.satiety;
  economyState.working = Boolean(data.working);
  economyState.inventory = data.inventory || [];
  economyState.transactions = data.transactions || [];
  const satiety = Math.round(Number(data.satiety) || 0);
  const wallet = $("wallet");
  const satietyText = $("satiety-text");
  const satietyFill = $("satiety-fill");
  if (wallet) wallet.textContent = `¥${data.money}`;
  if (satietyText) satietyText.textContent = `${satiety}`;
  if (satietyFill) satietyFill.style.width = `${Math.max(4, Math.min(100, satiety))}%`;
  const panelWallet = $("panel-wallet");
  if (panelWallet) panelWallet.textContent = `¥${data.money}`;
  const panelSatiety = $("panel-satiety");
  if (panelSatiety) panelSatiety.textContent = `${satiety}/100 · ${satietyWord(satiety)}`;
  const panelWorking = $("panel-working");
  if (panelWorking) {
    panelWorking.textContent = data.working
      ? `打工中 · 还剩 ${Math.ceil((Number(data.work_remaining) || 0) / 60)} 分`
      : "自由活动";
  }
  const inventoryEl = $("panel-inventory");
  if (inventoryEl) {
    inventoryEl.textContent = data.inventory && data.inventory.length
      ? data.inventory.map((item) => `${item.name}×${item.count}`).join("、")
      : "背包空空的";
  }
  const log = $("life-log");
  if (log) {
    log.innerHTML = "";
    for (const item of (data.transactions || []).slice(0, 5)) {
      const row = document.createElement("div");
      const delta = item.amount
        ? `　${item.amount > 0 ? "+" : ""}¥${item.amount}`
        : "";
      row.textContent = `${item.time || ""} ${item.note || item.name || ""}${delta}`;
      log.appendChild(row);
    }
    if (!data.transactions || !data.transactions.length) {
      log.textContent = "今天还没有记账。";
    }
  }
}

async function refreshEconomy() {
  try {
    const response = await fetch(`${WORLD_BASE}/town/economy`);
    const data = await response.json();
    if (data && data.ok) renderEconomy(data);
  } catch (error) {
    /* 小世界服务不可用时先不显示 */
  }
}

let lastEconomyAction = 0;

async function economyAction(action, food = "") {
  const now = performance.now();
  if (now - lastEconomyAction < 900) return null;
  lastEconomyAction = now;
  const body = { action };
  if (food) body.food = food;
  if (action === "buy") body.qty = 1;
  try {
    const response = await fetch(`${WORLD_BASE}/town/economy`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await response.json();
    if (data && data.economy) renderEconomy(data.economy);
    if (data && data.msg) toast(data.msg);
    return data;
  } catch (error) {
    toast("小世界那边没有回应");
    return null;
  }
}

/* ── 合并描边，减少 draw call ───────────────────────── */
function mergeGroupOutlines(group) {
  const lines = [];
  group.traverse((obj) => {
    if (obj.isLineSegments && obj.userData.outline) lines.push(obj);
  });
  if (lines.length < 2) return;
  const buckets = new Map();
  for (const line of lines) {
    const material = line.material;
    if (!material) continue;
    const key = `${material.color ? material.color.getHexString() : "x"}|${
      material.opacity ?? 1
    }`;
    if (!buckets.has(key)) buckets.set(key, { material, geometries: [] });
    line.updateWorldMatrix(true, false);
    const geometry = line.geometry.clone();
    geometry.applyMatrix4(line.matrixWorld);
    buckets.get(key).geometries.push(geometry);
    if (line.parent) line.parent.remove(line);
    line.geometry.dispose();
  }
  for (const { material, geometries } of buckets.values()) {
    const merged = mergeGeometries(geometries, false);
    for (const geometry of geometries) geometry.dispose();
    if (!merged) continue;
    const mergedLine = new THREE.LineSegments(merged, material);
    mergedLine.userData.outline = true;
    group.add(mergedLine);
  }
}

for (const building of buildings) mergeGroupOutlines(building.group);
for (const room of Object.values(interiors.rooms)) mergeGroupOutlines(room.group);

/* ── 合并静态网格，减少 draw call ───────────────────── */
const animatedRoots = new Set();
if (refs.trainGroup) animatedRoots.add(refs.trainGroup);
for (const gate of refs.gates || []) animatedRoots.add(gate.pivot);
for (const tree of refs.sakura || []) animatedRoots.add(tree);
for (const fan of refs.fans || []) animatedRoots.add(fan);
for (const steam of refs.steam || []) animatedRoots.add(steam.mesh);
for (const drip of refs.drips || []) animatedRoots.add(drip.mesh);
for (const poster of refs.posters || []) animatedRoots.add(poster);
for (const door of refs.slidingDoors || []) {
  animatedRoots.add(door.left);
  animatedRoots.add(door.right);
}
if (refs.petals && refs.petals.mesh) animatedRoots.add(refs.petals.mesh);
for (const koi of refs.koi || []) {
  animatedRoots.add(koi.group);
  if (koi.tail) animatedRoots.add(koi.tail);
}
for (const swing of refs.swings || []) animatedRoots.add(swing.pivot);
for (const bird of refs.pigeons || []) animatedRoots.add(bird.group);
if (refs.clockHands) {
  animatedRoots.add(refs.clockHands.minuteHand);
  animatedRoots.add(refs.clockHands.hourHand);
}

const animatedMaterials = new Set();
for (const key of ["windowMats", "signMats", "lampBulbs", "puddleMats"]) {
  for (const material of refs[key] || []) animatedMaterials.add(material);
}
for (const gate of refs.gates || []) {
  for (const material of gate.mats || []) animatedMaterials.add(material);
}

function isMergeableMesh(mesh) {
  if (!mesh.isMesh || mesh.isInstancedMesh || mesh.isSkinnedMesh) return false;
  if (animatedRoots.has(mesh)) return false;
  if (!mesh.geometry || !mesh.material || Array.isArray(mesh.material)) return false;
  if (mesh.material.transparent || mesh.material.map) return false;
  if (animatedMaterials.has(mesh.material)) return false;
  if (mesh.userData.label || mesh.userData.interactive) return false;
  if (mesh.userData.floorPick || mesh.userData.doorId) return false;
  if (mesh.visible === false) return false;
  return true;
}

function mergeStaticTree(root) {
  function isBoundary(node) {
    return Boolean(node.userData.label || animatedRoots.has(node) || node.userData.noMerge);
  }

  function mergeList(parent, meshes) {
    if (meshes.length < 2) return;
    const buckets = new Map();
    for (const mesh of meshes) {
      let geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      mesh.updateWorldMatrix(true, false);
      parent.updateWorldMatrix(true, false);
      const local = new THREE.Matrix4()
        .copy(parent.matrixWorld)
        .invert()
        .multiply(mesh.matrixWorld);
      geometry.applyMatrix4(local);
      const attributes = Object.keys(geometry.attributes).sort().join(",");
      const key = `${mesh.material.uuid}|${attributes}`;
      if (!buckets.has(key)) {
        buckets.set(key, { material: mesh.material, geometries: [], sources: [] });
      }
      buckets.get(key).geometries.push(geometry);
      buckets.get(key).sources.push(mesh);
    }
    let mergedCount = 0;
    for (const bucket of buckets.values()) {
      if (bucket.geometries.length < 2) {
        for (const geometry of bucket.geometries) geometry.dispose();
        continue;
      }
      const merged = mergeGeometries(bucket.geometries, false);
      for (const geometry of bucket.geometries) geometry.dispose();
      if (!merged) continue;
      const mesh = new THREE.Mesh(merged, bucket.material);
      mesh.castShadow = bucket.sources.some((source) => source.castShadow);
      mesh.receiveShadow = true;
      for (const source of bucket.sources) {
        if (source.parent) source.parent.remove(source);
      }
      parent.add(mesh);
      mergedCount += 1;
    }
    return mergedCount;
  }

  function processNode(node) {
    const candidates = [];
    function collect(child) {
      if (child.isMesh) {
        if (isMergeableMesh(child)) candidates.push(child);
        return;
      }
      if (isBoundary(child)) {
        processNode(child);
        return;
      }
      for (const grand of child.children) collect(grand);
    }
    for (const child of [...node.children]) collect(child);
    return mergeList(node, candidates);
  }

  return processNode(root);
}

function countMeshes(root) {
  let count = 0;
  root.traverse((obj) => {
    if (obj.isMesh && obj.visible !== false) count += 1;
  });
  return count;
}

const meshCountBefore = countMeshes(townRoot);
mergeStaticTree(townRoot);
let mergedRooms = 0;
for (const room of Object.values(interiors.rooms)) mergedRooms += mergeStaticTree(room.group);
console.log(
  "[town] static mesh merge:",
  meshCountBefore,
  "→",
  countMeshes(townRoot),
  "| interior merged:",
  mergedRooms
);

/* ── 画质与性能 ─────────────────────────────────────── */
function effectiveQuality() {
  if (qualityMode === "auto") return SOFTWARE_GPU ? "low" : "high";
  return qualityMode;
}

function applyQuality(mode) {
  qualityMode = QUALITY_MODES.includes(mode) ? mode : "auto";
  try {
    localStorage.setItem(QUALITY_KEY, qualityMode);
  } catch (error) {
    /* 忽略隐私模式下的存储错误 */
  }
  const effective = effectiveQuality();
  const ratio =
    effective === "high"
      ? Math.min(window.devicePixelRatio || 1, 1.5)
      : effective === "medium"
        ? Math.min(window.devicePixelRatio || 1, 1.2)
        : 1;
  renderer.setPixelRatio(ratio);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = effective !== "low";
  if (sun.shadow.map) {
    sun.shadow.map.dispose();
    sun.shadow.map = null;
  }
  const shadowSize = effective === "high" ? 2048 : 1024;
  sun.shadow.mapSize.set(shadowSize, shadowSize);

  const outlines = effective !== "low";
  const roots = [townRoot, ...Object.values(interiors.rooms).map((room) => room.group)];
  for (const root of roots) {
    root.traverse((obj) => {
      if (obj.userData && obj.userData.outline) obj.visible = outlines;
    });
  }
  for (const light of refs.lampLights || []) light.visible = effective !== "low";

  targetFPS = effective === "high" ? 60 : effective === "medium" ? 45 : 30;
  const button = $("btn-quality");
  if (button) {
    const label = effective === "high" ? "高" : effective === "medium" ? "中" : "低";
    button.textContent = qualityMode === "auto" ? `画质 自动(${label})` : `画质 ${label}`;
    button.classList.toggle("active", effective !== "low");
  }
}

const qualityParam = params.get("quality");
applyQuality(QUALITY_MODES.includes(qualityParam) ? qualityParam : qualityMode);

/* ── 状态 ───────────────────────────────────────────── */
const saved = (() => {
  try {
    return JSON.parse(localStorage.getItem("asagiri.her") || "{}");
  } catch (error) {
    return {};
  }
})();

const state = {
  hour: realHour(),
  day: new Date().getDate(),
  speed: 1,
  inside: null,
  doing: "",
  outfit: "",
  sleeping: false,
  working: false,
  furniture: "",
  swinging: false,
  moodText: "",
  fp: false,
  dialogue: false,
  follow: false,
  affection: typeof saved.affection === "number" ? saved.affection : 62,
  energy: typeof saved.energy === "number" ? saved.energy : 80,
  lastAction: 0,
  lastInteraction: performance.now(),
  lastThought: performance.now(),
  hintUntil: performance.now() + 9000,
  choicePage: 0,
};

let townLabels = [];
let roomLabels = [];
collectLabels(townRoot, townLabels);
for (const [id, room] of Object.entries(interiors.rooms)) {
  collectLabels(room.group, roomLabels, id);
}

function collectLabels(root, out, roomId = "") {
  root.traverse((obj) => {
    if (obj.userData && obj.userData.label && !obj.userData.outline) {
      if (roomId) obj.userData.roomId = roomId;
      out.push(obj);
    }
  });
}

/* ── 地面高度与碰撞 ─────────────────────────────────── */
function townGroundHeight(x, z) {
  if (x > 1.9 && x < 6.1 && z > 16.1 && z < 20.9) return 0.77;
  if (x > -19.2 && x < -16.8 && z > 16.1 && z < 20.9) return 0.76;
  if (x > 7.3 && x < 20.7 && z > -24.4 && z < -22.4) return 0.57;
  if (z > 20.5 && z < 21.1) return 0.32;
  if (z > 16.2 && z < 16.8) return 0.3;
  return 0.13;
}

function groundHeight() {
  if (state.inside) return 0.035;
  return townGroundHeight(catgirl.position.x, catgirl.position.z);
}

function canWalk(x, z) {
  if (state.inside) {
    const room = interiors.rooms[state.inside];
    return Math.abs(x) < room.w / 2 - 0.55 && Math.abs(z) < room.d / 2 - 0.5;
  }
  if (x < -26.4 || x > 26.4 || z < -26.4 || z > 26.4) return false;
  if (x > SHRINE_HALL.x1 && x < SHRINE_HALL.x2 && z > SHRINE_HALL.z1 && z < SHRINE_HALL.z2) return false;
  const building = buildingAt(x, z, 0.18);
  if (building) return false;
  if (z > 16.55 && z < 20.45) {
    const onBridge = x > 1.9 && x < 6.1;
    const onFoot = x > -19.2 && x < -16.8;
    if (!onBridge && !onFoot) return false;
  }
  if (z < -23.6 && z > -26.4) {
    if (!(x > 1.9 && x < 6.1)) return false;
  }
  return true;
}

/* ── 天空与昼夜 ─────────────────────────────────────── */
let lastSkyHour = -99;
const colors = {};

function updateSky(force = false) {
  if (!force && Math.abs(state.hour - lastSkyHour) < 0.004) return;
  lastSkyHour = state.hour;
  Object.assign(colors, applySky(town, refs, state.hour, sun, hemi, ambient));
  const dim = weatherState.dim;
  if (dim > 0 && colors.top && colors.bottom) {
    colors.top.lerp(new THREE.Color("#646c7d"), dim);
    colors.bottom.lerp(new THREE.Color("#9aa3ad"), dim * 0.85);
  }
  if (dim > 0) {
    const wet = weatherState.kind === "rain" || weatherState.kind === "heavy_rain";
    town.fog.color.set(
      wet ? "#96a3b4" : weatherState.kind === "fog" ? "#c9cdd4" : "#b6aeb8"
    );
    town.fog.near = weatherState.kind === "fog" ? 26 : 42;
    town.fog.far = weatherState.kind === "heavy_rain" ? 78 : 104;
    sun.intensity *= 1 - dim * 0.72;
    hemi.intensity *= 1 - dim * 0.22;
  } else {
    town.fog.color.set("#cdb4b4");
    town.fog.near = 62;
    town.fog.far = 128;
  }
  const skyEl = $("sky");
  if (skyEl && colors.top && colors.bottom) {
    const top = colors.top.getStyle();
    const mid = colors.top.clone().lerp(colors.bottom, 0.34).getStyle();
    const bottom = colors.bottom.getStyle();
    skyEl.style.background = `linear-gradient(180deg, ${top} 0%, ${mid} 42%, ${bottom} 100%)`;
  }
  const hour = state.hour;
  let night = 0;
  if (hour >= 18.4 || hour <= 5.4) night = 1;
  else if (hour > 17.2) night = (hour - 17.2) / 1.2;
  else if (hour < 6.6) night = Math.max(0, (6.6 - hour) / 1.2);
  night = Math.max(0, Math.min(1, night));

  for (const mat of refs.windowMats) {
    mat.emissiveIntensity = 0.24 + night * 0.76;
  }
  for (const mat of refs.lampBulbs) {
    mat.emissiveIntensity = 0.1 + night * 1.6;
  }
  for (const light of refs.lampLights) {
    light.intensity = night * 1.25;
  }
  for (const mat of refs.signMats) {
    mat.emissiveIntensity = 0.28 + night * 0.6;
  }
  const wetGround = weatherState.kind === "rain" || weatherState.kind === "heavy_rain";
  for (const mat of refs.puddleMats) {
    mat.emissiveIntensity = (0.12 + night * 0.35) * (wetGround ? 1.8 : 1);
  }

  // 自动门
  const doorPhase = (performance.now() / 1000) % 26;
  const open = doorPhase > 9 && doorPhase < 12.5 && !state.inside;
  const amount = open ? 0.85 : 0;
  for (const door of refs.slidingDoors || []) {
    const left = door.baseX - 1.18 + amount;
    const right = door.baseX + 1.18 - amount;
    door.left.position.x += (left - door.left.position.x) * 0.08;
    door.right.position.x += (right - door.right.position.x) * 0.08;
  }
}

/* ── 环境小动效 ─────────────────────────────────────── */
function updateAmbient(t, dt) {
  for (const fan of refs.fans || []) {
    fan.rotation.z += dt * 4.2;
  }
  for (const steam of refs.steam || []) {
    if (steam.baseY === undefined) steam.baseY = steam.mesh.position.y;
    const k = (t * 0.32 + steam.phase) % 1;
    steam.mesh.position.y = steam.baseY + k * 0.8;
    steam.mesh.material.opacity = Math.sin(k * Math.PI) * 0.24;
  }
  for (const poster of refs.posters || []) {
    poster.rotation.z =
      (poster.userData.baseRotZ || 0) +
      Math.sin(t * 1.5 + (poster.userData.phase || 0)) * 0.045;
  }
  for (const drip of refs.drips || []) {
    if (drip.baseY === undefined) drip.baseY = drip.mesh.position.y;
    const k = (t * 0.45 + drip.phase) % 1;
    drip.mesh.position.y = drip.baseY - k * 0.45;
    drip.mesh.material.opacity = k < 0.72 ? 0.7 : 0;
  }
}

/* ── 天气画面：雨丝、云、伞 ─────────────────────────── */
function updateWeatherVisuals(t, dt) {
  const raining = weatherState.wet && !state.inside;
  rain.visible = raining;
  if (raining) {
    const heavy = weatherState.kind === "heavy_rain";
    const fall = heavy ? 21 : 14;
    const drift = weatherState.wind * 0.08;
    const positions = rainGeometry.attributes.position;
    const array = positions.array;
    for (let i = 0; i < rainCount; i += 1) {
      const yIndex = i * 3 + 1;
      array[yIndex] -= fall * rainSpeeds[i] * dt;
      array[i * 3] += drift * dt;
      if (array[yIndex] < 0.1) {
        array[yIndex] = 18 + Math.random() * 5;
        array[i * 3] = (Math.random() - 0.5) * 46;
        array[i * 3 + 2] = (Math.random() - 0.5) * 46;
      }
    }
    positions.needsUpdate = true;
    rainMaterial.opacity = heavy ? 0.86 : 0.62;
    rainMaterial.size = heavy ? 0.075 : 0.055;
    rain.position.set(catgirl.position.x, 0, catgirl.position.z);
  }
  catgirl.setUmbrella(raining);

  const cloudOpacity =
    weatherState.kind === "clear"
      ? 0.06
      : weatherState.kind === "cloudy"
        ? 0.3
        : weatherState.kind === "fog"
          ? 0.2
          : 0.42;
  for (const sprite of cloudGroup.children) {
    sprite.position.x += sprite.userData.drift * dt;
    if (sprite.position.x > 50) sprite.position.x = -50;
    sprite.material.opacity += (cloudOpacity - sprite.material.opacity) * Math.min(1, dt * 0.9);
  }
}

/* ── 镜头控制 ───────────────────────────────────────── */
let tween = null;

function startCameraTween(position, target, duration = 0.85) {
  tween = {
    fromPos: camera.position.clone(),
    toPos: position.clone(),
    fromTarget: controls.target.clone(),
    toTarget: target.clone(),
    t: 0,
    duration,
  };
  controls.enabled = false;
}

function cameraSpotClear(x, z, y) {
  if (x < -26.4 || x > 26.4 || z < -26.4 || z > 26.4) return false;
  if (
    x > SHRINE_HALL.x1 &&
    x < SHRINE_HALL.x2 &&
    z > SHRINE_HALL.z1 &&
    z < SHRINE_HALL.z2 &&
    y < 5.5
  ) {
    return false;
  }
  const def = buildingAt(x, z, 0.35);
  return !def || y > def.height + 0.9;
}

function focusOnHer(distance = 12, height = 6.5) {
  if (state.fp) return;
  const p = catgirl.position;
  const base = new THREE.Vector3(camera.position.x - p.x, 0, camera.position.z - p.z);
  if (base.lengthSq() < 0.01) base.set(0, 0, 1);
  base.normalize();
  const candidates = [base];
  const startAngle = Math.atan2(base.z, base.x);
  for (let i = 1; i < 8; i += 1) {
    const angle = startAngle + (i * Math.PI) / 4;
    candidates.push(new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle)));
  }
  let chosen = base;
  for (const dir of candidates) {
    const x = p.x + dir.x * distance;
    const z = p.z + dir.z * distance;
    if (cameraSpotClear(x, z, p.y + height)) {
      chosen = dir;
      break;
    }
  }
  const pos = new THREE.Vector3(p.x + chosen.x * distance, p.y + height, p.z + chosen.z * distance);
  startCameraTween(pos, new THREE.Vector3(p.x, p.y + 0.8, p.z), 0.9);
  state.follow = true;
}

function enterFirstPerson() {
  if (state.fp) return;
  state.fp = true;
  tween = null;
  catgirl.visible = false;
  controls.enabled = false;
  state.yaw = catgirl.rotation.y;
  state.pitch = -0.04;
  $("btn-view").textContent = "回到上帝视角";
  $("btn-view").classList.add("active");
  $("eye-hint").classList.add("show");
  setTimeout(() => $("eye-hint").classList.remove("show"), 4200);
}

function exitFirstPerson() {
  if (!state.fp) return;
  state.fp = false;
  catgirl.visible = true;
  controls.enabled = true;
  $("btn-view").textContent = "她的眼睛";
  $("btn-view").classList.remove("active");
  $("eye-hint").classList.remove("show");
  if (state.inside) {
    controls.target.set(0, 0.9, -0.4);
    camera.position.set(0, 7.2, 13.2);
    controls.enabled = true;
    state.follow = false;
    controls.update();
  } else {
    state.follow = true;
    focusOnHer();
  }
}

/* ── 进入 / 离开建筑 ────────────────────────────────── */
let entering = false;
let pendingEnter = null;

function requestEnter(id) {
  if (id === "shrine") {
    openDialogue();
    doAction("shrine");
    return;
  }
  const building = buildings.find((item) => item.id === id);
  if (!building) return;
  const distance = Math.hypot(building.door.x - catgirl.position.x, building.door.z - catgirl.position.z);
  if (distance < 3.0) {
    enterBuilding(id);
    return;
  }
  pendingEnter = id;
  walkTo(building.door.x, building.door.z);
  toast(`走去${building.short}……`);
}

async function enterBuilding(id) {
  if (state.inside || entering) return;
  const building = buildings.find((item) => item.id === id);
  if (id === "shrine") {
    openDialogue();
    doAction("shrine");
    return;
  }
  if (!building) return;
  if (state.fp) exitFirstPerson();
  entering = true;
  tween = null;
  $("fade").classList.add("show");
  await sleep(460);
  const room = interiors.rooms[id];
  if (!room) {
    entering = false;
    $("fade").classList.remove("show");
    return;
  }
  state.inside = id;
  town.remove(catgirl);
  room.group.add(catgirl);
  catgirl.position.set(room.spawn.x, 0.035, room.spawn.z);
  catgirl.setYaw(Math.PI);
  catgirl.setPlatform(null);
  catgirl.setGroundY(0.035, true);
  catgirl.setSleeping(false);
  catgirl.setEating(false);
  catgirl.setWorking(false);
  catgirl.setSwinging(false);
  state.sleeping = false;
  state.working = false;
  state.furniture = "";
  state.swinging = false;
  catgirl.setPose("stand", { instant: true });
  room.group.visible = true;
  activeScene = interiors.scene;
  controls.minDistance = 3.2;
  controls.maxDistance = 20;
  controls.maxPolarAngle = 1.32;
  controls.target.set(0, 0.9, -0.4);
  camera.position.set(0, 7.2, 13.2);
  controls.enabled = true;
  state.follow = false;
  $("fade").classList.remove("show");
  entering = false;
  toast(`进入 ${room.name}`);
  whisper(`……这里就是${room.name}。`);
  catgirl.setExpression("neutral");
  buildChoices();
  updateSky(true);
  refreshPerception();
}

async function exitBuilding() {
  if (!state.inside || entering) return;
  const id = state.inside;
  const building = buildings.find((item) => item.id === id);
  entering = true;
  $("fade").classList.add("show");
  await sleep(440);
  const room = interiors.rooms[id];
  if (room) {
    room.group.remove(catgirl);
    room.group.visible = false;
  }
  town.add(catgirl);
  const outside = building ? building.outside : { x: -2, z: 5.4 };
  catgirl.position.set(outside.x, townGroundHeight(outside.x, outside.z), outside.z);
  catgirl.setPlatform(null);
  catgirl.setGroundY(townGroundHeight(outside.x, outside.z), true);
  catgirl.setSleeping(false);
  catgirl.setEating(false);
  catgirl.setWorking(false);
  catgirl.setSwinging(false);
  state.sleeping = false;
  state.working = false;
  state.furniture = "";
  state.swinging = false;
  const outYaw = building && building.front === "max" ? 0 : Math.PI;
  catgirl.setYaw(outYaw);
  if (state.fp) {
    state.yaw = outYaw;
  }
  state.inside = null;
  activeScene = town;
  controls.minDistance = 7;
  controls.maxDistance = 86;
  controls.maxPolarAngle = 1.36;
  $("fade").classList.remove("show");
  entering = false;
  toast(building ? `离开 ${building.name}` : "回到街上");
  updateSky(true);
  state.follow = true;
  focusOnHer(11, 5.8);
  refreshPerception();
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/* ── 提示与对话 ─────────────────────────────────────── */
let toastTimer = 0;
function toast(text) {
  const el = $("toast");
  el.textContent = text;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
}

const whispers = [];
function whisper(text) {
  const line = document.createElement("div");
  line.className = "whisper-line";
  line.textContent = text;
  $("whisper").appendChild(line);
  whispers.push(line);
  if (whispers.length > 3) {
    const old = whispers.shift();
    old.remove();
  }
  setTimeout(() => {
    line.style.opacity = "0";
    line.style.transition = "opacity 0.6s ease";
    setTimeout(() => line.remove(), 700);
  }, 7000);
}

const LINES = {
  pet: ["诶……耳朵那里，有点痒。", "再摸一会儿，也可以。", "唔……被摸头的时候，会想眯眼睛。"],
  chat: [
    "今天的风，有樱花的味道。",
    "你看，河面上的花瓣一直在打转。",
    "我刚刚在想，傍晚是不是来得太早了一点。",
  ],
  hug: ["……嗯，抱一会儿。", "你的心跳，好近。", "这样的话，我就不想动了。"],
  feed: ["谢谢。这个很好吃。", "唔，甜甜的。", "下次也买这个吧。"],
  sakura: ["樱花落下来的速度，是秒速五厘米哦。", "风一吹，整条河都在下雪。", "我想在这里多站一会儿。"],
  shrine: ["合掌……希望明天也是好天气。", "绘马上写的愿望，会实现吗？"],
  coffee: ["有一点苦，但是很香。", "窗边的位置，能看见河。"],
  bread: ["刚出炉的面包，咬下去会响。", "分你一半吧。"],
  flower: ["是给我的吗……我会好好拿着的。", "这个颜色，像傍晚的天。"],
  ramen: ["吸溜——好吃。", "汤是热的，小心烫。"],
  home: ["那我先回去了。", "房间里有晒过太阳的味道。"],
};

function randomLine(key, extra = "") {
  const list = LINES[key] || LINES.chat;
  const line = list[Math.floor(Math.random() * list.length)];
  return extra ? `${line}<br><em>${extra}</em>` : line;
}

const ROOM_MOODS = {
  konbini: "在货架间闲逛",
  cafe: "在咖啡香里发呆",
  bookstore: "在翻书",
  bakery: "在看刚出炉的面包",
  flower: "在看花",
  pharmacy: "在等药",
  ramen: "在吃面",
  post: "在寄信",
  clinic: "在候诊",
  school: "在教室里",
  station: "在等电车",
  apartment: "在房间里",
  library: "在看书",
};

function currentMood() {
  if (economyState.satiety !== null && economyState.satiety < 20) return "肚子饿得咕咕叫";
  if (state.working) return "在便利店打工";
  if (state.sleeping) return "缩在被窝里";
  if (state.inside === "apartment" && catgirl.getPose() === "lie") return "躺在床上休息";
  if (state.energy < 24) return "有点困了";
  if (state.affection > 85) return "想黏着你";
  if (nearSakura()) return "在看樱花";
  if (state.inside) return ROOM_MOODS[state.inside] || "在屋里";
  if (state.hour >= 18.2) return "望着黄昏的街道";
  return "慢吞吞地走着";
}

function updateMoodUI() {
  $("mood-text").textContent = currentMood();
  $("affection-fill").style.width = `${Math.max(4, Math.min(100, state.affection))}%`;
}

function nearSakura() {
  if (state.inside) return false;
  const x = catgirl.position.x;
  const z = catgirl.position.z;
  for (const tree of refs.sakura) {
    if (Math.hypot(tree.position.x - x, tree.position.z - z) < 5.5) return true;
  }
  return false;
}

function nearShrine() {
  return !state.inside && Math.hypot(catgirl.position.x - 11.5, catgirl.position.z - 22) < 6.5;
}

function nearApartment() {
  return !state.inside && Math.hypot(catgirl.position.x + 6.5, catgirl.position.z - 21) < 7;
}

function buildChoices() {
  const list = [];
  list.push({ id: "pet", label: "摸摸头" });
  list.push({ id: "chat", label: "聊聊天" });
  list.push({ id: "hug", label: "抱抱她" });
  list.push({ id: "feed", label: "喂她吃点心" });
  if (nearSakura()) list.push({ id: "sakura", label: "一起看樱花" });
  if (nearShrine()) list.push({ id: "shrine", label: "一起参拜" });
  if (state.inside === "cafe") list.push({ id: "coffee", label: "请她喝咖啡" });
  if (state.inside === "bakery") list.push({ id: "bread", label: "买个面包" });
  if (state.inside === "flower") list.push({ id: "flower", label: "送她一束花" });
  if (state.inside === "ramen") list.push({ id: "ramen", label: "请她吃拉面" });
  if (state.inside === "apartment" || nearApartment()) list.push({ id: "home", label: "回房间休息" });

  const container = $("choices");
  container.innerHTML = "";
  const perPage = 4;
  const pages = Math.max(1, Math.ceil(list.length / perPage));
  const page = state.choicePage % pages;
  const slice = list.slice(page * perPage, page * perPage + perPage);
  const marks = ["①", "②", "③", "④"];
  slice.forEach((item, index) => {
    const button = document.createElement("button");
    button.className = "choice";
    button.innerHTML = `<b>${marks[index]}</b>${item.label}`;
    button.addEventListener("click", () => doAction(item.id));
    container.appendChild(button);
  });
  if (pages > 1) {
    const more = document.createElement("button");
    more.className = "choice more";
    more.textContent = "更多……";
    more.addEventListener("click", () => {
      state.choicePage = (state.choicePage + 1) % pages;
      buildChoices();
    });
    container.appendChild(more);
  }
}

function openDialogue(line) {
  state.dialogue = true;
  $("dialogue").classList.add("open");
  $("dialogue-line").innerHTML = line || randomLine("chat");
  buildChoices();
  catgirl.setLookAt(camera.position.x, camera.position.z, 6);
  state.lastInteraction = performance.now();
}

function closeDialogue() {
  state.dialogue = false;
  $("dialogue").classList.remove("open");
}

function updateDialogueLine(html) {
  $("dialogue-line").innerHTML = html;
}

function bumpAffection(delta) {
  state.affection = Math.max(0, Math.min(100, state.affection + delta));
  saveHer();
  updateMoodUI();
}

function bumpEnergy(delta) {
  state.energy = Math.max(0, Math.min(100, state.energy + delta));
  saveHer();
}

function saveHer() {
  try {
    localStorage.setItem(
      "asagiri.her",
      JSON.stringify({ affection: state.affection, energy: state.energy })
    );
  } catch (error) {
    /* 忽略存储失败 */
  }
}

function postInteraction(action) {
  fetch(`${WORLD_BASE}/interact`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action }),
  }).catch(() => {});
}

function doAction(id) {
  const now = performance.now();
  if (now - state.lastAction < 450) return;
  state.lastAction = now;
  state.lastInteraction = now;
  const extra = [];

  switch (id) {
    case "pet":
      catgirl.react("pet");
      catgirl.setExpression("happy");
      bumpAffection(4);
      bumpEnergy(2);
      spawnHearts(4);
      updateDialogueLine(randomLine("pet", "她眯起眼睛，尾巴轻轻扫过你的手。"));
      postInteraction("pet");
      break;
    case "chat": {
      const hour = state.hour;
      let line = randomLine("chat");
      if (hour >= 18) line = "傍晚的风很舒服。<br><em>她把被风吹乱的头发别到耳后。</em>";
      else if (hour >= 12) line = "阳光有点晃眼，我们去树荫下面吧。";
      else if (hour < 9) line = "早上好……我刚刚才醒。";
      updateDialogueLine(line);
      catgirl.setExpression("neutral");
      bumpAffection(1);
      break;
    }
    case "hug":
      catgirl.react("hug");
      catgirl.setExpression("shy");
      bumpAffection(6);
      spawnHearts(6);
      updateDialogueLine(randomLine("hug", "她没有躲，反而往你这边靠了靠。"));
      postInteraction("hug");
      break;
    case "feed":
      catgirl.react("feed");
      catgirl.setExpression("happy");
      bumpAffection(3);
      bumpEnergy(16);
      spawnHearts(3);
      updateDialogueLine(randomLine("feed", "体力恢复了一些。"));
      postInteraction("feed");
      economyAction("feed", "onigiri");
      break;
    case "sakura":
      catgirl.react("happy");
      bumpAffection(4);
      spawnHearts(5);
      updateDialogueLine(randomLine("sakura", "花瓣落在她的发梢上。"));
      break;
    case "shrine": {
      const fortunes = ["大吉", "中吉", "小吉", "吉", "末吉", "大吉"];
      const fortune = fortunes[Math.floor(Math.random() * fortunes.length)];
      bumpAffection(3);
      updateDialogueLine(
        `她摇响铃，合掌，然后抽出一张签。<br><em>「${fortune}」——她把签纸折好，放进袖口。</em>`
      );
      break;
    }
    case "coffee":
      bumpAffection(4);
      bumpEnergy(8);
      catgirl.setExpression("happy");
      economyAction("feed", "coffee");
      updateDialogueLine(randomLine("coffee", "她双手捧着杯子，指尖暖了一点。"));
      break;
    case "bread":
      bumpAffection(3);
      bumpEnergy(12);
      catgirl.setExpression("happy");
      economyAction("feed", "bread");
      updateDialogueLine(randomLine("bread", "纸袋上还留着烤箱的温度。"));
      break;
    case "flower":
      bumpAffection(5);
      catgirl.setExpression("shy");
      spawnHearts(5);
      updateDialogueLine(randomLine("flower", "她把花抱在怀里，低头闻了闻。"));
      break;
    case "ramen":
      bumpAffection(4);
      bumpEnergy(20);
      catgirl.setExpression("happy");
      economyAction("feed", "ramen");
      updateDialogueLine(randomLine("ramen", "她把碗里的汤喝得干干净净。"));
      break;
    case "home":
      if (state.inside === "apartment") {
        catgirl.moveTo(-1.9, -0.7, 1200).then(() => {
          catgirl.setPose("lie");
          catgirl.setPlatform(0.62);
          catgirl.setExpression("sleepy");
          state.energy = 100;
          saveHer();
          whisper("她钻进被窝，只露出耳朵。");
        });
        updateDialogueLine("她走到床边，钻进被窝，只露出耳朵。<br><em>「晚安……明天再一起看樱花吧。」</em>");
      } else if (nearApartment()) {
        closeDialogue();
        enterBuilding("apartment");
        setTimeout(() => {
          catgirl.moveTo(-1.9, -0.7, 900).then(() => {
            catgirl.setPose("lie");
            catgirl.setPlatform(0.62);
            catgirl.setExpression("sleepy");
            state.energy = 100;
            saveHer();
            whisper("她回到房间，缩进了被窝。");
          });
        }, 900);
      } else {
        updateDialogueLine("要回公寓的话，得先走到河边那栋楼。<br><em>她指了指樱花树后面的方向。</em>");
      }
      break;
    default:
      updateDialogueLine(randomLine("chat"));
  }
  updateMoodUI();
  buildChoices();
  refreshPerception();
  if (extra.length) whisper(extra.join(" "));
}

/* ── 爱心粒子 ───────────────────────────────────────── */
let heartTexture = null;
const hearts = [];

function getHeartTexture() {
  if (heartTexture) return heartTexture;
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#f2a7b7";
  ctx.beginPath();
  ctx.moveTo(32, 56);
  ctx.bezierCurveTo(2, 36, 6, 12, 22, 12);
  ctx.bezierCurveTo(28, 12, 32, 18, 32, 22);
  ctx.bezierCurveTo(32, 18, 36, 12, 42, 12);
  ctx.bezierCurveTo(58, 12, 62, 36, 32, 56);
  ctx.fill();
  heartTexture = new THREE.CanvasTexture(canvas);
  heartTexture.colorSpace = THREE.SRGBColorSpace;
  return heartTexture;
}

function spawnHearts(count = 4) {
  for (let i = 0; i < count; i += 1) {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: getHeartTexture(),
        transparent: true,
        depthWrite: false,
        opacity: 0.95,
      })
    );
    sprite.position.set(
      catgirl.position.x + (Math.random() - 0.5) * 0.7,
      catgirl.position.y + 1.5 + Math.random() * 0.4,
      catgirl.position.z + (Math.random() - 0.5) * 0.7
    );
    sprite.scale.setScalar(0.22 + Math.random() * 0.12);
    activeScene.add(sprite);
    hearts.push({
      sprite,
      vy: 0.55 + Math.random() * 0.4,
      drift: (Math.random() - 0.5) * 0.35,
      age: 0,
      life: 1.5 + Math.random() * 0.6,
    });
  }
}

/* ── NPC 气泡 ───────────────────────────────────────── */
const bubbles = [];

function showBubble(text, position, seconds = 4.2) {
  const el = document.createElement("div");
  el.className = "bubble";
  el.textContent = text;
  $("bubbles").appendChild(el);
  bubbles.push({ el, position: position.clone().add(new THREE.Vector3(0, 1.95, 0)), until: performance.now() + seconds * 1000 });
}

/* ── 点击与移动 ─────────────────────────────────────── */
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let pointerDown = null;
let dragMoved = false;

renderer.domElement.addEventListener("pointerdown", (event) => {
  pointerDown = { x: event.clientX, y: event.clientY, time: performance.now() };
  dragMoved = false;
  if (state.fp) {
    renderer.domElement.setPointerCapture?.(event.pointerId);
  }
});

renderer.domElement.addEventListener("pointermove", (event) => {
  if (!pointerDown) return;
  const dx = event.clientX - pointerDown.x;
  const dy = event.clientY - pointerDown.y;
  if (Math.abs(dx) + Math.abs(dy) > 8) dragMoved = true;
  if (state.fp && dragMoved) {
    state.yaw -= dx * 0.004;
    state.pitch -= dy * 0.0032;
    state.pitch = Math.max(-1.1, Math.min(0.7, state.pitch));
    pointerDown.x = event.clientX;
    pointerDown.y = event.clientY;
  }
});

renderer.domElement.addEventListener("pointerup", (event) => {
  const wasDown = pointerDown;
  pointerDown = null;
  if (!wasDown || dragMoved) return;
  if (state.fp) return;
  handleClick(event.clientX, event.clientY);
});

function handleClick(clientX, clientY) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  raycaster.far = 200;
  raycaster.camera = camera;

  const hits = raycaster.intersectObjects(activeScene.children, true);
  for (const hit of hits) {
    const owner = labeledAncestor(hit.object);
    if (!owner) continue;
    const kind = owner.userData.kind;
    if (kind === "door") {
      requestEnter(owner.userData.id || owner.parent?.userData?.doorId);
      return;
    }
    if (kind === "exit") {
      exitBuilding();
      return;
    }
    if (kind === "torii" || kind === "omikuji") {
      requestEnter("shrine");
      return;
    }
    if (kind === "catgirl") {
      if (!state.inside) focusOnHer(9, 4.2);
      openDialogue();
      return;
    }
    if (kind === "clerk") {
      showBubble(
        owner.userData.clerkLine || "店员朝你点了点头。",
        owner.getWorldPosition(new THREE.Vector3()).setY(0.2)
      );
      if (state.inside === "konbini") {
        $("life-panel").classList.remove("hide");
        $("btn-life").classList.add("active");
        refreshEconomy();
        toast("收银台在营业，可以买点吃的。");
      }
      return;
    }
    if (kind === "npc") {
      const npc = npcSystem.npcs.find((item) => item.name === owner.userData.npcName);
      if (npc) {
        showBubble(npc.greetLine, npc.root.position);
        catgirl.setLookAt(npc.root.position.x, npc.root.position.z, 3);
        if (Math.hypot(npc.root.position.x - catgirl.position.x, npc.root.position.z - catgirl.position.z) < 4) {
          catgirl.wave(1.1);
        }
      }
      return;
    }
    if (kind === "furniture") {
      if (state.inside && owner.userData.roomId && owner.userData.roomId !== state.inside) {
        continue;
      }
      useFurniture(owner.userData.furnitureId);
      return;
    }
    if (kind === "building") {
      const point = hit.point;
      if (Math.hypot(point.x - catgirl.position.x, point.z - catgirl.position.z) < 18) {
        toast(owner.userData.label);
      }
      return;
    }
    if (kind === "sakura") {
      toast("樱花树");
      return;
    }
    break;
  }

  // 点击地面
  const floorHits = raycaster.intersectObjects(activeScene.children, true);
  for (const hit of floorHits) {
    if (hit.object === pickPlane || (state.inside && hit.object.userData.floorPick)) {
      walkTo(hit.point.x, hit.point.z);
      return;
    }
    if (!state.inside && Math.abs(hit.point.y - 0.13) < 1.2 && hit.object.userData.kind !== "catgirl") {
      walkTo(hit.point.x, hit.point.z);
      return;
    }
  }
}

function labeledAncestor(object) {
  let current = object;
  while (current) {
    if (current.userData && current.userData.label) return current;
    current = current.parent;
  }
  return null;
}

function walkTo(x, z) {
  clearFurniture();
  catgirl.setSleeping(false);
  catgirl.setEating(false);
  state.sleeping = false;
  let targetX = x;
  let targetZ = z;
  if (state.inside) {
    catgirl.setPlatform(null);
    if (catgirl.getPose() === "lie" || catgirl.getPose() === "sit") {
      catgirl.setPose("stand");
    }
  }
  if (state.inside) {
    const room = interiors.rooms[state.inside];
    targetX = Math.max(-room.w / 2 + 0.7, Math.min(room.w / 2 - 0.7, x));
    targetZ = Math.max(-room.d / 2 + 0.7, Math.min(room.d / 2 - 0.7, z));
  } else if (!canWalk(targetX, targetZ)) {
    // 往目标方向找最近的可走点
    let found = false;
    for (let r = 0.5; r <= 3.5 && !found; r += 0.5) {
      for (let a = 0; a < 12; a += 1) {
        for (const angle of [(a / 12) * Math.PI * 2, (-a / 12) * Math.PI * 2]) {
          const nx = x + Math.cos(angle) * r;
          const nz = z + Math.sin(angle) * r;
          if (canWalk(nx, nz)) {
            targetX = nx;
            targetZ = nz;
            found = true;
            break;
          }
        }
        if (found) break;
      }
    }
    if (!found) {
      toast("那边走不过去");
      return;
    }
  }
  state.follow = true;
  const distance = Math.hypot(targetX - catgirl.position.x, targetZ - catgirl.position.z);
  catgirl.moveTo(targetX, targetZ, Math.min(6000, Math.max(420, distance * 420)));
  state.lastInteraction = performance.now();
}

/* ── 门口提示 ───────────────────────────────────────── */
function nearestDoor() {
  if (state.inside) return null;
  let best = null;
  let bestDistance = 2.9;
  for (const building of buildings) {
    const distance = Math.hypot(building.door.x - catgirl.position.x, building.door.z - catgirl.position.z);
    if (distance < bestDistance) {
      best = building;
      bestDistance = distance;
    }
  }
  if (Math.hypot(11.5 - catgirl.position.x, 21.4 - catgirl.position.z) < 2.9) {
    return { id: "shrine", short: "神社", name: "朝雾神社" };
  }
  return best;
}

function updatePrompt() {
  const prompt = $("prompt");
  const near = nearestFurniture();
  const furniture = near ? `<b>F</b> ${furniturePromptLabel(near)}` : "";
  if (state.inside) {
    const parts = [];
    if (furniture) parts.push(furniture);
    parts.push("<b>E</b> 离开", "<b>T</b> 和她说话");
    prompt.innerHTML = parts.join(" · ");
    prompt.classList.add("show");
    return;
  }
  const door = nearestDoor();
  if (furniture) {
    const extra = door
      ? `<b>E</b> ${door.id === "shrine" ? "参拜" : "进入"} ${door.short}`
      : "<b>点击她</b> 说话";
    prompt.innerHTML = `${furniture} · ${extra}`;
    prompt.classList.add("show");
    return;
  }
  if (door) {
    prompt.innerHTML = `<b>E</b> ${door.id === "shrine" ? "参拜" : "进入"} ${door.short}`;
    prompt.classList.add("show");
    return;
  }
  if (Math.hypot(catgirl.position.x - camera.position.x, catgirl.position.z - camera.position.z) < 18) {
    prompt.innerHTML = "<b>点击她</b> 或按 <b>T</b> 说话";
    prompt.classList.add("show");
  } else if (performance.now() < state.hintUntil) {
    prompt.innerHTML = "<b>点击她</b> 或按 <b>T</b> 说话 · <b>拖动</b> 环视";
    prompt.classList.add("show");
  } else {
    prompt.classList.remove("show");
  }
}

/* ── 感知：让 AstrBot 里的她“看见” ─────────────────── */
let perceptionSeq = 0;

const ROOM_VIBES = {
  konbini: "货架上摆满了零食，冷柜发出低低的嗡嗡声，收银台那边亮着暖灯。",
  cafe: "空气里有咖啡豆的香味，窗边的座位能看见河和樱花。",
  bookstore: "高高低低的书架围出一小块安静的地方，纸页的味道很新。",
  bakery: "烤箱还热着，刚出炉的面包摆在柜台上，冒着一点白气。",
  flower: "水桶里插满了花，颜色挤在一起，像一小片夏天。",
  pharmacy: "白色的货架排得很整齐，空气里有淡淡的消毒水味。",
  ramen: "吧台后面冒着热气，汤锅咕嘟咕嘟地响，暖帘轻轻晃。",
  post: "柜台后面堆着包裹，墙上贴满了邮票和通知。",
  clinic: "候诊椅空着，诊查床边的帘子被风轻轻吹动。",
  school: "黑板上的字还没擦，窗外的樱枝伸进来，落在课桌上。",
  station: "候车室很安静，时刻表亮着，远处偶尔有电车经过的声音。",
  apartment: "她的小房间，床铺软软的，桌灯亮着，空气里有晒过太阳的味道。",
  library: "书架一直排到墙边，绿色台灯下摊着几本没合上的书。",
};

function phaseName(hour) {
  if (hour < 5) return "深夜";
  if (hour < 7) return "清晨";
  if (hour < 11) return "上午";
  if (hour < 14) return "正午";
  if (hour < 17) return "午后";
  if (hour < 19) return "黄昏";
  if (hour < 22) return "入夜";
  return "深夜";
}

function hourText(hour) {
  const h = Math.floor(hour) % 24;
  const m = Math.floor((hour - Math.floor(hour)) * 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function locationName() {
  if (state.inside) return interiors.rooms[state.inside].name;
  const x = catgirl.position.x;
  const z = catgirl.position.z;
  if (z > 21 && x < -11) return "朝雾公园";
  if (z > 21 && x > 6 && x < 17) return "神社前的参道";
  if (z > 21) return "河岸";
  if (z > 15) return "樱花河边";
  if (z < -23) return "铁路道口";
  if (z < -15) return "车站站台";
  if (z < -2 && z > -16 && x > 6) return "学校门口";
  if (z > 4 && z < 6) return "店铺林立的南街";
  if (z > -2 && z < 4) return "朝雾町的主街";
  if (x > 2 && x < 6.5) return "南北向的小路";
  return "朝雾町";
}

function lookDirection() {
  const yaw = state.fp ? state.yaw : catgirl.rotation.y;
  const dir = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  if (dir.z > 0.6) return "南";
  if (dir.z < -0.6) return "北";
  if (dir.x > 0.6) return "东";
  if (dir.x < -0.6) return "西";
  return "前方";
}

function computeFront() {
  let origin;
  let direction;
  if (state.fp) {
    origin = camera.position.clone();
    direction = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  } else {
    origin = catgirl.position.clone().add(new THREE.Vector3(0, 1.45, 0));
    direction = new THREE.Vector3(Math.sin(catgirl.rotation.y), 0, Math.cos(catgirl.rotation.y));
  }
  raycaster.set(origin, direction.normalize());
  raycaster.far = 16;
  raycaster.camera = camera;
  const hits = raycaster.intersectObjects(activeScene.children, true);
  for (const hit of hits) {
    if (hit.distance < 0.3) continue;
    const owner = labeledAncestor(hit.object);
    if (!owner) continue;
    if (owner.userData.kind === "catgirl") continue;
    if (owner.userData.kind === "interior") continue;
    return { label: owner.userData.label, distance: Math.round(hit.distance * 10) / 10 };
  }
  return null;
}

function computeNearby() {
  const labels = state.inside ? roomLabels : townLabels;
  const found = new Map();
  const origin = catgirl.position;
  for (const item of labels) {
    const kind = item.userData.kind;
    if (!kind || kind === "interior" || kind === "catgirl") continue;
    if (kind === "door" || kind === "exit") continue;
    if (kind === "building" && state.inside) continue;
    if (state.inside && item.userData.roomId && item.userData.roomId !== state.inside) {
      continue;
    }
    const point = new THREE.Vector3();
    let px;
    let pz;
    if (item.userData.center) {
      px = item.userData.center.x;
      pz = item.userData.center.z;
    } else {
      item.getWorldPosition(point);
      px = point.x;
      pz = point.z;
    }
    const distance = Math.hypot(px - origin.x, pz - origin.z);
    if (distance > 13 || distance < 0.2) continue;
    const name = item.userData.label;
    if (!name) continue;
    const existing = found.get(name);
    if (!existing || existing.distance > distance) {
      found.set(name, {
        label: name,
        kind,
        distance: Math.round(distance * 10) / 10,
        furniture_id: item.userData.furnitureId || "",
        actions: item.userData.actionLabel || "",
      });
    }
  }
  return Array.from(found.values()).sort((a, b) => a.distance - b.distance).slice(0, 8);
}

function computePerception() {
  const phase = phaseName(state.hour);
  const location = locationName();
  const front = state.inside ? null : computeFront();
  const nearby = computeNearby();
  const npcs = state.inside
    ? []
    : npcSystem.npcs
        .filter((npc) => npc.visible)
        .map((npc) => ({
          name: npc.name,
          distance: Math.round(Math.hypot(npc.root.position.x - catgirl.position.x, npc.root.position.z - catgirl.position.z) * 10) / 10,
        }))
        .filter((npc) => npc.distance < 12)
        .sort((a, b) => a.distance - b.distance)
        .slice(0, 3);
  const mood = state.sleeping ? "睡着了" : currentMood();
  let text = `${phase}的${location}`;
  if (state.inside && ROOM_VIBES[state.inside]) text += `，${ROOM_VIBES[state.inside]}`;
  if (front) text += `，正前方是${front.label}（大约${front.distance}米）`;
  if (nearby.length) {
    text += `，身边有${nearby.slice(0, 4).map((item) => item.label).join("、")}`;
  }
  if (npcs.length) text += `，附近的人：${npcs.map((npc) => `${npc.name}（${npc.distance}米）`).join("、")}`;
  if (nearSakura()) text += "，头顶的樱花正在落";
  text = text.replace(/。$/, "");
  text += `。她现在${mood}，心情指数${Math.round(state.affection)}，体力${Math.round(state.energy)}。`;
  if (state.sleeping) {
    text += "她正蜷在被窝里睡着，呼吸很轻。";
  } else if (state.doing) {
    text += `她此刻：${state.doing.slice(0, 100).replace(/。$/, "")}。`;
  }
  if (state.outfit && text.length < 220) {
    text += `她穿着${state.outfit}。`;
  }

  return {
    ts: Math.floor(Date.now() / 1000),
    seq: ++perceptionSeq,
    page_version: PAGE_VERSION,
    debug: params.get("debug") === "1" || params.get("noauto") === "1",
    mode: state.fp ? "first-person" : state.inside ? "interior" : "third-person",
    inside: state.inside,
    location,
    phase,
    hour: Math.round(state.hour * 100) / 100,
    hourText: hourText(state.hour),
    weather: `${weatherState.label} ${Math.round(weatherState.temp)}°C`,
    weather_kind: weatherState.kind,
    weather_temp: weatherState.temp,
    weather_wind: weatherState.wind,
    facing: lookDirection(),
    front,
    nearby,
    people: npcs,
    doing: state.doing || "",
    outfit: state.outfit || "",
    sleeping: Boolean(state.sleeping),
    working: Boolean(state.working),
    furniture: state.furniture || "",
    furniture_catalog: currentFurnitureCatalog(),
    mood_text: state.moodText || "",
    pose: state.sleeping ? "lie" : catgirl.getPose(),
    economy: {
      money: economyState.money,
      satiety: economyState.satiety,
      working: Boolean(state.working),
    },
    feeling: {
      mood: state.sleeping ? "睡着了" : mood,
      affection: Math.round(state.affection),
      energy: Math.round(state.energy),
    },
    text,
  };
}

let worldSynced = false;

function refreshPerception() {
  if (!worldSynced) return;
  const payload = computePerception();
  fetch(`${WORLD_BASE}/town/perception`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  }).catch(() => {});
}

/* ── 她真正看见的画面：定时截取并上传 ─────────────── */
let capturingFrame = false;

async function captureFrame() {
  if (capturingFrame) return;
  capturingFrame = true;
  const size = renderer.getSize(new THREE.Vector2());
  const prevClear = new THREE.Color();
  renderer.getClearColor(prevClear);
  const prevAlpha = renderer.getClearAlpha();
  try {
    const sky = colors.top instanceof THREE.Color ? colors.top : new THREE.Color("#cdb4b4");
    renderer.setClearColor(sky, 1);
    renderer.render(activeScene, camera);

    const maxWidth = SOFTWARE_GPU ? 960 : 1280;
    const scale = Math.min(1, maxWidth / Math.max(1, size.x));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(size.x * scale));
    canvas.height = Math.max(1, Math.round(size.y * scale));
    const ctx = canvas.getContext("2d");
    ctx.drawImage(renderer.domElement, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.72);
    if (dataUrl.length < 2000) return;
    await fetch(`${WORLD_BASE}/town/frame`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        image: dataUrl,
        hour: Math.round(state.hour * 100) / 100,
        hourText: hourText(state.hour),
        phase: phaseName(state.hour),
        location: locationName(),
        inside: state.inside,
        mode: state.fp ? "first-person" : state.inside ? "interior" : "third-person",
        width: canvas.width,
        height: canvas.height,
      }),
    });
  } catch (error) {
    /* 截图失败不影响世界运行 */
  } finally {
    renderer.setClearColor(prevClear, prevAlpha);
    renderer.render(activeScene, camera);
    capturingFrame = false;
  }
}

/* ── 她自己的行动指令（来自 AstrBot） ─────────────── */
const ZONE_BUILDINGS = {
  konbini: "konbini",
  cafe: "cafe",
  kfc: "ramen",
  school: "school",
  station: "station",
  library: "library",
  bookstore: "bookstore",
  bakery: "bakery",
  flower: "flower",
  pharmacy: "pharmacy",
  ramen: "ramen",
  post: "post",
  clinic: "clinic",
  bedroom: "apartment",
  living: "apartment",
  kitchen: "apartment",
  apartment: "apartment",
};

let lastTownCommandTs = 0;
let pollingTownCommand = false;
const commandLog = [];

async function travelToBuilding(id) {
  if (state.inside) {
    await exitBuilding();
    await sleep(700);
  }
  requestEnter(id);
}

async function waitForInside(id, timeout = 14000) {
  const start = performance.now();
  while (state.inside !== id && performance.now() - start < timeout) {
    await sleep(300);
  }
  return state.inside === id;
}

function applyCommandPose(command) {
  clearFurniture();
  const pose = ["stand", "sit", "lie", "eat", "walk"].includes(command.pose)
    ? command.pose
    : "";
  if (pose) catgirl.setPose(pose);
  const wasWorking = state.working;
  const sleeping = Boolean(command.sleeping);
  state.sleeping = sleeping;
  state.doing = command.doing || state.doing;
  state.outfit = command.outfit || state.outfit;
  state.moodText = command.mood || state.moodText;
  if (typeof command.working === "boolean") {
    state.working = command.working;
    catgirl.setWorking(state.working);
  }
  if (sleeping) {
    state.working = false;
    catgirl.setWorking(false);
    catgirl.setSleeping(true);
    catgirl.setEating(false);
    catgirl.setPose("lie");
    if (state.inside === "apartment") {
      catgirl.moveTo(-1.9, -0.7, 900).then(() => catgirl.setPlatform(0.62));
    }
  } else {
    catgirl.setSleeping(false);
    if (pose !== "lie") catgirl.setPlatform(null);
    if (pose === "eat") {
      catgirl.setEating(true);
    } else {
      catgirl.setEating(false);
    }
    if (state.inside === "apartment" && pose === "sit") {
      catgirl.moveTo(2.2, 2.25, 800).then(() => {
        catgirl.setYaw(Math.PI);
        catgirl.setPlatform(0.42);
      });
    } else if (state.inside === "apartment" && pose === "eat") {
      catgirl.moveTo(0.9, 1.5, 800).then(() => catgirl.setYaw(Math.PI));
    }
    if (state.inside === "konbini" && state.working) {
      catgirl.moveTo(-4.0, 1.2, 900).then(() => {
        catgirl.setYaw(0);
        catgirl.setPlatform(0.38);
      });
    } else if (state.inside === "konbini" && wasWorking && !state.working) {
      catgirl.setPlatform(null);
      catgirl.moveTo(-4.0, 3.0, 800).then(() => catgirl.setYaw(Math.PI));
    }
  }
}

function clearFurniture() {
  state.furniture = "";
  state.swinging = false;
  catgirl.setSwinging(false);
}

function nearestFurniture() {
  const labels = state.inside ? roomLabels : townLabels;
  let best = null;
  let bestDistance = 3.2;
  for (const item of labels) {
    if (item.userData.kind !== "furniture") continue;
    if (state.inside && item.userData.roomId && item.userData.roomId !== state.inside) {
      continue;
    }
    const point = new THREE.Vector3();
    item.getWorldPosition(point);
    const distance = Math.hypot(
      point.x - catgirl.position.x,
      point.z - catgirl.position.z
    );
    if (distance < bestDistance) {
      best = item;
      bestDistance = distance;
    }
  }
  return best
    ? {
        item: best,
        def: FURNITURE[best.userData.furnitureId],
        distance: bestDistance,
      }
    : null;
}

function furniturePromptLabel(near) {
  if (!near || !near.def) return "";
  const id = near.item.userData.furnitureId;
  if (state.furniture === id) {
    if (state.sleeping) return "叫醒";
    if (id === "apartment_bed" && catgirl.getPose() === "lie") return "睡觉";
    return "起身";
  }
  return furnitureActionLabel(id, catgirl.getPose(), state.sleeping);
}

function currentFurnitureCatalog() {
  const items = [];
  const outside = !state.inside;
  for (const [id, def] of Object.entries(FURNITURE)) {
    if (def.room) {
      if (def.room !== state.inside) continue;
    } else {
      if (!outside) continue;
      const distance = Math.hypot(
        def.anchor.x - catgirl.position.x,
        def.anchor.z - catgirl.position.z
      );
      if (distance > 32) continue;
    }
    items.push({
      id,
      label: def.label,
      actions: Object.entries(def.actions).map(([key, action]) => ({
        key,
        label: action.label,
        pose: action.pose || "sit",
        doing: action.doing || def.label,
        sleeping: Boolean(action.sleeping),
      })),
    });
  }
  return items;
}

async function useFurniture(id, forcedAction = "") {
  const def = FURNITURE[id];
  if (!def || state.working) return;
  const same = state.furniture === id;
  if (same && !forcedAction) {
    if (state.sleeping) {
      state.sleeping = false;
      catgirl.setSleeping(false);
      catgirl.setPose("sit");
      state.doing = `从${def.label}上坐起来`;
      toast("她醒了");
      refreshPerception();
      return;
    }
    if (id === "apartment_bed" && catgirl.getPose() === "lie") {
      forcedAction = "sleep";
    } else {
      clearFurniture();
      catgirl.setPose("stand");
      catgirl.setPlatform(null);
      state.doing = "站起来";
      toast("她站起来了");
      refreshPerception();
      return;
    }
  }

  let key = forcedAction;
  if (!key || !def.actions[key]) {
    key = Object.keys(def.actions)[0];
  }
  const action = def.actions[key];

  if (def.room) {
    if (state.inside !== def.room) {
      await travelToBuilding(def.room);
      const arrived = await waitForInside(def.room, 30000);
      if (!arrived) return;
      await sleep(400);
    }
  } else if (state.inside) {
    await exitBuilding();
    await sleep(400);
  }

  const distance = Math.hypot(
    def.anchor.x - catgirl.position.x,
    def.anchor.z - catgirl.position.z
  );
  state.follow = true;
  if (distance > 0.55) {
    await catgirl.moveTo(
      def.anchor.x,
      def.anchor.z,
      Math.min(5200, Math.max(500, distance * 380))
    );
  }
  if (def.anchor.yaw !== undefined) catgirl.setYaw(def.anchor.yaw);
  catgirl.setEating(false);
  catgirl.setSleeping(Boolean(action.sleeping));
  catgirl.setPose(action.pose || "sit");
  catgirl.setPlatform(action.platform ?? null);
  catgirl.setSwinging(Boolean(action.swing));
  state.furniture = id;
  state.swinging = Boolean(action.swing);
  state.sleeping = Boolean(action.sleeping);
  state.doing = action.doing || def.label;
  toast(`${def.label} · ${action.label}`);
  whisper(action.doing || def.label);
  refreshPerception();
}

async function executeTownCommand(command) {
  const action = String(command.action || "");
  if (command.doing) whisper(command.doing);
  if (command.outfit) state.outfit = command.outfit;
  if (command.mood) state.moodText = command.mood;
  if (action === "furniture") {
    await useFurniture(
      String(command.furniture || ""),
      String(command.furnitureAction || "")
    );
    return;
  }
  if (action === "go") {
    const zone = String(command.zone || "");
    if (ZONE_BUILDINGS[zone]) {
      const id = ZONE_BUILDINGS[zone];
      await travelToBuilding(id);
      waitForInside(id, 30000).then((ok) => {
        if (ok) applyCommandPose(command);
      });
      return;
    }
    if (zone === "shrine") {
      if (state.inside) {
        await exitBuilding();
        await sleep(700);
      }
      walkTo(11.5, 21.5);
      catgirl.setLookAt(11.5, 25, 5);
      setTimeout(() => applyCommandPose(command), 1800);
      return;
    }
    if (zone === "park") {
      if (state.inside) {
        await exitBuilding();
        await sleep(700);
      }
      walkTo(-19.5, 24);
      setTimeout(() => applyCommandPose(command), 1800);
      return;
    }
    if (state.inside) {
      await exitBuilding();
      await sleep(700);
    }
    walkTo(0, 6);
    setTimeout(() => applyCommandPose(command), 1800);
    return;
  }
  if (action === "pose") {
    applyCommandPose(command);
    return;
  }
  if (action === "sleep") {
    state.sleeping = true;
    state.working = false;
    state.doing = command.doing || "在房间的床上睡着了";
    catgirl.setWorking(false);
    catgirl.setEating(false);
    await travelToBuilding("apartment");
    if (await waitForInside("apartment")) {
      await sleep(500);
      catgirl.moveTo(-1.9, -0.7, 1100).then(() => {
        catgirl.setSleeping(true);
        catgirl.setPose("lie");
        catgirl.setPlatform(0.62);
        catgirl.setExpression("sleepy");
        state.energy = 100;
        saveHer();
      });
    }
    return;
  }
  if (action === "wake") {
    state.sleeping = false;
    state.working = false;
    state.doing = command.doing || "醒来了";
    catgirl.setSleeping(false);
    catgirl.setEating(false);
    catgirl.setWorking(false);
    catgirl.setPlatform(null);
    catgirl.setPose("stand");
    catgirl.setExpression("neutral");
    return;
  }
  if (action === "clear") {
    state.sleeping = false;
    state.working = false;
    state.doing = "";
    catgirl.setSleeping(false);
    catgirl.setEating(false);
    catgirl.setWorking(false);
    catgirl.setPlatform(null);
    catgirl.setPose("stand");
  }
}

async function pollTownCommand() {
  if (params.get("noauto") === "1") return;
  if (pollingTownCommand) return;
  pollingTownCommand = true;
  try {
    const response = await fetch(`${WORLD_BASE}/town/command`);
    const data = await response.json();
    const command = data && data.command;
    commandLog.push({
      at: Date.now(),
      got: command ? { action: command.action, zone: command.zone, ts: command.ts } : null,
      last: lastTownCommandTs,
    });
    if (commandLog.length > 20) commandLog.shift();
    if (command && command.ts && command.ts > lastTownCommandTs && Date.now() - command.ts < 60000) {
      lastTownCommandTs = command.ts;
      await executeTownCommand(command);
      commandLog.push({ at: Date.now(), executed: command.action, zone: command.zone, inside: state.inside });
      if (commandLog.length > 20) commandLog.shift();
    }
  } catch (error) {
    commandLog.push({ at: Date.now(), error: String(error) });
    if (commandLog.length > 20) commandLog.shift();
  } finally {
    pollingTownCommand = false;
  }
}

/* ── 键盘 ───────────────────────────────────────────── */
const keys = {};

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  keys[key] = true;
  if (key === "e") {
    if (state.inside) {
      exitBuilding();
      return;
    }
    const door = nearestDoor();
    if (door) enterBuilding(door.id);
    return;
  }
  if (key === "t") {
    openDialogue();
    return;
  }
  if (key === "f") {
    const near = nearestFurniture();
    if (near) {
      useFurniture(near.item.userData.furnitureId);
      return;
    }
  }
  if (key === "escape") {
    if (state.dialogue) closeDialogue();
    else if (state.fp) exitFirstPerson();
    else if (state.inside) exitBuilding();
  }
});

window.addEventListener("keyup", (event) => {
  keys[event.key.toLowerCase()] = false;
});

window.addEventListener("blur", () => {
  for (const key of Object.keys(keys)) keys[key] = false;
});

/* ── UI 绑定 ────────────────────────────────────────── */
$("btn-view").addEventListener("click", () => {
  if (state.fp) exitFirstPerson();
  else enterFirstPerson();
});

$("btn-time").addEventListener("click", () => {
  realTimeMode = true;
  state.speed = 1;
  state.hour = realHour();
  $("btn-time").textContent = "现实时间";
  $("btn-time").classList.add("active");
  whisper("时间已经和现实同步了。");
});

$("btn-quality").addEventListener("click", () => {
  const index = QUALITY_MODES.indexOf(qualityMode);
  const next = QUALITY_MODES[(index + 1) % QUALITY_MODES.length];
  applyQuality(next);
  const effective = effectiveQuality();
  const label = effective === "high" ? "高" : effective === "medium" ? "中" : "低";
  whisper(`画质切到${next === "auto" ? `自动（${label}）` : label}。`);
});

$("btn-help").addEventListener("click", () => {
  $("help").classList.toggle("hide");
});

$("btn-life").addEventListener("click", () => {
  const panel = $("life-panel");
  panel.classList.toggle("hide");
  $("btn-life").classList.toggle("active", !panel.classList.contains("hide"));
  if (!panel.classList.contains("hide")) {
    refreshEconomy();
    $("help").classList.add("hide");
  }
});

$("btn-life-close").addEventListener("click", () => {
  $("life-panel").classList.add("hide");
  $("btn-life").classList.remove("active");
});

for (const button of document.querySelectorAll("[data-econ]")) {
  button.addEventListener("click", () => {
    const action = button.dataset.econ;
    const food = button.dataset.food || "";
    if (action) economyAction(action, food);
  });
}

$("btn-dialogue-close").addEventListener("click", closeDialogue);

// 双击空白处回到她身边
renderer.domElement.addEventListener("dblclick", () => {
  if (!state.fp) {
    state.follow = true;
    focusOnHer();
  }
});

/* ── 每帧更新 ───────────────────────────────────────── */
const clock = new THREE.Clock();
let uiTimer = 0;
let promptTimer = 0;
let thoughtTimer = 0;

let lastFrameStamp = 0;
function animate(stamp = performance.now()) {
  requestAnimationFrame(animate);
  if (targetFPS < 60 && stamp - lastFrameStamp < 1000 / targetFPS - 1) return;
  lastFrameStamp = stamp;
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  if (realTimeMode) {
    state.hour = realHour();
  } else {
    const previousHour = state.hour;
    state.hour = (state.hour + dt * HOURS_PER_SECOND * state.speed) % 24;
    if (state.hour < previousHour) state.day += 1;
  }
  updateSky();
  updateAmbient(t, dt);
  updateWeatherVisuals(t, dt);
  land.update(t, dt);
  if (state.swinging) {
    let nearestSwing = null;
    let nearestSwingDistance = 1.2;
    for (const swing of refs.swings || []) {
      const point = new THREE.Vector3();
      swing.pivot.getWorldPosition(point);
      const distance = Math.hypot(
        point.x - catgirl.position.x,
        point.z - catgirl.position.z
      );
      if (distance < nearestSwingDistance) {
        nearestSwingDistance = distance;
        nearestSwing = swing;
      }
    }
    if (nearestSwing) nearestSwing.pivot.rotation.x = 0;
  }

  if (!state.inside) npcSystem.update(dt, state.hour, t);
  catgirl.update(dt);

  // 三花猫：两点半换关东煮到四点半在门口等；她蹲下喂的时候低头吃
  const catThere = state.hour >= 14.5 && state.hour < 16.5;
  calicoCat.setVisible(catThere);
  calicoCat.setEating(catThere && /三花猫/.test(String(state.doing || "")));
  calicoCat.update(t, dt);

  // 她的表情随体力、时间和环境变化
  let ambientExpression = "neutral";
  if (state.energy < 22) ambientExpression = "sleepy";
  else if (state.hour > 21.2 || state.hour < 6) ambientExpression = "sleepy";
  else if (nearSakura() && state.affection > 60) ambientExpression = "happy";
  else if (state.affection > 85) ambientExpression = "happy";
  catgirl.setExpression(ambientExpression);

  marker.visible = !state.fp && !state.inside;
  marker.material.opacity = 0.3 + (Math.sin(t * 2.2) + 1) * 0.1;
  marker.rotation.z = t * 0.5;
  const cameraNear = camera.position.distanceTo(catgirl.position) < 8.5;
  const showBeacon = !state.fp && !state.inside && !cameraNear;
  beacon.visible = showBeacon;
  beacon.position.y = 2.2 + Math.sin(t * 2.4) * 0.09;
  beacon.rotation.y = t * 1.4;
  beacon.rotation.x = Math.sin(t * 1.1) * 0.2;
  herGlow.visible = showBeacon;
  herGlow.material.opacity = 0.55 + (Math.sin(t * 2.4) + 1) * 0.18;
  pillar.visible = showBeacon;
  pillar.material.opacity = 0.055 + (Math.sin(t * 1.6) + 1) * 0.035;

  if (pendingEnter && !entering && !state.inside && !catgirl.isMoving()) {
    const building = buildings.find((item) => item.id === pendingEnter);
    if (building) {
      const distance = Math.hypot(building.door.x - catgirl.position.x, building.door.z - catgirl.position.z);
      if (distance < 3.4) {
        const id = pendingEnter;
        pendingEnter = null;
        enterBuilding(id);
      } else {
        pendingEnter = null;
      }
    } else {
      pendingEnter = null;
    }
  }

  // 体力缓慢下降
  state.energy = Math.max(0, state.energy - dt * 0.012);

  // 镜头
  if (state.fp) {
    const her = catgirl;
    const eye = new THREE.Vector3(her.position.x, her.position.y + (her.eyeHeight || 1.04), her.position.z);
    camera.position.copy(eye);
    camera.rotation.set(state.pitch || 0, (state.yaw || 0) + Math.PI, 0, "YXZ");

    const forward = (keys.w ? 1 : 0) - (keys.s ? 1 : 0);
    const strafe = (keys.d ? 1 : 0) - (keys.a ? 1 : 0);
    if (forward || strafe) {
      const speed = 2.4;
      const yaw = state.yaw || 0;
      const dx = Math.sin(yaw) * forward + Math.cos(yaw) * strafe;
      const dz = Math.cos(yaw) * forward - Math.sin(yaw) * strafe;
      const length = Math.hypot(dx, dz) || 1;
      const nextX = her.position.x + (dx / length) * speed * dt;
      const nextZ = her.position.z + (dz / length) * speed * dt;
      her.setPlatform(null);
      if (her.getPose() === "lie" || her.getPose() === "sit") {
        her.setPose("stand");
      }
      if (canWalk(nextX, nextZ)) {
        her.position.x = nextX;
        her.position.z = nextZ;
      } else if (canWalk(nextX, her.position.z)) {
        her.position.x = nextX;
      } else if (canWalk(her.position.x, nextZ)) {
        her.position.z = nextZ;
      }
      her.setGroundY(groundHeight(), true);
      her.rotation.y = yaw;
      her.setYaw(yaw);
      state.lastInteraction = performance.now();
    }
  } else if (tween) {
    tween.t += dt;
    const k = Math.min(1, tween.t / tween.duration);
    const ease = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    camera.position.lerpVectors(tween.fromPos, tween.toPos, ease);
    controls.target.lerpVectors(tween.fromTarget, tween.toTarget, ease);
    camera.lookAt(controls.target);
    if (k >= 1) {
      tween = null;
      controls.enabled = true;
      controls.update();
    }
  } else if (state.follow && !state.inside) {
    const target = new THREE.Vector3(catgirl.position.x, catgirl.position.y + 0.9, catgirl.position.z);
    const delta = target.clone().sub(controls.target);
    if (delta.lengthSq() > 0.0004) {
      controls.target.copy(target);
      camera.position.add(delta);
    }
    controls.update();
  } else {
    controls.update();
  }

  // 时间 UI
  uiTimer -= dt;
  if (uiTimer <= 0) {
    uiTimer = 0.25;
    $("clock-time").firstChild.nodeValue = hourText(state.hour);
    $("clock-phase").textContent = phaseName(state.hour);
    updateMoodUI();
    $("clock-date").textContent = realDateText();
  }

  // 门口提示
  promptTimer -= dt;
  if (promptTimer <= 0) {
    promptTimer = 0.35;
    updatePrompt();
  }

  // 气泡
  for (let i = bubbles.length - 1; i >= 0; i -= 1) {
    const bubble = bubbles[i];
    if (performance.now() > bubble.until) {
      bubble.el.remove();
      bubbles.splice(i, 1);
      continue;
    }
    const point = bubble.position.clone().project(camera);
    if (point.z > 1 || point.z < -1) {
      bubble.el.style.display = "none";
      continue;
    }
    bubble.el.style.display = "block";
    bubble.el.style.left = `${(point.x * 0.5 + 0.5) * window.innerWidth}px`;
    bubble.el.style.top = `${(-point.y * 0.5 + 0.5) * window.innerHeight}px`;
  }

  // 爱心
  for (let i = hearts.length - 1; i >= 0; i -= 1) {
    const heart = hearts[i];
    heart.age += dt;
    heart.sprite.position.y += heart.vy * dt;
    heart.sprite.position.x += heart.drift * dt;
    heart.sprite.material.opacity = Math.max(0, 1 - heart.age / heart.life);
    if (heart.age >= heart.life) {
      activeScene.remove(heart.sprite);
      heart.sprite.material.dispose();
      hearts.splice(i, 1);
    }
  }

  // 她自己的小念头
  thoughtTimer -= dt;
  if (thoughtTimer <= 0) {
    thoughtTimer = 12 + Math.random() * 12;
    if (!state.dialogue && performance.now() - state.lastInteraction > 14000) {
      if (state.energy < 22) whisper("唔……有点困了，眼皮在打架。");
      else if (nearSakura()) whisper("花瓣落在头发上了，先不拍掉。");
      else if (state.hour > 19) whisper("街灯亮起来了，小镇像换了一张脸。");
      else if (state.hour < 8) whisper("早上的风凉凉的，很舒服。");
      else whisper("今天也想慢慢走一走。");
    }
  }

  // NPC 气泡跟随
  renderer.render(activeScene, camera);

  if (perfEl) {
    perfFrames += 1;
    perfTime += dt;
    if (perfTime >= 0.5) {
      perfFps = Math.round(perfFrames / perfTime);
      perfFrames = 0;
      perfTime = 0;
      perfEl.textContent = [
        `GPU: ${GPU_NAME}`,
        `软件渲染: ${SOFTWARE_GPU ? "是" : "否"}`,
        `画质: ${effectiveQuality()}  FPS: ${perfFps}`,
        `Draw calls: ${renderer.info.render.calls}`,
        `Triangles: ${renderer.info.render.triangles}`,
        `Pixel ratio: ${renderer.getPixelRatio()}`,
      ].join("\n");
    }
  }
}

/* ── 初始化 ─────────────────────────────────────────── */
function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
window.addEventListener("resize", onResize);

updateSky(true);
if (initialWeather) applyWeather(initialWeather);
updateMoodUI();
buildChoices();
$("btn-time").textContent = realTimeMode ? "现实时间" : `时间 ×${state.speed}`;
$("btn-time").classList.toggle("active", realTimeMode);
if (SOFTWARE_GPU) {
  setTimeout(
    () => whisper("检测到浏览器在用 CPU 软件渲染，已自动切到低画质；开启硬件加速会流畅很多。"),
    2400
  );
}

// 页面刚打开时，先跟常驻世界对一下位置，避免页面在街上、她说在图书馆
async function syncStartPosition() {
  if (params.get("inside")) {
    worldSynced = true;
    return;
  }
  try {
    const response = await fetch(`${WORLD_BASE}/town/perception`);
    const data = await response.json();
    if (!data || !data.ok) return;
    if (data.inside && interiors.rooms[data.inside] && !state.inside) {
      await enterBuilding(data.inside);
    }
    const furnitureId = String(data.furniture || "");
    if (!data.working && furnitureId && FURNITURE[furnitureId]) {
      const def = FURNITURE[furnitureId];
      let key = Object.keys(def.actions)[0];
      if (data.sleeping && def.actions.sleep) key = "sleep";
      else if (data.pose === "lie" && def.actions.lie) key = "lie";
      else if (data.pose === "sit" && def.actions.sit) key = "sit";
      else if (def.actions.swing) key = "swing";
      await useFurniture(furnitureId, key);
      return;
    }
    applyCommandPose({
      pose: data.pose || "",
      sleeping: Boolean(data.sleeping),
      doing: data.doing || "",
      outfit: data.outfit || "",
      mood: data.mood_text || "",
      working: Boolean(data.working),
    });
  } catch (error) {
    /* 世界服务没起来时保持默认位置 */
  } finally {
    worldSynced = true;
    refreshPerception();
  }
}
if (params.get("noauto") === "1") {
  worldSynced = true;
} else {
  setTimeout(syncStartPosition, 400);
}
setTimeout(() => {
  $("loading").classList.add("done");
  whisper("……樱花落下来了。");
  refreshPerception();
}, 900);

// 每间室内加一层可点击地板
for (const room of Object.values(interiors.rooms)) {
  const floorPick = new THREE.Mesh(
    new THREE.PlaneGeometry(room.w - 0.6, room.d - 0.6),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  floorPick.rotation.x = -Math.PI / 2;
  floorPick.position.y = 0.045;
  floorPick.userData.floorPick = true;
  room.group.add(floorPick);
}

// 调试参数：?hour=18.6&speed=0&inside=konbini
const hourParam = Number.parseFloat(params.get("hour"));
if (Number.isFinite(hourParam)) state.hour = ((hourParam % 24) + 24) % 24;
const speedParam = Number.parseFloat(params.get("speed"));
if (Number.isFinite(speedParam)) state.speed = speedParam;
const insideParam = params.get("inside");
if (insideParam && interiors.rooms[insideParam]) {
  setTimeout(() => enterBuilding(insideParam), 1400);
}
const poseParam = params.get("pose");
if (poseParam) {
  setTimeout(() => {
    applyCommandPose({
      pose: poseParam,
      sleeping: params.get("sleep") === "1",
      doing: params.get("doing") || "",
    });
  }, 2800);
}
if (params.get("work") === "1") {
  setTimeout(() => {
    state.working = true;
    catgirl.setWorking(true);
    if (state.inside === "konbini") {
      catgirl.moveTo(-4.0, 1.2, 700).then(() => {
        catgirl.setYaw(0);
        catgirl.setPlatform(0.38);
      });
    }
  }, 3200);
}
const furnitureParam = params.get("furniture");
if (furnitureParam) {
  setTimeout(
    () => useFurniture(furnitureParam, params.get("furniture_action") || ""),
    3600
  );
}
if (params.get("debug") === "1") {
  window.__townDebug = {
    state,
    interiors,
    buildings,
    catgirl,
    refs,
    enterBuilding,
    exitBuilding,
    computePerception,
    refreshPerception,
    captureFrame,
    pollTownCommand,
    executeTownCommand,
    commandLog,
    weatherState,
    economyState,
    refreshWeather,
    refreshEconomy,
    economyAction,
  };
}
const camParam = params.get("cam");
if (camParam) {
  const [x, y, z] = camParam.split(",").map(Number);
  if ([x, y, z].every(Number.isFinite)) camera.position.set(x, y, z);
}
const targetParam = params.get("target");
if (targetParam) {
  const [x, y, z] = targetParam.split(",").map(Number);
  if ([x, y, z].every(Number.isFinite)) controls.target.set(x, y, z);
}
if (params.get("follow") === "1") {
  setTimeout(() => focusOnHer(11, 5), 1600);
}
const herParam = params.get("her");
if (herParam) {
  const [hx, hz] = herParam.split(",").map(Number);
  if ([hx, hz].every(Number.isFinite)) {
    setTimeout(() => {
      catgirl.teleport(hx, hz, townGroundHeight(hx, hz));
      catgirl.setGroundY(townGroundHeight(hx, hz), true);
    }, 1200);
  }
}
const faceParam = params.get("face");
if (faceParam !== null) {
  const yaw = Number.parseFloat(faceParam);
  if (Number.isFinite(yaw)) setTimeout(() => catgirl.setYaw(yaw), 1500);
}
controls.update();
updateSky(true);

setInterval(pollTownCommand, 1600);
setInterval(refreshPerception, 1800);
setInterval(refreshWeather, 60000);
setInterval(refreshEconomy, 20000);
setTimeout(captureFrame, 2600);
setInterval(captureFrame, SOFTWARE_GPU ? 20000 : 8000);

refreshWeather();
refreshEconomy();

animate();

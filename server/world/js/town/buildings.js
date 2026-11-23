import * as THREE from "three";
import {
  C,
  box,
  cyl,
  plane,
  sphere,
  toon,
  glow,
  glass,
  addOutline,
  addSign,
  addLightbox,
  canvasTexture,
  label,
  markInteractive,
  makeRNG,
  signTexture,
} from "./kit.js";
import {
  facadeDetails,
  addStringLights,
  addKeiTruck,
  addSurfboard,
  addSandals,
  addClosedUmbrella,
  addAshtray,
  addMagazineRack,
  addParasol,
  addBench,
  addBookCart,
  addCrateStack,
  addSack,
  addHangingBasket,
  addGasCylinder,
  addVendingMachine,
  addFence,
  addNoticeBoard,
  addShoeLockers,
  addTimetable,
  addParkingSign,
  addWallPoster,
} from "./details.js";

/* ── 建筑定义 ───────────────────────────────────────── */
export const BUILDINGS = [
  {
    id: "konbini",
    name: "潮风便利店",
    short: "便利店",
    x1: -25,
    x2: -13,
    z1: 6,
    z2: 13,
    front: "min",
    height: 3.5,
    color: "#eef0e6",
    accent: "#8fc3ad",
    roof: "#4f6a6e",
    sign: "潮風マート",
    sub: "SHIOKAZE MART · 24H",
    doorX: -20,
    interior: "konbini",
    style: "konbini",
  },
  {
    id: "cafe",
    name: "喫茶 あかり",
    short: "咖啡店",
    x1: -11,
    x2: -6,
    z1: 6,
    z2: 12,
    front: "min",
    height: 3.3,
    color: "#dfe9dd",
    accent: "#6f8f63",
    roof: "#4d6455",
    sign: "喫茶 あかり",
    sub: "COFFEE & CAKE",
    doorX: -8.5,
    interior: "cafe",
    style: "cafe",
  },
  {
    id: "bookstore",
    name: "本と珈琲",
    short: "书店",
    x1: -4,
    x2: 1,
    z1: 6,
    z2: 12,
    front: "min",
    height: 3.6,
    color: "#d9c2a5",
    accent: "#8a6a4a",
    roof: "#5c4738",
    sign: "本と珈琲",
    sub: "BOOKS & COFFEE",
    doorX: -1.5,
    interior: "bookstore",
    style: "bookstore",
  },
  {
    id: "bakery",
    name: "パン工房 こむぎ",
    short: "面包店",
    x1: 7,
    x2: 12,
    z1: 6,
    z2: 12,
    front: "min",
    height: 3.2,
    color: "#f6dfb0",
    accent: "#d99a5b",
    roof: "#8a5a44",
    sign: "パン工房 こむぎ",
    sub: "BAKERY KOMUGI",
    doorX: 9.5,
    interior: "bakery",
    style: "bakery",
  },
  {
    id: "flower",
    name: "花の店 ふう",
    short: "花店",
    x1: 13,
    x2: 18,
    z1: 6,
    z2: 11.5,
    front: "min",
    height: 3.1,
    color: "#f6e3e6",
    accent: "#d98a9a",
    roof: "#6b5560",
    sign: "花の店 ふう",
    sub: "FLOWER SHOP FUU",
    doorX: 15.5,
    interior: "flower",
    style: "flower",
  },
  {
    id: "pharmacy",
    name: "みなと薬局",
    short: "药局",
    x1: 19,
    x2: 26,
    z1: 6,
    z2: 12,
    front: "min",
    height: 3.4,
    color: "#e8f1ea",
    accent: "#6f9f7f",
    roof: "#56705f",
    sign: "みなと薬局",
    sub: "MINATO PHARMACY",
    doorX: 22.5,
    interior: "pharmacy",
    style: "pharmacy",
  },
  {
    id: "ramen",
    name: "らーめん 灯",
    short: "拉面店",
    x1: -25,
    x2: -19,
    z1: -10,
    z2: -2,
    front: "max",
    height: 3.2,
    color: "#3f3a3a",
    accent: "#c9503f",
    roof: "#3a3434",
    sign: "らーめん 灯",
    sub: "RAMEN AKARI",
    doorX: -22,
    interior: "ramen",
    style: "ramen",
  },
  {
    id: "post",
    name: "朝雾邮便局",
    short: "邮局",
    x1: -17,
    x2: -10,
    z1: -10,
    z2: -2,
    front: "max",
    height: 3.8,
    color: "#e8cbb6",
    accent: "#b8574a",
    roof: "#6b4f3c",
    sign: "朝霧郵便局",
    sub: "POST OFFICE",
    doorX: -13.5,
    interior: "post",
    style: "post",
  },
  {
    id: "clinic",
    name: "朝雾诊疗所",
    short: "诊所",
    x1: -8,
    x2: -2,
    z1: -10,
    z2: -2,
    front: "max",
    height: 3.6,
    color: "#f2f4f1",
    accent: "#6f93a8",
    roof: "#5a6a72",
    sign: "朝霧診療所",
    sub: "CLINIC",
    doorX: -5,
    interior: "clinic",
    style: "clinic",
  },
  {
    id: "school",
    name: "朝雾町立小学",
    short: "学校",
    x1: 8,
    x2: 26,
    z1: -15,
    z2: -3,
    front: "max",
    height: 7.4,
    color: "#eee6d6",
    accent: "#c9a468",
    roof: "#55606e",
    sign: "朝霧町立小学校",
    sub: "ASAKIRI ELEMENTARY",
    doorX: 17,
    interior: "school",
    style: "school",
    floors: 2,
  },
  {
    id: "station",
    name: "朝雾站",
    short: "车站",
    x1: 9,
    x2: 20,
    z1: -22,
    z2: -16,
    front: "max",
    height: 4.2,
    color: "#dfc9ad",
    accent: "#7f6650",
    roof: "#3f3f45",
    sign: "朝霧駅",
    sub: "ASAKIRI STATION",
    doorX: 14.5,
    interior: "station",
    style: "station",
  },
  {
    id: "apartment",
    name: "朝雾公寓",
    short: "公寓",
    x1: -10,
    x2: -3,
    z1: 22.2,
    z2: 28,
    front: "min",
    height: 8.6,
    color: "#dfe2dc",
    accent: "#8a7c68",
    roof: "#4f5760",
    sign: "朝霧アパート",
    sub: "ASAKIRI APARTMENT",
    doorX: -6.5,
    interior: "apartment",
    style: "apartment",
    floors: 3,
  },
  {
    id: "library",
    name: "朝雾图书馆",
    short: "图书馆",
    x1: 17,
    x2: 26,
    z1: 22.2,
    z2: 28,
    front: "min",
    height: 4.4,
    color: "#cfae8f",
    accent: "#7f6a52",
    roof: "#5a4638",
    sign: "朝霧図書館",
    sub: "ASAKIRI LIBRARY",
    doorX: 21.5,
    interior: "library",
    style: "library",
  },
];

export const SHRINE = {
  id: "shrine",
  name: "朝雾神社",
  short: "神社",
  x: 11.5,
  z: 24.6,
  door: { x: 11.5, z: 21.4 },
  interior: null,
};

/* ── 公共小工具 ─────────────────────────────────────── */
function frontInfo(def) {
  const w = def.x2 - def.x1;
  const d = def.z2 - def.z1;
  const cx = (def.x1 + def.x2) / 2;
  const cz = (def.z1 + def.z2) / 2;
  const frontZ = def.front === "min" ? def.z1 : def.z2;
  const outward = def.front === "min" ? -1 : 1;
  const frontRot = def.front === "min" ? Math.PI : 0;
  return { w, d, cx, cz, frontZ, outward, frontRot };
}

let roofTextureCache = new Map();
function roofTexture(color) {
  if (roofTextureCache.has(color)) return roofTextureCache.get(color);
  const texture = canvasTexture(128, 128, (ctx, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
    ctx.lineWidth = 2;
    for (let y = 0; y < h; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(0, 0, 0, 0.18)";
    for (let y = 0; y < h; y += 16) {
      const offset = (y / 16) % 2 ? 8 : 0;
      for (let x = offset; x < w; x += 16) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 16);
        ctx.stroke();
      }
    }
  });
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  roofTextureCache.set(color, texture);
  return texture;
}

function gableRoof(parent, w, d, x, ridgeY, z, color, angle = 0.4, overhang = 0.55) {
  const depth = (d / 2) / Math.cos(angle) + overhang;
  for (const side of [-1, 1]) {
    const texture = roofTexture(color).clone();
    texture.needsUpdate = true;
    texture.repeat.set(Math.max(2, w / 1.8), Math.max(2, depth / 1.8));
    const panel = box(
      parent,
      w + overhang * 2,
      0.14,
      depth,
      color,
      x,
      ridgeY - (depth / 2) * Math.sin(angle),
      z + side * (depth / 2) * Math.cos(angle),
      {
        outline: true,
        outlineOpacity: 0.24,
        material: toon(color, { map: texture }),
      }
    );
    panel.rotation.x = side * angle;

    // 瓦片横纹
    for (const s of [0.26, 0.46, 0.66, 0.86]) {
      const strip = box(
        parent,
        w + overhang * 2 - 0.12,
        0.018,
        0.06,
        "#f4ecdd",
        x,
        ridgeY - s * depth * Math.sin(angle) + 0.085,
        z + side * s * depth * Math.cos(angle),
        { outline: false, material: new THREE.MeshBasicMaterial({ color: "#f4ecdd", transparent: true, opacity: 0.16, depthWrite: false }) }
      );
      strip.rotation.x = side * angle;
    }

    // 檐口板
    const eave = box(
      parent,
      w + overhang * 2 + 0.08,
      0.1,
      0.16,
      "#e6ddcb",
      x,
      ridgeY - depth * Math.sin(angle) + 0.02,
      z + side * depth * Math.cos(angle),
      { outline: false }
    );
    eave.rotation.x = side * angle;
  }
  box(parent, w + overhang * 2 + 0.06, 0.16, 0.24, "#4e463e", x, ridgeY + 0.02, z, { outline: false });
}

let gravelTextureCache = null;
function gravelTexture() {
  if (gravelTextureCache) return gravelTextureCache;
  gravelTextureCache = canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#969b9d";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i += 1) {
      const value = 120 + Math.floor(Math.random() * 70);
      ctx.fillStyle = `rgba(${value}, ${value + 2}, ${value + 3}, ${0.2 + Math.random() * 0.45})`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2.2, 1 + Math.random() * 2.2);
    }
    ctx.strokeStyle = "rgba(70, 74, 78, 0.18)";
    ctx.lineWidth = 2;
    for (let x = 0; x < w; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  });
  return gravelTextureCache;
}

function windowPanel(parent, w, h, x, y, z, rotationY, refs, opts = {}) {
  const mat = new THREE.MeshStandardMaterial({
    color: opts.color || "#cfe2e8",
    emissive: new THREE.Color(opts.glowColor || "#ffd79a"),
    emissiveIntensity: opts.lit ? 0.55 : 0.06,
    roughness: 0.22,
    metalness: 0.12,
  });
  if (refs.windowMats) refs.windowMats.push(mat);
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  pane.position.set(x, y, z);
  pane.rotation.y = rotationY;
  parent.add(pane);
  const frameColor = opts.frame || "#6a6156";
  box(parent, w + 0.12, 0.07, 0.07, frameColor, x, y + h / 2, z + (rotationY === 0 ? 0.02 : -0.02), { outline: false });
  box(parent, w + 0.12, 0.07, 0.07, frameColor, x, y - h / 2, z + (rotationY === 0 ? 0.02 : -0.02), { outline: false });
  box(parent, 0.05, h, 0.06, frameColor, x, y, z + (rotationY === 0 ? 0.02 : -0.02), { outline: false });
  return pane;
}

function shopBackdropTexture(kind, accent) {
  return canvasTexture(1024, 512, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#fff4d8");
    grad.addColorStop(0.58, "#f3d8ab");
    grad.addColorStop(1, "#c9a173");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // 后墙护墙板与地板
    ctx.fillStyle = "rgba(255, 246, 224, 0.32)";
    for (let x = 0; x < w; x += 96) ctx.fillRect(x + 4, 0, 2, h);
    ctx.fillStyle = "rgba(96, 64, 42, 0.32)";
    ctx.fillRect(0, h - 84, w, 84);
    ctx.fillStyle = "rgba(255, 235, 200, 0.16)";
    for (let y = h - 78; y < h; y += 18) ctx.fillRect(0, y, w, 2);

    const shelf = (x, y, sw, sh, rows, cols, palette) => {
      ctx.fillStyle = "rgba(92, 64, 42, 0.78)";
      ctx.fillRect(x, y, sw, sh);
      ctx.fillStyle = "rgba(255, 248, 232, 0.92)";
      ctx.fillRect(x + 6, y + 6, sw - 12, sh - 12);
      const rowH = (sh - 12) / rows;
      for (let r = 0; r < rows; r += 1) {
        ctx.fillStyle = "rgba(92, 64, 42, 0.8)";
        ctx.fillRect(x + 6, y + 6 + (r + 1) * rowH - 4, sw - 12, 4);
        for (let c = 0; c < cols; c += 1) {
          const cw = (sw - 24) / cols - 4;
          ctx.fillStyle = palette[(r + c) % palette.length];
          ctx.fillRect(x + 14 + c * ((sw - 24) / cols), y + 12 + r * rowH, cw, rowH - 12);
          ctx.fillStyle = "rgba(255,255,255,0.55)";
          ctx.fillRect(x + 16 + c * ((sw - 24) / cols), y + 14 + r * rowH, cw * 0.5, 3);
        }
      }
    };

    const fridge = (x, y, fw, fh) => {
      ctx.fillStyle = "#e8f0f0";
      ctx.fillRect(x, y, fw, fh);
      ctx.strokeStyle = "#8fa8a8";
      ctx.lineWidth = 4;
      ctx.strokeRect(x, y, fw, fh);
      for (let d = 0; d < 3; d += 1) {
        const dx = x + 8 + (d * (fw - 16)) / 3;
        const dw = (fw - 16) / 3 - 6;
        ctx.fillStyle = "rgba(180, 225, 235, 0.45)";
        ctx.fillRect(dx, y + 8, dw, fh - 16);
        for (let r = 0; r < 4; r += 1) {
          for (let c = 0; c < 4; c += 1) {
            ctx.fillStyle = ["#c96a5f", "#e3bd58", "#6c9f6c", "#6f8fc4", "#d98aa6"][(r + c + d) % 5];
            ctx.fillRect(dx + 6 + (c * (dw - 12)) / 4, y + 16 + (r * (fh - 30)) / 4, 10, 16);
          }
        }
      }
      ctx.fillStyle = "rgba(90, 130, 150, 0.75)";
      ctx.fillRect(x, y, 4, fh);
    };

    const counter = (x, y, cw, ch, color = "#b98a63") => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, cw, ch);
      ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
      ctx.fillRect(x + 8, y + 8, cw - 16, 10);
      ctx.fillStyle = "rgba(60, 50, 45, 0.8)";
      ctx.fillRect(x + cw * 0.62, y - 30, cw * 0.18, 34);
      ctx.fillStyle = "rgba(255, 240, 180, 0.9)";
      ctx.fillRect(x + cw * 0.64, y - 24, cw * 0.14, 10);
    };

    const poster = (x, y, pw, ph, bg, text, sub = "") => {
      ctx.fillStyle = "#f4ecdd";
      ctx.fillRect(x - 4, y - 4, pw + 8, ph + 8);
      ctx.fillStyle = bg;
      ctx.fillRect(x, y, pw, ph);
      ctx.fillStyle = "rgba(60, 74, 102, 0.9)";
      ctx.textAlign = "center";
      ctx.font = "700 20px 'Microsoft YaHei', sans-serif";
      ctx.fillText(text, x + pw / 2, y + 26);
      if (sub) {
        ctx.font = "500 13px 'Microsoft YaHei', sans-serif";
        ctx.fillText(sub, x + pw / 2, y + 48);
      }
      ctx.textAlign = "left";
    };

    if (kind === "konbini") {
      shelf(34, 124, 280, 250, 4, 6, ["#c96a5f", "#e3bd58", "#6c9f6c", "#6f8fc4", "#d98aa6"]);
      shelf(342, 124, 280, 250, 4, 6, ["#e0bd58", "#d98aa6", "#6c9f6c", "#c96a5f", "#6f8fc4"]);
      shelf(650, 124, 120, 250, 4, 3, ["#6f8fc4", "#c96a5f", "#e3bd58"]);
      fridge(790, 92, 190, 300);
      counter(610, 390, 360, 70, "#a87d55");
      poster(700, 40, 120, 60, "#f3a68b", "夏祭り", "花火大会");
      ctx.fillStyle = "rgba(255, 250, 230, 0.75)";
      for (let i = 0; i < 4; i += 1) ctx.fillRect(80 + i * 240, 18, 150, 12);
    } else if (kind === "cafe") {
      shelf(40, 120, 260, 220, 3, 4, ["#e0cfa8", "#c96a5f", "#9fcbb5"]);
      poster(340, 50, 120, 150, "#f6e3e6", "ケーキ", "本日のおすすめ");
      counter(500, 300, 300, 90, "#a87d55");
      ctx.fillStyle = "rgba(210, 235, 240, 0.55)";
      ctx.fillRect(520, 270, 260, 100);
      for (let i = 0; i < 4; i += 1) {
        ctx.fillStyle = ["#f3c8cf", "#f2d18b", "#e8a7b8", "#f4ecdd"][i];
        ctx.beginPath();
        ctx.ellipse(560 + i * 55, 350, 24, 12, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const tx of [140, 360]) {
        ctx.fillStyle = "rgba(122, 88, 58, 0.8)";
        ctx.fillRect(tx, 360, 110, 8);
        ctx.fillRect(tx + 48, 368, 14, 60);
        ctx.fillStyle = "rgba(255, 246, 228, 0.8)";
        ctx.beginPath();
        ctx.arc(tx + 55, 330, 26, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < 3; i += 1) {
        ctx.fillStyle = "rgba(255, 220, 150, 0.95)";
        ctx.beginPath();
        ctx.arc(220 + i * 220, 60, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(90, 70, 50, 0.5)";
        ctx.fillRect(218 + i * 220, 20, 3, 40);
      }
    } else if (kind === "bookstore") {
      for (let s = 0; s < 4; s += 1) {
        shelf(24 + s * 245, 40, 220, 340, 6, 10, ["#d7a55c", "#a86a5c", "#7f9a80", "#7088a8", "#e0cfa8"]);
      }
      ctx.fillStyle = "rgba(122, 88, 58, 0.85)";
      ctx.fillRect(260, 400, 440, 8);
      ctx.fillRect(300, 408, 18, 60);
      ctx.fillRect(640, 408, 18, 60);
      ctx.fillStyle = "rgba(255, 246, 228, 0.9)";
      ctx.fillRect(460, 432, 80, 40);
    } else if (kind === "bakery") {
      shelf(40, 120, 300, 260, 3, 4, ["#d99a5b", "#e8bd7a", "#c98b52"]);
      ctx.fillStyle = "rgba(120, 78, 46, 0.75)";
      ctx.fillRect(400, 280, 360, 110);
      for (let i = 0; i < 6; i += 1) {
        ctx.fillStyle = ["#d99a5b", "#e8bd7a", "#c98b52"][i % 3];
        ctx.beginPath();
        ctx.ellipse(440 + i * 52, 330, 26, 14, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#8d9096";
      ctx.fillRect(800, 220, 160, 200);
      ctx.fillStyle = "rgba(255, 180, 100, 0.7)";
      ctx.fillRect(820, 250, 120, 70);
      poster(400, 60, 140, 120, "#f7efe2", "焼きたて", "");
    } else if (kind === "flower") {
      for (let i = 0; i < 8; i += 1) {
        const x = 40 + i * 120;
        ctx.fillStyle = "#8f9a96";
        ctx.fillRect(x, 330, 80, 90);
        for (let f = 0; f < 5; f += 1) {
          ctx.fillStyle = ["#e8a7b8", "#f2d18b", "#9fcbb5", "#e39cae", "#f2e6d8"][(i + f) % 5];
          ctx.beginPath();
          ctx.arc(x + 20 + f * 10, 300 - f * 6, 14, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#6f8f63";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(x + 20 + f * 10, 314);
          ctx.lineTo(x + 20 + f * 10, 340);
          ctx.stroke();
        }
      }
    } else if (kind === "pharmacy") {
      for (let s = 0; s < 3; s += 1) {
        shelf(40 + s * 300, 100, 260, 280, 4, 5, ["#dfe8df", "#cfe0d4", "#e8e2d8", "#d8e6ee"]);
      }
      counter(360, 400, 340, 70, "#c9c0b0");
      poster(820, 80, 140, 150, "#e8f1ea", "処方せん", "");
      ctx.fillStyle = "#6f9f7f";
      ctx.fillRect(900, 260, 20, 60);
      ctx.fillRect(880, 280, 60, 20);
    } else {
      shelf(60, 120, 880, 280, 4, 12, ["#e0cfa8", "#c96a5f", "#9fcbb5", "#7088a8"]);
    }

    ctx.fillStyle = "rgba(255, 244, 214, 0.22)";
    ctx.fillRect(0, 0, w, 26);
  });
}

function shopfront(parent, def, info, refs) {
  const { w, frontZ, outward, frontRot } = info;
  const zGlass = frontZ + outward * 0.04;
  const panelW = w - 1.6;
  const glassMesh = new THREE.Mesh(new THREE.PlaneGeometry(panelW, 2.05), glass(0.18));
  glassMesh.position.set(info.cx, 1.4, zGlass);
  glassMesh.rotation.y = frontRot;
  parent.add(glassMesh);

  const backdropMat = new THREE.MeshBasicMaterial({
    map: shopBackdropTexture(def.style, def.accent),
    transparent: false,
  });
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(panelW, 2.05), backdropMat);
  backdrop.position.set(info.cx, 1.4, frontZ + outward * 0.02);
  backdrop.rotation.y = frontRot;
  parent.add(backdrop);

  // 门框与门
  const doorW = 1.55;
  const door = new THREE.Group();
  door.position.set(def.doorX, 0.14, frontZ + outward * 0.1);
  parent.add(door);
  const doorGlass = new THREE.Mesh(new THREE.PlaneGeometry(doorW, 2.2), glass(0.34, "#b8d7d2"));
  doorGlass.position.set(0, 1.1, 0);
  doorGlass.rotation.y = frontRot;
  door.add(doorGlass);
  const frameColor = def.style === "ramen" ? "#5a4636" : "#5f5a52";
  for (const dx of [-doorW / 2, doorW / 2]) {
    box(door, 0.07, 2.28, 0.09, frameColor, dx, 1.14, 0, { outline: false });
  }
  box(door, doorW + 0.14, 0.07, 0.1, frameColor, 0, 2.28, 0, { outline: false });
  box(door, 0.05, 0.28, 0.05, "#c9a468", doorW / 2 - 0.2, 1.08, outward * 0.07, { outline: false });
  const step = box(parent, 2.1, 0.12, 0.9, "#b9b0a0", def.doorX, 0.14, frontZ + outward * 0.55, { outline: false });
  step.rotation.x = 0;

  // 门牌灯
  const doorGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(doorW, 0.16),
    glow("#ffe4b0", 0.9)
  );
  doorGlow.position.set(def.doorX, 2.42, frontZ + outward * 0.12);
  doorGlow.rotation.y = frontRot;
  parent.add(doorGlow);
  if (refs.signMats) refs.signMats.push(doorGlow.material);

  markInteractive(doorGlass, { kind: "door", id: def.id });
  markInteractive(backdrop, { kind: "door", id: def.id });
  door.userData.doorId = def.id;
  label(door, `${def.short}的门`, "door", { id: def.id });

  // 雨棚
  const awningColor = def.accent;
  const count = Math.max(4, Math.round(w / 1.1));
  const segW = (w - 0.4) / count;
  for (let i = 0; i < count; i += 1) {
    const stripe = box(
      parent,
      segW,
      0.08,
      1.1,
      i % 2 ? "#f7efe2" : awningColor,
      def.x1 + 0.2 + segW / 2 + i * segW,
      2.86,
      frontZ + outward * 0.62,
      { outline: false }
    );
    stripe.rotation.x = outward * 0.18;
  }
  box(parent, w - 0.3, 0.07, 0.07, "#8f8a80", info.cx, 2.98, frontZ + outward * 1.12, { outline: false });

  // 招牌
  const signBack = box(parent, w * 0.72, 0.82, 0.12, "#f6ead2", info.cx, def.height - 0.28, frontZ + outward * 0.12, {
    outline: true,
    outlineOpacity: 0.28,
    matOpts: { emissive: new THREE.Color("#ffd9a0"), emissiveIntensity: 0.18 },
  });
  if (refs.signMats) refs.signMats.push(signBack.material);
  addSign(parent, def.sign, def.sub, info.cx, def.height - 0.28, frontZ + outward * 0.2, w * 0.66, 0.7, frontRot);
}

function plainDoor(parent, def, info, refs) {
  const { frontZ, outward, frontRot } = info;
  const door = new THREE.Group();
  door.position.set(def.doorX, 0.14, frontZ + outward * 0.12);
  parent.add(door);

  const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 2.25), glass(0.3, "#b8d7d2"));
  pane.position.set(0, 1.12, 0);
  pane.rotation.y = frontRot;
  door.add(pane);
  for (const dx of [-0.8, 0.8]) {
    box(door, 0.08, 2.34, 0.1, "#5f5a52", dx, 1.17, 0, { outline: false });
  }
  box(door, 1.72, 0.08, 0.11, "#5f5a52", 0, 2.34, 0, { outline: false });
  box(door, 0.05, 0.3, 0.05, "#c9a468", 0.5, 1.08, outward * 0.08, { outline: false });

  // 门厅小雨棚
  box(parent, 2.5, 0.09, 0.95, "#8d9096", def.doorX, 2.62, frontZ + outward * 0.55, { outline: false });
  box(parent, 2.1, 0.11, 0.7, "#b9b0a0", def.doorX, 0.2, frontZ + outward * 0.62, { outline: false });

  markInteractive(pane, { kind: "door", id: def.id });
  label(door, `${def.short}的门`, "door", { id: def.id });
  return door;
}

function backDetails(group, def, info, refs) {
  const { d, frontZ, outward, frontRot } = info;
  const backZ = frontZ - outward * d;
  const backRot = frontRot + Math.PI;
  const surface = backZ - outward * 0.07;
  const stepZ = backZ - outward * 0.62;
  const atEdge = backZ > 26.6 || backZ < -26.6;

  // 后门
  const doorX = def.doorX + (def.x2 - def.x1 > 8 ? 2.2 : 0.8);
  const baseY = def.style === "station" ? 0.56 : 0.14;
  box(group, 1.0, 2.0, 0.08, "#7d6956", doorX, baseY + 1.0, surface, { outline: true, outlineOpacity: 0.3 });
  box(group, 1.2, 0.08, 0.6, "#b9b0a0", doorX, baseY + 0.03, atEdge ? backZ - outward * 0.3 : stepZ, { outline: false });
  box(group, 0.05, 0.28, 0.05, "#c9a468", doorX + 0.32, baseY + 0.96, surface - outward * 0.06, { outline: false });
  addSign(group, def.style === "school" ? "通用門" : def.style === "station" ? "ホーム" : "裏口", "", doorX, baseY + 2.18, surface - outward * 0.04, 0.9, 0.28, backRot, "#efe4d2", "#5a4a3c");
  // 门口小灯
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.07, 7, 5), glow("#ffdca0", 0.9));
  lamp.position.set(doorX - 0.7, baseY + 2.06, surface - outward * 0.18);
  group.add(lamp);

  // 车站后门通向站台的雨棚
  if (def.style === "station") {
    for (const dx of [-1.7, 1.7]) {
      cyl(group, 0.06, 0.07, 2.4, "#7b7f84", doorX + dx, 1.76, backZ - outward * 0.95, { outline: false, segments: 6 });
    }
    box(group, 4.2, 0.09, 2.0, "#8d9096", doorX, 2.98, backZ - outward * 0.95, { outline: false });
    addSign(group, "ホーム", "1番線 · 2番線", doorX, 2.72, backZ - outward * 0.95, 1.5, 0.36, backRot, "#f4ecdd", "#3c4a66");
  }

  // 后窗
  const winW = Math.min(1.4, (def.x2 - def.x1) * 0.22);
  windowPanel(group, winW, 0.95, def.x1 + 1.1, 1.95, surface, backRot, refs, { lit: false });
  if (def.height > 4.4) {
    windowPanel(group, winW, 0.95, def.x1 + 1.1, 4.0, surface, backRot, refs, { lit: false });
  }
  if (def.x2 - def.x1 > 8) {
    windowPanel(group, winW, 0.95, def.x2 - 1.4, 1.95, surface, backRot, refs, { lit: false });
  }

  // 空调外机
  const ac = new THREE.Group();
  ac.position.set(def.x2 - 0.75, 0.9, backZ - outward * 0.45);
  ac.rotation.y = backRot;
  box(ac, 0.8, 0.55, 0.45, "#d9d7cd", 0, 0.28, 0, { outline: true });
  const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.03, 12), toon("#7d8588"));
  fan.rotation.x = Math.PI / 2;
  fan.position.z = 0.24;
  ac.add(fan);
  group.add(ac);
  if (refs.fans) refs.fans.push(fan);

  // 管道与电表
  cyl(group, 0.05, 0.05, def.height * 0.9, "#8d8a84", def.x1 + 0.18, def.height * 0.45, backZ - outward * 0.12, { outline: false, segments: 6 });
  box(group, 0.36, 0.28, 0.12, "#b9b3a5", def.x2 - 0.3, 1.5, backZ - outward * 0.1, { outline: false });

  // 后巷杂物
  const crates = [
    [def.x1 + 2.5, backZ - outward * 0.9, 0.5],
    [def.x1 + 3.1, backZ - outward * 0.75, 0.4],
    [def.x1 + 2.7, backZ - outward * 1.15, 0.36],
  ];
  if (!atEdge) {
    for (const [x, z, size] of crates) {
      const crate = box(group, size, size * 0.9, size, "#a9825d", x, 0.14 + size * 0.45, z, { outline: true, outlineOpacity: 0.3 });
      crate.rotation.y = (x - def.x1) * 0.4;
    }
    if (def.style !== "school") {
      const bin = box(group, 0.42, 0.7, 0.42, "#6f8fa4", def.x2 - 1.6, 0.5, backZ - outward * 0.85, { outline: true });
      bin.rotation.y = 0.2;
    }
  }

  // 檐口与排水
  box(group, def.x2 - def.x1, 0.1, 0.08, "#e6ddcb", (def.x1 + def.x2) / 2, def.height + 0.02, backZ - outward * 0.12, { outline: false });
}

function addVerticalSign(parent, text, x, y, z, height, rotationY, bg = "#f4ecdd", fg = "#3c4a66") {
  const chars = Array.from(String(text)).slice(0, 5);
  const texture = canvasTexture(128, 512, (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(60, 74, 102, 0.35)";
    ctx.lineWidth = 6;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.fillStyle = fg;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "700 68px 'Microsoft YaHei', 'PingFang SC', serif";
    const step = h / (chars.length + 0.5);
    chars.forEach((char, index) => {
      ctx.fillText(char, w / 2, step * (index + 0.75));
    });
    ctx.fillStyle = "#c9503f";
    ctx.fillRect(0, 0, w, 14);
  });
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotationY;
  box(group, 0.5, height, 0.07, "#efe4d2", 0, 0, 0, { outline: true, outlineOpacity: 0.3 });
  const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide });
  for (const side of [-1, 1]) {
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.44, height - 0.08), material);
    face.position.z = side * 0.045;
    face.rotation.y = side < 0 ? Math.PI : 0;
    group.add(face);
  }
  box(group, 0.5, 0.05, 0.05, "#8a7a64", 0.28, height / 2 - 0.1, 0, { outline: false });
  parent.add(group);
  return group;
}

function addPlant(parent, x, z, scale = 1) {
  const pot = new THREE.Group();
  pot.position.set(x, 0.14, z);
  cyl(pot, 0.16 * scale, 0.12 * scale, 0.26 * scale, "#b0715a", 0, 0.13 * scale, 0, { outline: true, segments: 9 });
  cyl(pot, 0.05 * scale, 0.05 * scale, 0.6 * scale, "#6f8f63", 0, 0.56 * scale, 0, { outline: false, segments: 5 });
  for (let i = 0; i < 5; i += 1) {
    const leaf = new THREE.Mesh(
      new THREE.SphereGeometry(0.16 * scale, 6, 4),
      toon(i % 2 ? "#6f8f63" : "#84a273")
    );
    const angle = (i / 5) * Math.PI * 2;
    leaf.position.set(Math.cos(angle) * 0.16 * scale, 0.7 * scale, Math.sin(angle) * 0.16 * scale);
    leaf.scale.set(1, 0.7, 0.5);
    pot.add(leaf);
  }
  parent.add(pot);
  return pot;
}

function addBicycle(parent, x, z, rotationY = 0, color = "#7c8f93") {
  const group = new THREE.Group();
  group.position.set(x, 0.14, z);
  group.rotation.y = rotationY;
  for (const dx of [-0.55, 0.55]) {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.035, 6, 18), toon("#34343a"));
    wheel.position.set(dx, 0.36, 0);
    wheel.rotation.y = Math.PI / 2;
    wheel.castShadow = true;
    group.add(wheel);
  }
  box(group, 0.9, 0.05, 0.05, color, 0, 0.48, 0, { outline: false });
  box(group, 0.05, 0.42, 0.05, color, 0.1, 0.56, 0, { outline: false });
  box(group, 0.38, 0.28, 0.32, "#d8c7a5", -0.55, 0.72, 0, { outline: false });
  box(group, 0.26, 0.06, 0.1, "#4a3a30", 0.5, 0.7, 0, { outline: false });
  parent.add(group);
  return group;
}

/* ── 各店外观细节 ───────────────────────────────────── */
const EXTRAS = {
  konbini(parent, def, info, refs) {
    // 落地玻璃的竖框
    for (let i = 0; i <= 5; i += 1) {
      box(parent, 0.07, 2.3, 0.1, "#5b5a58", def.x1 + 1.2 + i * ((info.w - 2.4) / 5), 1.3, info.frontZ + info.outward * 0.08, { outline: false });
    }
    // 自动门
    const slideA = box(parent, 0.78, 2.1, 0.06, C.glass, def.doorX - 0.4, 1.2, info.frontZ + info.outward * 0.13, { outline: false, material: glass(0.32) });
    const slideB = box(parent, 0.78, 2.1, 0.06, C.glass, def.doorX + 0.4, 1.2, info.frontZ + info.outward * 0.13, { outline: false, material: glass(0.32) });
    if (refs.slidingDoors) refs.slidingDoors.push({ left: slideA, right: slideB, baseX: def.doorX });
    // 门口地垫
    plane(parent, 2.4, 1.1, "#7f8f86", def.doorX, info.frontZ + info.outward * 1.05, 0.155);
    // 垃圾桶
    for (const [dx, color] of [[-5.2, "#6f8fc4"], [-4.7, "#6ea86e"], [-4.2, "#c85f55"]]) {
      box(parent, 0.34, 0.66, 0.34, color, def.doorX + dx, 0.46, info.frontZ + info.outward * 0.9, { outline: true });
    }
    // 冰淇淋冷冻柜
    box(parent, 1.6, 0.8, 0.8, "#eef3f3", def.x2 - 1.4, 0.54, info.frontZ + info.outward * 1.0, { outline: true });
    const lid = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.62), glass(0.3));
    lid.rotation.x = -Math.PI / 2;
    lid.position.set(def.x2 - 1.4, 0.96, info.frontZ + info.outward * 1.0);
    parent.add(lid);
    // 自行车
    addBicycle(parent, def.x2 - 2.6, info.frontZ + info.outward * 1.5, Math.PI / 2.4);

    // 路口高杆灯箱
    const poleSign = new THREE.Group();
    poleSign.position.set(def.x2 - 0.25, 0.14, info.frontZ + info.outward * 1.65);
    cyl(poleSign, 0.08, 0.11, 5.3, "#6f7278", 0, 2.65, 0, { outline: true, segments: 8 });
    box(poleSign, 1.6, 1.0, 0.22, "#f6ead2", 0, 4.65, 0, {
      outline: true,
      matOpts: { emissive: new THREE.Color("#ffd9a0"), emissiveIntensity: 0.5 },
    });
    for (const rotY of [0, Math.PI]) {
      addSign(poleSign, "潮風マート", "24H", 0, 4.65, rotY === 0 ? 0.13 : -0.13, 1.45, 0.86, rotY, "#f6ead2", "#3c4a66");
    }
    addSign(poleSign, "ATM", "", 0, 3.55, 0.13, 0.8, 0.28, 0, "#6f8fc4", "#f7efe2");
    parent.add(poleSign);
    if (refs.signMats) refs.signMats.push(poleSign.children[1].material);
    label(poleSign, "便利店灯箱", "prop");

    // 停车位与浅蓝色小货车
    addParkingSign(parent, def.x1 + 1.0, info.frontZ + info.outward * 1.3, info.frontRot);
    for (let i = 0; i < 2; i += 1) {
      box(parent, 0.08, 0.012, 2.2, "#f4ecdd", def.x1 + 1.7 + i * 3.2, 0.155, info.frontZ + info.outward * 2.6, { outline: false });
    }
    box(parent, 3.3, 0.012, 0.08, "#f4ecdd", def.x1 + 3.3, 0.155, info.frontZ + info.outward * 1.5, { outline: false });
    addKeiTruck(parent, def.x1 + 3.3, info.frontZ + info.outward * 2.6, "#a9cbd8", Math.PI / 2);

    // 冲浪板、沙滩拖鞋、收起的遮阳伞、烟灰缸、杂志架、周转箱
    addSurfboard(parent, def.x2 - 2.3, info.frontZ + info.outward * 0.55, info.frontRot + 0.22);
    addSandals(parent, def.doorX + 1.2, info.frontZ + info.outward * 1.12, info.frontRot);
    addClosedUmbrella(parent, def.x1 + 4.0, info.frontZ + info.outward * 0.9, 0.36);
    addAshtray(parent, def.doorX - 1.55, info.frontZ + info.outward * 1.2);
    addMagazineRack(parent, def.x1 + 2.4, info.frontZ + info.outward * 0.9, info.frontRot);
    addCrateStack(parent, def.x2 - 3.1, info.frontZ + info.outward * 1.25, 2, "#a9825d");
    addStringLights(parent, def.x1 + 0.4, def.x2 - 0.4, 2.95, info.frontZ + info.outward * 0.95, refs);
  },
  cafe(parent, def, info, refs) {
    // 户外小桌
    const table = new THREE.Group();
    table.position.set(def.x2 - 1.2, 0.14, info.frontZ + info.outward * 1.45);
    cyl(table, 0.34, 0.34, 0.05, "#a87d55", 0, 0.68, 0, { outline: true });
    cyl(table, 0.04, 0.05, 0.65, "#6b6258", 0, 0.34, 0, { outline: false });
    for (const dx of [-0.55, 0.55]) {
      const chair = new THREE.Group();
      chair.position.set(dx, 0.14, 0);
      box(chair, 0.36, 0.05, 0.36, "#b98a63", 0, 0.42, 0, { outline: false });
      box(chair, 0.36, 0.32, 0.05, "#b98a63", 0, 0.6, -0.16, { outline: false });
      for (const lx of [-0.14, 0.14]) {
        for (const lz of [-0.14, 0.14]) {
          box(chair, 0.04, 0.42, 0.04, "#6b6258", lx, 0.21, lz, { outline: false });
        }
      }
      table.add(chair);
    }
    box(table, 0.22, 0.2, 0.22, "#f4ecdd", 0.05, 0.8, 0.04, { outline: false });
    parent.add(table);
    label(table, "露天座位", "prop");
    // 小黑板
    const board = new THREE.Group();
    board.position.set(def.x1 + 0.8, 0.14, info.frontZ + info.outward * 1.0);
    board.rotation.y = info.frontRot;
    box(board, 0.62, 0.9, 0.06, "#5a4a3c", 0, 0.6, 0, { outline: true });
    addSign(board, "本日のケーキ", "いちご  ·  チーズ", 0, 0.62, 0.04, 0.54, 0.68, 0, "#3d3a36", "#f4ecdd");
    board.rotation.z = 0.04;
    parent.add(board);
    addPlant(parent, def.x2 - 0.4, info.frontZ + info.outward * 0.7, 0.9);
    addStringLights(parent, def.x1 + 0.3, def.x2 - 0.3, 3.0, info.frontZ + info.outward * 0.95, refs);
    addParasol(parent, def.x2 - 2.1, info.frontZ + info.outward * 1.9);
    for (const [dx, dz] of [[-0.12, 0.06], [0.14, -0.05]]) {
      cyl(table, 0.045, 0.035, 0.08, "#f4ecdd", dx, 0.73, dz, { outline: false, segments: 8 });
      cyl(table, 0.03, 0.03, 0.01, "#8a6a4a", dx, 0.77, dz, { outline: false, segments: 8 });
    }
  },
  bookstore(parent, def, info, refs) {
    // 橱窗书堆
    for (let i = 0; i < 9; i += 1) {
      box(parent, 0.16, 0.28, 0.05, ["#c96a5f", "#7f9a80", "#d7a55c", "#7088a8", "#e0cfa8"][i % 5], def.x1 + 0.65 + i * 0.26, 1.05 + (i % 3) * 0.02, info.frontZ + info.outward * 0.12, { outline: false });
    }
    addBicycle(parent, def.x2 - 0.6, info.frontZ + info.outward * 1.35, -0.2, "#8a6a4a");
    addPlant(parent, def.x1 + 0.4, info.frontZ + info.outward * 0.7, 0.8);
    addBookCart(parent, def.x1 + 1.55, info.frontZ + info.outward * 1.1, info.frontRot);
  },
  bakery(parent, def, info, refs) {
    // 面包篮
    for (let i = 0; i < 3; i += 1) {
      const basket = new THREE.Group();
      basket.position.set(def.x1 + 0.9 + i * 1.1, 0.14, info.frontZ + info.outward * 0.95);
      cyl(basket, 0.34, 0.3, 0.22, "#a87d55", 0, 0.11, 0, { outline: true, segments: 12 });
      for (let b = 0; b < 3; b += 1) {
        const bread = sphere(basket, 0.11, "#d99a5b", -0.12 + b * 0.12, 0.24, 0, {
          scale: [1.3, 0.7, 0.9],
          segments: 8,
          rings: 6,
        });
        bread.castShadow = true;
      }
      parent.add(basket);
    }
    addSign(parent, "焼きたて", "", def.x2 - 0.9, 2.4, info.frontZ + info.outward * 1.02, 0.9, 0.3, info.frontRot, "#f7efe2", "#b06a3a");
    // 橱窗里的面包
    for (let row = 0; row < 2; row += 1) {
      for (let i = 0; i < 5; i += 1) {
        sphere(
          parent,
          0.1,
          ["#d99a5b", "#e8bd7a", "#c98b52"][(row + i) % 3],
          def.x1 + 1.2 + i * 0.55,
          1.0 + row * 0.45,
          info.frontZ + info.outward * 0.12,
          { scale: [1.35, 0.7, 0.45], segments: 8, rings: 6, castShadow: false }
        );
      }
    }
    addSack(parent, def.x2 - 0.4, info.frontZ + info.outward * 1.0, 0.2);
    addCrateStack(parent, def.x1 + 0.6, info.frontZ + info.outward * 1.25, 2, "#8a6a4a");
  },
  flower(parent, def, info, refs) {
    const colors = ["#e8a7b8", "#f2d18b", "#9fcbb5", "#e39cae", "#f2e6d8"];
    for (let i = 0; i < 7; i += 1) {
      const bucket = new THREE.Group();
      bucket.position.set(def.x1 + 0.6 + i * 0.72, 0.14, info.frontZ + info.outward * 0.95);
      cyl(bucket, 0.18, 0.15, 0.34, "#8f9a96", 0, 0.17, 0, { outline: true, segments: 9 });
      for (let f = 0; f < 5; f += 1) {
        const stem = cyl(bucket, 0.012, 0.012, 0.6, "#6f8f63", (f - 2) * 0.04, 0.6, (f % 2 ? 0.04 : -0.04), { outline: false, segments: 4 });
        const bloom = sphere(bucket, 0.075, colors[(i + f) % colors.length], (f - 2) * 0.05, 0.92, (f % 2 ? 0.05 : -0.05), {
          segments: 7,
          rings: 5,
          castShadow: false,
        });
        bloom.castShadow = false;
      }
      parent.add(bucket);
      label(bucket, "花桶", "prop");
    }
    addPlant(parent, def.x2 - 0.4, info.frontZ + info.outward * 0.7, 1.05);
    addPlant(parent, def.x1 + 0.3, info.frontZ + info.outward * 0.7, 0.9);
    addHangingBasket(parent, def.x1 + 1.0, 2.75, info.frontZ + info.outward * 0.45);
    addHangingBasket(parent, def.doorX, 2.82, info.frontZ + info.outward * 0.45);
    addHangingBasket(parent, def.x2 - 1.0, 2.75, info.frontZ + info.outward * 0.45);
  },
  pharmacy(parent, def, info, refs) {
    // 绿十字
    const cross = new THREE.Group();
    cross.position.set(def.x2 - 0.9, def.height - 0.6, info.frontZ + info.outward * 0.2);
    const mat = glow("#74b48c", 1.1);
    box(cross, 0.62, 0.2, 0.1, "#74b48c", 0, 0, 0, { material: mat, outline: false });
    box(cross, 0.2, 0.62, 0.1, "#74b48c", 0, 0, 0, { material: mat, outline: false });
    parent.add(cross);
    if (refs.signMats) refs.signMats.push(mat);
    box(parent, 0.7, 1.1, 0.12, "#f4ecdd", def.x1 + 0.9, 1.4, info.frontZ + info.outward * 0.15, { outline: false });
    addSign(parent, "処方せん", "受け付け", def.x1 + 0.9, 1.42, info.frontZ + info.outward * 0.23, 0.6, 0.9, info.frontRot, "#f4ecdd", "#3c4a66");
    addBench(parent, def.x2 - 1.8, info.frontZ + info.outward * 1.15, info.frontRot);
    addWallPoster(parent, "予防接種", "受付中", def.x1 + 2.4, 1.5, info.frontZ + info.outward * 0.12, info.frontRot, 0.46, 0.58, "#cfe0d4", refs);
    addPlant(parent, def.x2 - 0.5, info.frontZ + info.outward * 0.7, 1.0);
  },
  ramen(parent, def, info, refs) {
    // 暖帘
    for (let i = 0; i < 4; i += 1) {
      const noren = box(parent, 0.34, 0.62, 0.04, "#33415c", def.doorX - 0.58 + i * 0.39, 2.0, info.frontZ + info.outward * 0.16, { outline: false });
      noren.rotation.z = i % 2 ? 0.01 : -0.01;
    }
    addSign(parent, "らーめん", "", def.doorX, 1.95, info.frontZ + info.outward * 0.19, 1.25, 0.22, info.frontRot, "#33415c", "#f4ecdd");
    // 红灯笼
    for (const dx of [-1.9, 1.9]) {
      const lantern = new THREE.Group();
      lantern.position.set(def.doorX + dx, 2.5, info.frontZ + info.outward * 0.55);
      cyl(lantern, 0.2, 0.2, 0.48, "#c9503f", 0, 0, 0, { outline: true, segments: 12 });
      cyl(lantern, 0.1, 0.1, 0.06, "#3b3434", 0, 0.27, 0, { outline: false, segments: 8 });
      cyl(lantern, 0.1, 0.1, 0.06, "#3b3434", 0, -0.27, 0, { outline: false, segments: 8 });
      const mat = glow("#e8745c", 1.2);
      const glowBall = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), mat);
      lantern.add(glowBall);
      if (refs.signMats) refs.signMats.push(mat);
      parent.add(lantern);
    }
    // 蒸汽
    refs.steam = refs.steam || [];
    for (let i = 0; i < 4; i += 1) {
      const puff = new THREE.Mesh(
        new THREE.PlaneGeometry(0.4, 0.4),
        new THREE.MeshBasicMaterial({ color: "#f6efe4", transparent: true, opacity: 0.0, depthWrite: false })
      );
      puff.position.set(def.doorX - 0.4 + i * 0.28, 2.4, info.frontZ + info.outward * 0.7);
      puff.rotation.y = info.frontRot;
      parent.add(puff);
      refs.steam.push({ mesh: puff, phase: i * 1.4 });
    }
    // 啤酒箱
    for (let i = 0; i < 3; i += 1) {
      box(parent, 0.44, 0.3, 0.34, i % 2 ? "#c9503f" : "#3f5a78", def.x2 - 0.7, 0.3 + i * 0.0, info.frontZ + info.outward * 1.2 + i * 0.38, { outline: false });
    }
    addBench(parent, def.x1 + 2.4, info.frontZ + info.outward * 1.2, info.frontRot);
    addGasCylinder(parent, def.x1 + 0.7, info.frontZ + info.outward * 1.2);
    addWallPoster(parent, "本日", "味噌らーめん", def.x2 - 1.7, 1.55, info.frontZ + info.outward * 0.12, info.frontRot, 0.42, 0.55, "#f7efe2", refs);
  },
  post(parent, def, info, refs) {
    addSign(parent, "〒", "POST", def.doorX + 2.0, def.height - 0.5, info.frontZ + info.outward * 0.16, 1.1, 0.9, info.frontRot, "#f4ecdd", "#b8574a");
    // 公告栏
    const board = new THREE.Group();
    board.position.set(def.x1 + 1.2, 0.14, info.frontZ + info.outward * 0.65);
    board.rotation.y = info.frontRot;
    box(board, 1.7, 1.1, 0.1, "#b28a61", 0, 1.3, 0, { outline: true });
    for (let i = 0; i < 4; i += 1) {
      const note = new THREE.Mesh(
        new THREE.PlaneGeometry(0.32, 0.4),
        new THREE.MeshBasicMaterial({ map: signTexture(i % 2 ? "お知らせ" : "回覧板", "", ["#f3a68b", "#f2d18b", "#9fcbb5", "#e8a7b8"][i], "#3c4a66") })
      );
      note.position.set(-0.55 + (i % 2) * 0.6, 1.5 - Math.floor(i / 2) * 0.46, 0.06);
      board.add(note);
    }
    parent.add(board);
    for (const dx of [-0.7, 0.7]) {
      box(board, 0.07, 1.4, 0.07, "#6b6258", dx, 0.7, 0, { outline: false });
    }
    addBench(parent, def.x2 - 1.6, info.frontZ + info.outward * 1.2, info.frontRot);
    addCrateStack(parent, def.x1 + 0.7, info.frontZ + info.outward * 1.2, 3, "#c9b89c");
    addBicycle(parent, def.x2 - 2.9, info.frontZ + info.outward * 1.45, Math.PI / 2.2, "#8a6a4a");
  },
  clinic(parent, def, info, refs) {
    const mat = glow("#8fb4c8", 0.9);
    box(parent, 0.46, 0.16, 0.08, "#8fb4c8", def.doorX + 1.8, def.height - 0.55, info.frontZ + info.outward * 0.16, { material: mat, outline: false });
    box(parent, 0.16, 0.46, 0.08, "#8fb4c8", def.doorX + 1.8, def.height - 0.55, info.frontZ + info.outward * 0.16, { material: mat, outline: false });
    if (refs.signMats) refs.signMats.push(mat);
    // 坡道
    const ramp = box(parent, 1.8, 0.09, 1.4, "#cfc6b5", def.doorX + 1.0, 0.2, info.frontZ + info.outward * 1.2, { outline: false });
    ramp.rotation.x = info.outward * -0.06;
    addPlant(parent, def.x1 + 0.5, info.frontZ + info.outward * 0.7, 0.9);
    addBench(parent, def.x1 + 1.3, info.frontZ + info.outward * 1.2, info.frontRot);
    addWallPoster(parent, "健康診断", "予約受付", def.x1 + 2.6, 1.55, info.frontZ + info.outward * 0.12, info.frontRot, 0.45, 0.58, "#d8e6ee", refs);
    addPlant(parent, def.x2 - 0.4, info.frontZ + info.outward * 0.7, 0.9);
  },
  school(parent, def, info, refs) {
    // 两层窗，底层中间留出门的位置
    for (const y of [2.1, 5.0]) {
      for (let i = 0; i < 7; i += 1) {
        if (y < 3 && i === 3) continue;
        windowPanel(parent, 1.35, 1.25, def.x1 + 1.6 + i * 2.35, y + 0.4, info.frontZ + info.outward * 0.06, info.frontRot, refs, { lit: y > 4 });
      }
    }
    // 校门
    const gate = new THREE.Group();
    gate.position.set(def.x1 + 4.2, 0.14, info.frontZ + info.outward * 0.9);
    box(gate, 0.16, 2.5, 0.16, "#8a7c68", -1.7, 1.25, 0, { outline: true });
    box(gate, 0.16, 2.5, 0.16, "#8a7c68", 1.7, 1.25, 0, { outline: true });
    box(gate, 3.7, 0.16, 0.2, "#8a7c68", 0, 2.5, 0, { outline: false });
    addSign(gate, "朝霧町立小学校", "", 0, 2.85, 0, 3.2, 0.5, info.frontRot, "#f4ecdd", "#3c4a66");
    parent.add(gate);
    // 自行车棚
    const shed = new THREE.Group();
    shed.position.set(def.x2 - 3.4, 0.14, info.frontZ + info.outward * 1.1);
    for (const dx of [-1.6, 0, 1.6]) {
      cyl(shed, 0.05, 0.06, 2.2, "#7b7f84", dx, 1.1, 0, { outline: false, segments: 6 });
    }
    box(shed, 4.0, 0.09, 1.2, "#8d9096", 0, 2.2, 0.1, { outline: false });
    addBicycle(shed, -1.1, 0.1, Math.PI / 2, "#8a6a4a");
    addBicycle(shed, 0.4, 0.1, Math.PI / 2, "#6f8fa4");
    parent.add(shed);
    // 操场边的樱树
    // （树由 land 统一布置，这里只放旗杆）
    cyl(parent, 0.04, 0.05, 4.0, "#c9c4b8", def.x1 + 2.0, 2.0, info.frontZ + info.outward * 1.5, { outline: false });
    box(parent, 0.9, 0.55, 0.03, "#f4ecdd", def.x1 + 2.45, 3.6, info.frontZ + info.outward * 1.5, { outline: false });
    // 前庭围栏，中间给校门留口
    addFence(parent, def.x1 + 0.3, def.x1 + 1.9, info.frontZ + info.outward * 1.55, 1.0);
    addFence(parent, def.x1 + 6.0, def.x2 - 0.3, info.frontZ + info.outward * 1.55, 1.0);
    addShoeLockers(parent, def.x1 + 2.2, info.frontZ + info.outward * 0.6, info.frontRot);
    addNoticeBoard(parent, def.x2 - 2.4, info.frontZ + info.outward * 1.35, info.frontRot, 1.6);
  },
  station(parent, def, info, refs) {
    // 木格窗与站名牌（中间留给门）
    for (const x of [10.4, 12.1, 17.0, 18.7]) {
      windowPanel(parent, 1.2, 1.1, x, 1.85, info.frontZ + info.outward * 0.06, info.frontRot, refs, { lit: true, glowColor: "#ffcf8a" });
    }
    const board = new THREE.Group();
    board.position.set(def.x1 + 2.2, 0.14, info.frontZ + info.outward * 1.1);
    box(board, 0.12, 2.4, 0.12, "#6f5a44", 0, 1.2, 0, { outline: false });
    addSign(board, "朝霧駅", "ASAKIRI", 0.25, 2.3, 0.06, 1.7, 0.6, info.frontRot, "#f4ecdd", "#3c4a66");
    parent.add(board);
    // 长椅
    const bench = new THREE.Group();
    bench.position.set(def.x2 - 1.4, 0.14, info.frontZ + info.outward * 1.1);
    box(bench, 1.8, 0.08, 0.46, "#a87d55", 0, 0.48, 0, { outline: false });
    box(bench, 1.8, 0.32, 0.08, "#a87d55", 0, 0.7, -0.24, { outline: false });
    for (const dx of [-0.7, 0.7]) {
      box(bench, 0.07, 0.48, 0.4, "#5f6368", dx, 0.24, 0, { outline: false });
    }
    parent.add(bench);
    // 站前时钟
    const clock = new THREE.Group();
    clock.position.set(def.doorX + 2.6, 0.14, info.frontZ + info.outward * 0.8);
    cyl(clock, 0.05, 0.06, 3.0, "#4f5058", 0, 1.5, 0, { outline: true, segments: 6 });
    cyl(clock, 0.34, 0.34, 0.08, "#f4ecdd", 0, 3.1, 0, { outline: true, rotation: [Math.PI / 2, 0, 0], segments: 18 });
    parent.add(clock);
    addVendingMachine(parent, def.x1 + 1.2, info.frontZ + info.outward * 1.2, info.frontRot + Math.PI);
    addTimetable(parent, def.x1 + 3.1, 1.8, info.frontZ + info.outward * 0.12, info.frontRot);
  },
  apartment(parent, def, info, refs) {
    // 三层阳台
    for (let floor = 0; floor < 3; floor += 1) {
      const y = 1.6 + floor * 2.7;
      box(parent, info.w - 0.5, 0.1, 0.9, "#cfc6b5", info.cx, y, info.frontZ + info.outward * 0.45, { outline: false });
      for (const dx of [-info.w / 2 + 0.4, info.w / 2 - 0.4]) {
        box(parent, 0.06, 0.9, 0.06, "#8a7c68", info.cx + dx, y + 0.45, info.frontZ + info.outward * 0.86, { outline: false });
      }
      box(parent, info.w - 0.5, 0.05, 0.05, "#8a7c68", info.cx, y + 0.9, info.frontZ + info.outward * 0.86, { outline: false });
      for (let i = 0; i < 5; i += 1) {
        box(parent, 0.03, 0.8, 0.03, "#9aa0a0", info.cx - info.w / 2 + 0.5 + i * ((info.w - 1) / 4), y + 0.46, info.frontZ + info.outward * 0.88, { outline: false });
      }
    }
    // 她房间的窗（暖光）
    windowPanel(parent, 1.8, 1.2, def.doorX, 3.4, info.frontZ + info.outward * 0.06, info.frontRot, refs, {
      lit: true,
      glowColor: "#ffc27a",
      color: "#ffe2b4",
    });
    // 洗衣
    const laundry = new THREE.Group();
    laundry.position.set(def.doorX + 1.6, 5.6, info.frontZ + info.outward * 0.6);
    box(laundry, 2.0, 0.04, 0.04, "#9aa0a0", 0, 0.1, 0, { outline: false });
    for (let i = 0; i < 3; i += 1) {
      box(laundry, 0.45, 0.55, 0.03, ["#f4ecdd", "#9fcbb5", "#f3a68b"][i], -0.6 + i * 0.6, -0.2, 0, { outline: false });
    }
    parent.add(laundry);
    // 入口信箱
    for (let i = 0; i < 6; i += 1) {
      box(parent, 0.3, 0.22, 0.1, "#8a7c68", def.doorX - 1.2 + (i % 3) * 0.4, 1.3 + Math.floor(i / 3) * 0.3, info.frontZ + info.outward * 0.9, { outline: false });
    }
    addSign(parent, "朝霧アパート", "101 · 102 · 201", def.doorX, 2.25, info.frontZ + info.outward * 0.16, 1.7, 0.45, info.frontRot, "#f4ecdd", "#5a4a3c");

    // 阳台空调与门口小物
    for (let floor = 0; floor < 3; floor += 1) {
      const y = 1.75 + floor * 2.7;
      for (const dx of [-2.0, 2.0]) {
        const ac = new THREE.Group();
        ac.position.set(def.doorX + dx, y, info.frontZ + info.outward * 0.55);
        box(ac, 0.7, 0.5, 0.4, "#d9d7cd", 0, 0, 0, { outline: true, outlineOpacity: 0.25 });
        const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.03, 10), toon("#7d8588"));
        fan.rotation.x = Math.PI / 2;
        fan.position.z = 0.21;
        ac.add(fan);
        parent.add(ac);
        if (refs.fans) refs.fans.push(fan);
      }
    }
    addBicycle(parent, def.doorX - 2.2, info.frontZ + info.outward * 1.25, 0.3, "#8a6a4a");
    addPlant(parent, def.doorX + 2.2, info.frontZ + info.outward * 0.8, 1.0);

    // 西侧防火梯
    const escape = new THREE.Group();
    const ex = def.x1 - 0.55;
    for (let level = 0; level < 3; level += 1) {
      const y = 3.0 + level * 2.7;
      box(escape, 1.1, 0.1, 2.4, "#8d9096", ex, y, def.z1 + 2.3, { outline: false });
      for (const dz of [-1.1, 1.1]) {
        box(escape, 1.1, 0.05, 0.05, "#7b7f84", ex, y + 1.0, def.z1 + 2.3 + dz, { outline: false });
        for (const dx of [-0.5, 0.5]) {
          box(escape, 0.04, 1.0, 0.04, "#7b7f84", ex + dx, y + 0.55, def.z1 + 2.3 + dz, { outline: false });
        }
      }
      if (level < 2) {
        const stair = box(escape, 0.9, 0.09, 3.0, "#9aa0a0", ex, y + 1.35, def.z1 + 2.3 + (level % 2 ? -1.1 : 1.1), { outline: false });
        stair.rotation.x = (level % 2 ? 1 : -1) * 0.62;
      }
      // 侧门
      box(escape, 0.06, 1.9, 0.9, "#7d6956", def.x1 - 0.03, y + 1.0, def.z1 + 2.3, { outline: true, outlineOpacity: 0.25 });
      const sideWin = new THREE.Mesh(
        new THREE.PlaneGeometry(0.9, 0.9),
        new THREE.MeshStandardMaterial({
          color: "#ffe2b4",
          emissive: new THREE.Color("#ffce8a"),
          emissiveIntensity: 0.55,
          roughness: 0.25,
        })
      );
      sideWin.position.set(def.x1 - 0.08, y + 1.9, def.z1 + 1.1);
      sideWin.rotation.y = -Math.PI / 2;
      escape.add(sideWin);
      refs.windowMats.push(sideWin.material);
    }
    parent.add(escape);
    escape.userData.center = { x: ex, z: def.z1 + 2.3 };
    label(escape, "防火梯", "prop");
  },
  library(parent, def, info, refs) {
    // 阶梯与坡道
    for (let i = 0; i < 3; i += 1) {
      box(parent, 3.0, 0.11, 0.42, "#c9c0b0", def.doorX, 0.16 + i * 0.09, info.frontZ + info.outward * (0.5 + i * 0.4), { outline: false });
    }
    const ramp = box(parent, 1.4, 0.08, 2.4, "#bdb4a4", def.doorX + 2.1, 0.2, info.frontZ + info.outward * 1.2, { outline: false });
    ramp.rotation.z = 0.05;
    // 还书箱
    box(parent, 0.5, 0.7, 0.4, "#7f6a52", def.x1 + 0.8, 0.5, info.frontZ + info.outward * 0.9, { outline: true });
    addSign(parent, "返却", "", def.x1 + 0.8, 0.62, info.frontZ + info.outward * 1.11, 0.4, 0.24, info.frontRot, "#f4ecdd", "#5a4a3c");
    addBench(parent, def.x1 + 2.2, info.frontZ + info.outward * 1.3, info.frontRot);
    addNoticeBoard(parent, def.x2 - 1.8, info.frontZ + info.outward * 0.95, info.frontRot, 1.5);
    addPlant(parent, def.x1 + 0.5, info.frontZ + info.outward * 0.75, 1.05);
  },
};

/* ── 神社 ───────────────────────────────────────────── */
function buildShrine(world, refs) {
  const shrine = new THREE.Group();
  world.add(shrine);

  // 参道
  plane(shrine, 3.2, 6.6, "#cabfa8", 11.5, 25.0, 0.14);
  for (let i = 0; i < 5; i += 1) {
    box(shrine, 3.2, 0.1, 0.5, "#b9ae97", 11.5, 0.16, 22.0 + i * 0.9, { outline: false });
  }

  // 鸟居
  const torii = new THREE.Group();
  torii.position.set(11.5, 0.14, 22.1);
  for (const dx of [-1.9, 1.9]) {
    cyl(torii, 0.18, 0.22, 3.6, "#c9503f", dx, 1.8, 0, { outline: true, segments: 10 });
    cyl(torii, 0.26, 0.26, 0.18, "#3a3434", dx, 0.09, 0, { outline: false, segments: 10 });
  }
  box(torii, 5.0, 0.26, 0.34, "#c9503f", 0, 3.55, 0, { outline: true });
  box(torii, 5.8, 0.18, 0.46, "#b5443a", 0, 3.82, 0, { outline: false });
  box(torii, 4.3, 0.18, 0.26, "#c9503f", 0, 2.85, 0, { outline: false });
  addSign(torii, "朝霧神社", "", 0, 3.24, 0.19, 1.5, 0.36, 0, "#c9503f", "#f8efdf");
  shrine.add(torii);
  label(torii, "鸟居", "torii");

  // 石灯笼
  for (const dx of [-2.4, 2.4]) {
    const lantern = new THREE.Group();
    lantern.position.set(11.5 + dx, 0.14, 23.2);
    cyl(lantern, 0.18, 0.24, 0.3, "#9a958a", 0, 0.15, 0, { outline: true, segments: 8 });
    cyl(lantern, 0.1, 0.12, 0.7, "#a9a396", 0, 0.62, 0, { outline: false, segments: 8 });
    box(lantern, 0.42, 0.34, 0.42, "#b9b3a5", 0, 1.12, 0, { outline: true });
    const light = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), glow("#ffdca0", 1.2));
    light.position.set(0, 1.12, 0.22);
    lantern.add(light);
    box(lantern, 0.56, 0.1, 0.56, "#8e8b80", 0, 1.34, 0, { outline: false });
    shrine.add(lantern);
    label(lantern, "石灯笼", "prop");
  }

  // 拜殿
  const hall = new THREE.Group();
  hall.position.set(11.5, 0.14, 25.9);
  box(hall, 5.2, 2.6, 3.6, "#e9dcc6", 0, 1.3, 0, { outline: true });
  box(hall, 4.6, 1.9, 0.1, "#8a6a4a", 0, 1.15, -1.83, { outline: false });
  // 屋顶
  const roof = new THREE.Group();
  roof.position.set(0, 2.7, 0);
  for (const side of [-1, 1]) {
    const panel = box(roof, 6.4, 0.16, 2.7, "#4e4a48", 0, 0.4, side * 1.25, { outline: true, outlineOpacity: 0.3 });
    panel.rotation.x = side * 0.42;
  }
  box(roof, 6.6, 0.18, 0.2, "#3e3a38", 0, 0.9, 0, { outline: false });
  box(roof, 6.8, 0.12, 0.3, "#3e3a38", 0, 0.55, 1.55, { outline: false });
  hall.add(roof);
  // 赛钱箱与铃
  box(hall, 1.8, 0.6, 0.7, "#7a5a3c", 0, 0.4, -2.2, { outline: true });
  for (let i = 0; i < 5; i += 1) {
    box(hall, 1.6, 0.05, 0.06, "#6b4d33", 0, 0.62, -2.35 + i * 0.08, { outline: false });
  }
  cyl(hall, 0.02, 0.02, 0.9, "#d9c8a8", 0, 2.5, -2.2, { outline: false, segments: 5 });
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), toon("#c8a468"));
  bell.scale.y = 0.8;
  bell.position.set(0, 2.0, -2.2);
  hall.add(bell);
  // 绘马架
  const ema = new THREE.Group();
  ema.position.set(8.9, 0.14, 24.4);
  box(ema, 2.0, 1.2, 0.1, "#a9825d", 0, 1.3, 0, { outline: false });
  for (let i = 0; i < 6; i += 1) {
    const plank = box(ema, 0.34, 0.26, 0.03, "#e9dcc6", -0.75 + (i % 3) * 0.55, 1.5 - Math.floor(i / 3) * 0.42, 0.08, { outline: false });
    plank.rotation.z = (i % 2 ? 1 : -1) * 0.04;
  }
  for (const dx of [-0.9, 0.9]) {
    box(ema, 0.08, 1.3, 0.08, "#6b5140", dx, 0.65, 0, { outline: false });
  }
  shrine.add(ema);
  label(ema, "绘马架", "prop");

  // 御神签
  const omikuji = new THREE.Group();
  omikuji.position.set(14.0, 0.14, 23.6);
  box(omikuji, 0.8, 1.1, 0.5, "#a9825d", 0, 0.55, 0, { outline: true });
  addSign(omikuji, "おみくじ", "100円", 0, 1.1, 0.27, 0.6, 0.3, 0, "#f4ecdd", "#b8574a");
  shrine.add(omikuji);
  label(omikuji, "御神签", "omikuji");

  // 狛犬
  for (const dx of [-2.8, 2.8]) {
    const dog = new THREE.Group();
    dog.position.set(11.5 + dx, 0.14, 23.4);
    box(dog, 0.55, 0.3, 0.8, "#a9a396", 0, 0.35, 0, { outline: true });
    box(dog, 0.4, 0.5, 0.32, "#a9a396", 0, 0.72, 0.3, { outline: false });
    box(dog, 0.4, 0.42, 0.08, "#8e8b80", 0, 0.62, 0.48, { outline: false });
    shrine.add(dog);
    label(dog, "狛犬", "prop");
  }

  // 手水舍
  const temizuya = new THREE.Group();
  temizuya.position.set(15.0, 0.14, 25.2);
  for (const dx of [-0.8, 0.8]) {
    for (const dz of [-0.55, 0.55]) {
      cyl(temizuya, 0.07, 0.09, 2.1, "#8a6a4a", dx, 1.05, dz, { outline: false, segments: 6 });
    }
  }
  for (const side of [-1, 1]) {
    const roofPanel = box(temizuya, 2.4, 0.12, 1.4, "#4e4a48", 0, 2.3 + side * 0.18, side * 0.32, { outline: false });
    roofPanel.rotation.x = side * 0.36;
  }
  box(temizuya, 2.5, 0.09, 0.14, "#3e3a38", 0, 2.52, 0, { outline: false });
  box(temizuya, 1.4, 0.5, 0.9, "#a9a396", 0, 0.45, 0, { outline: true });
  const basin = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 0.65),
    new THREE.MeshStandardMaterial({ color: "#7fb4be", roughness: 0.08, metalness: 0.2 })
  );
  basin.rotation.x = -Math.PI / 2;
  basin.position.set(0, 0.71, 0);
  temizuya.add(basin);
  for (const dx of [-0.35, 0, 0.35]) {
    cyl(temizuya, 0.02, 0.02, 0.5, "#c8b98f", dx, 0.85, 0.05, { outline: false, rotation: [0, 0, 0.5], segments: 4 });
  }
  addSign(temizuya, "手水舎", "", 0, 2.72, 0.02, 0.9, 0.26, 0, "#f4ecdd", "#5a4a3c");
  shrine.add(temizuya);
  label(temizuya, "手水舍", "prop");

  shrine.userData.collide = [{ x1: 8.7, x2: 14.3, z1: 23.8, z2: 27.9 }];
  shrine.userData.center = { x: 11.5, z: 25.2 };
  label(shrine, "朝雾神社", "building", { id: "shrine" });
  if (refs.buildings) refs.buildings.push({ id: "shrine", name: "朝雾神社", short: "神社", group: shrine });
  return shrine;
}

/* ── 单栋建筑 ───────────────────────────────────────── */
function buildOne(world, def, refs, rng) {
  const info = frontInfo(def);
  const { w, d, cx, cz, frontZ, outward, frontRot } = info;
  const group = new THREE.Group();
  world.add(group);

  // 主体
  box(group, w, def.height, d, def.color, cx, def.height / 2 + 0.14, cz, { outline: true, outlineOpacity: 0.32 });
  // 基座
  box(group, w + 0.16, 0.36, d + 0.16, "#b9b0a0", cx, 0.28, cz, { outline: false });

  // 外墙横向饰线
  const sidingColor = new THREE.Color(def.color).multiplyScalar(0.9).getStyle();
  const sidingStart = def.style === "school" || def.style === "apartment" ? 1.3 : 2.92;
  for (let y = sidingStart; y < def.height - 0.4; y += 0.52) {
    box(group, w + 0.02, 0.025, 0.03, sidingColor, cx, y, frontZ + outward * 0.035, { outline: false });
  }

  // 屋顶
  if (def.style === "school" || def.style === "apartment" || def.style === "library") {
    box(group, w + 0.5, 0.22, d + 0.5, def.roof, cx, def.height + 0.24, cz, { outline: true, outlineOpacity: 0.25 });
    plane(group, w + 0.24, d + 0.24, "#969b9d", cx, cz, def.height + 0.36, {
      material: new THREE.MeshStandardMaterial({ map: gravelTexture(), roughness: 0.96, metalness: 0 }),
    });
    // 女儿墙
    for (const [bx, bz, bw, bd] of [
      [cx, def.z1 - 0.1, w + 0.5, 0.16],
      [cx, def.z2 + 0.1, w + 0.5, 0.16],
      [def.x1 - 0.1, cz, 0.16, d + 0.5],
      [def.x2 + 0.1, cz, 0.16, d + 0.5],
    ]) {
      box(group, bw, 0.45, bd, "#d8cfc0", bx, def.height + 0.55, bz, { outline: false });
    }
    if (def.style === "apartment") {
      // 屋顶水箱与天线
      cyl(group, 0.7, 0.7, 1.1, "#b9c2c4", cx + 1.2, def.height + 1.0, cz + 1.2, { outline: true, segments: 14 });
      cyl(group, 0.03, 0.03, 2.2, "#6f7278", cx - 1.6, def.height + 1.5, cz - 1.2, { outline: false, segments: 4 });
    }
    if (def.style === "school") {
      // 楼顶栏杆
      for (let i = 0; i <= 10; i += 1) {
        box(group, 0.05, 0.7, 0.05, "#8d9096", def.x1 + 0.3 + i * ((w - 0.6) / 10), def.height + 0.85, def.z2 + 0.1, { outline: false });
      }
      box(group, w + 0.5, 0.05, 0.05, "#8d9096", cx, def.height + 1.2, def.z2 + 0.1, { outline: false });

      // 屋顶泳池
      const pool = new THREE.Group();
      pool.position.set(cx - 3.4, def.height + 0.36, cz + 2.6);
      box(pool, 4.6, 0.5, 3.2, "#d9e4e6", 0, 0.25, 0, { outline: true, outlineOpacity: 0.25 });
      const poolWater = new THREE.Mesh(
        new THREE.PlaneGeometry(4.2, 2.8),
        new THREE.MeshStandardMaterial({
          color: "#6fb7c9",
          roughness: 0.12,
          metalness: 0.2,
          emissive: new THREE.Color("#4f8fa8"),
          emissiveIntensity: 0.18,
        })
      );
      poolWater.rotation.x = -Math.PI / 2;
      poolWater.position.y = 0.52;
      pool.add(poolWater);
      for (let i = 0; i < 3; i += 1) {
        box(pool, 3.9, 0.02, 0.05, "#f4ecdd", 0, 0.54, -0.8 + i * 0.8, { outline: false });
      }
      for (const dx of [-2.1, 2.1]) {
        box(pool, 0.05, 1.0, 0.05, "#8d9096", dx, 1.0, 1.45, { outline: false });
      }
      box(pool, 4.2, 0.05, 0.05, "#8d9096", 0, 1.5, 1.45, { outline: false });
      addSign(pool, "プール", "", 0, 0.75, 1.62, 0.9, 0.3, 0, "#f4ecdd", "#3f6f8a");
      group.add(pool);
      // 楼梯间
      box(group, 2.2, 1.8, 2.0, "#d8cfc0", cx + 4.6, def.height + 1.25, cz - 3.2, { outline: true });
      box(group, 2.5, 0.16, 2.3, "#b9b0a0", cx + 4.6, def.height + 2.2, cz - 3.2, { outline: false });
    }
    // 屋面设备
    const roofY = def.height + 0.35;
    for (const [dx, dz, rw, rh, rd] of [
      [-w * 0.22, -d * 0.12, 1.2, 0.55, 0.9],
      [w * 0.18, d * 0.2, 0.9, 0.4, 0.7],
      [w * 0.05, -d * 0.3, 0.7, 0.7, 0.5],
    ]) {
      box(group, rw, rh, rd, "#b9c2c4", cx + dx, roofY + rh / 2, cz + dz, { outline: true, outlineOpacity: 0.25 });
    }
    box(group, 0.12, 0.5, 0.12, "#8d9096", cx - w * 0.3, roofY + 0.25, cz + d * 0.25, { outline: false });
  } else {
    gableRoof(group, w, d, cx, def.height + 0.22, cz, def.roof);
  }

  // 楼层分隔线
  if (def.height > 4.4) {
    box(group, w + 0.06, 0.12, d + 0.06, "#cfc6b5", cx, 3.15, cz, { outline: false });
  }

  // 底层橱窗（非学校/公寓/车站）
  if (def.style !== "school" && def.style !== "apartment" && def.style !== "station") {
    shopfront(group, def, info, refs);
  } else {
    plainDoor(group, def, info, refs);
  }

  // 上层窗
  if (def.style === "school") {
    // 由 EXTRAS 处理
  } else if (def.style === "apartment") {
    for (let floor = 0; floor < 3; floor += 1) {
      for (let i = 0; i < 2; i += 1) {
        windowPanel(
          group,
          1.05,
          1.1,
          def.x1 + 1.5 + i * 3.3,
          3.1 + floor * 2.7,
          frontZ + outward * 0.06,
          frontRot,
          refs,
          { lit: floor === 1 && i === 0 }
        );
      }
    }
  } else if (def.style === "station") {
    // 由 EXTRAS 处理
  } else if (def.height > 4.2 && def.style !== "library") {
    for (let i = 0; i < 2; i += 1) {
      windowPanel(group, 1.1, 0.95, cx - 1.1 + i * 2.2, def.height - 0.95, frontZ + outward * 0.06, frontRot, refs, { lit: def.style === "library" });
    }
  }

  // 侧墙小窗与管道
  for (const sideX of [def.x1 + 0.06, def.x2 - 0.06]) {
    const pane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.8, 0.9),
      new THREE.MeshStandardMaterial({
        color: "#b9d2da",
        roughness: 0.25,
        emissive: new THREE.Color("#ffce8a"),
        emissiveIntensity: 0.05,
      })
    );
    pane.position.set(sideX, def.height - 1.1, cz + (sideX < cx ? -1.0 : 1.0));
    pane.rotation.y = sideX < cx ? -Math.PI / 2 : Math.PI / 2;
    group.add(pane);
    if (refs.windowMats) refs.windowMats.push(pane.material);
  }
  // 雨水管
  const pipeZ = def.z1 + 0.5;
  cyl(group, 0.055, 0.055, def.height, "#8d8a84", def.x1 + 0.22, def.height / 2 + 0.14, pipeZ, { outline: false, segments: 6 });
  // 空调外机
  if (def.style !== "school") {
    const ac = new THREE.Group();
    ac.position.set(def.x2 - 0.7, 0.9, frontZ + outward * 0.5);
    box(ac, 0.9, 0.6, 0.55, "#d9d7cd", 0, 0.3, 0, { outline: true });
    const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 12), toon("#7d8588"));
    fan.rotation.z = Math.PI / 2;
    fan.position.set(0, 0.32, outward * 0.29);
    ac.add(fan);
    group.add(ac);
    if (refs.fans) refs.fans.push(fan);
    if (refs.drips) {
      for (let i = 0; i < 2; i += 1) {
        const mat = new THREE.MeshBasicMaterial({
          color: "#bfe4ef",
          transparent: true,
          opacity: 0.7,
        });
        const drop = new THREE.Mesh(new THREE.SphereGeometry(0.025, 5, 4), mat);
        drop.position.set(def.x2 - 0.9 + i * 0.3, 0.5, frontZ + outward * 0.9);
        group.add(drop);
        refs.drips.push({ mesh: drop, phase: i * 0.55 });
      }
      const stain = new THREE.Mesh(
        new THREE.CircleGeometry(0.32, 10),
        new THREE.MeshBasicMaterial({ color: "#6f8f96", transparent: true, opacity: 0.2 })
      );
      stain.rotation.x = -Math.PI / 2;
      stain.position.set(def.x2 - 0.75, 0.158, frontZ + outward * 0.95);
      group.add(stain);
    }
  }

  // 店外小物
  const extra = EXTRAS[def.style];
  if (extra) extra(group, def, info, refs);

  // 侧挂竖招牌
  const vertWords = {
    konbini: "潮風",
    cafe: "喫茶",
    bookstore: "本",
    bakery: "パン",
    flower: "花",
    pharmacy: "薬",
    ramen: "麺",
    post: "〒",
    clinic: "診療",
    school: "小学",
    station: "駅",
    apartment: "住",
    library: "図書",
  };
  const [vbg, vfg] =
    def.style === "ramen"
      ? ["#33415c", "#f4ecdd"]
      : def.style === "post"
        ? ["#b8574a", "#fff6e8"]
        : def.style === "pharmacy"
          ? ["#e8f1ea", "#4f7f6a"]
          : ["#f4ecdd", "#3c4a66"];
  addVerticalSign(
    group,
    vertWords[def.id] || def.short,
    def.x1 + 0.55,
    def.height - 0.15,
    frontZ + outward * 0.78,
    1.35,
    frontRot + Math.PI / 2,
    vbg,
    vfg
  );

  // 后立面
  backDetails(group, def, info, refs);

  // 通用立面细节：饰柱、基座、檐沟、落水管、通风口、电表、壁灯、门牌、海报、护柱、排水沟
  facadeDetails(group, def, info, refs);

  // 门牌与交互
  const doorPoint = { x: def.doorX, z: frontZ + outward * 1.15 };
  group.userData.doorPoint = doorPoint;
  group.userData.center = { x: cx, z: cz };
  label(group, def.name, "building", { id: def.id });

  // 门口灯
  const porch = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), glow("#ffdca0", 1.1));
  porch.position.set(def.doorX + 0.9, 2.62, frontZ + outward * 0.28);
  group.add(porch);

  return {
    ...def,
    group,
    info,
    door: doorPoint,
    outside: { x: doorPoint.x, z: frontZ + outward * 1.8 },
    spawn: { x: def.doorX, z: frontZ + outward * 1.8, rot: outward < 0 ? Math.PI : 0 },
  };
}

/* ── 组装全部建筑 ───────────────────────────────────── */
export function buildBuildings(world, refs, rng = makeRNG(11)) {
  const results = [];
  for (const def of BUILDINGS) {
    results.push(buildOne(world, def, refs, rng));
  }
  buildShrine(world, refs);
  refs.buildings = results;
  return results;
}

export function buildingAt(x, z, padding = 0.25) {
  for (const def of BUILDINGS) {
    if (
      x > def.x1 - padding &&
      x < def.x2 + padding &&
      z > def.z1 - padding &&
      z < def.z2 + padding
    ) {
      return def;
    }
  }
  return null;
}

export const SHRINE_HALL = { x1: 8.7, x2: 14.3, z1: 23.8, z2: 27.9 };

import * as THREE from "three";
import { addRoomFurniture } from "./furniture.js";
import {
  C,
  box,
  cyl,
  plane,
  sphere,
  toon,
  glow,
  glass,
  addSign,
  canvasTexture,
  label,
  markInteractive,
  makeRNG,
  pick,
  range,
  wall,
} from "./kit.js";

const rng = makeRNG(2026);

/* ── 通用构件 ───────────────────────────────────────── */
function shell(group, w, d, opts = {}) {
  const wallColor = opts.wall || "#efe4d2";
  const floorColor = opts.floor || "#c9b28f";
  const h = opts.height || 3.2;

  plane(group, w - 0.12, d - 0.12, floorColor, 0, 0, 0.02);
  // 地板缝
  if (opts.planks !== false) {
    for (let x = -w / 2 + 0.5; x < w / 2; x += 0.6) {
      box(group, 0.02, 0.005, d - 0.2, "rgba(0,0,0,0)", x, 0.03, 0, { outline: false, material: new THREE.MeshBasicMaterial({ color: "#9a8264", transparent: true, opacity: 0.18 }) });
    }
  }

  box(group, w, h, 0.16, wallColor, 0, h / 2, -d / 2, { outline: true, outlineOpacity: 0.22 });
  box(group, 0.16, h, d, wallColor, -w / 2, h / 2, 0, { outline: true, outlineOpacity: 0.22 });
  box(group, 0.16, h, d, wallColor, w / 2, h / 2, 0, { outline: true, outlineOpacity: 0.22 });
  // 正面矮墙，方便俯视
  box(group, w, 0.42, 0.16, opts.base || "#b9a98f", 0, 0.21, d / 2, { outline: false });

  // 踢脚线
  box(group, w, 0.12, 0.06, opts.base || "#b9a98f", 0, 0.1, -d / 2 + 0.11, { outline: false });
  for (const sx of [-w / 2 + 0.11, w / 2 - 0.11]) {
    box(group, 0.06, 0.12, d, opts.base || "#b9a98f", sx, 0.1, 0, { outline: false });
  }

  // 顶部横梁
  for (const z of [-d / 2 + 0.2, d / 2 - 0.2]) {
    box(group, w, 0.12, 0.14, opts.beam || "#8d7458", 0, h - 0.06, z, { outline: false });
  }

  // 窗
  const winW = opts.windowW || Math.min(w * 0.45, 3.2);
  const winH = opts.windowH || 1.3;
  const winX = opts.windowX || 0;
  const winY = opts.windowY || 1.75;
  if (opts.noWindow !== true) {
    const pane = new THREE.Mesh(
      new THREE.PlaneGeometry(winW, winH),
      new THREE.MeshBasicMaterial({ map: makeOutsideTexture(opts.outside || "street") })
    );
    pane.position.set(winX, winY, -d / 2 + 0.09);
    group.add(pane);
    box(group, winW + 0.14, 0.08, 0.08, "#8a7a64", winX, winY + winH / 2, -d / 2 + 0.16, { outline: false });
    box(group, winW + 0.14, 0.08, 0.08, "#8a7a64", winX, winY - winH / 2, -d / 2 + 0.16, { outline: false });
    box(group, 0.06, winH, 0.08, "#8a7a64", winX, winY, -d / 2 + 0.16, { outline: false });
  }

  // 室内灯
  const lampA = new THREE.PointLight(opts.light || "#ffd9a4", 1.5, 9, 2);
  lampA.position.set(-w * 0.24, h - 0.5, 0);
  group.add(lampA);
  const lampB = new THREE.PointLight(opts.lightB || "#ffe6c0", 1.1, 8, 2);
  lampB.position.set(w * 0.3, h - 0.6, d * 0.2);
  group.add(lampB);

  // 吊灯
  for (const lx of [-w * 0.25, w * 0.25]) {
    cyl(group, 0.01, 0.01, 0.5, "#6b6258", lx, h - 0.3, 0, { outline: false, segments: 4 });
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.22, 12, 1, false), toon(opts.shade || "#e8d7b6"));
    shade.position.set(lx, h - 0.58, 0);
    shade.rotation.x = Math.PI;
    group.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), glow("#ffe2ad", 1.6));
    bulb.position.set(lx, h - 0.66, 0);
    group.add(bulb);
  }

  return { w, d, h };
}

function makeOutsideTexture(kind) {
  return canvasTexture(512, 320, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    if (kind === "night") {
      grad.addColorStop(0, "#1c2444");
      grad.addColorStop(0.6, "#3a3a5e");
      grad.addColorStop(1, "#5c4a5c");
    } else if (kind === "courtyard") {
      grad.addColorStop(0, "#dbe9ef");
      grad.addColorStop(0.55, "#f7e6d2");
      grad.addColorStop(1, "#a9b98a");
    } else {
      grad.addColorStop(0, "#cfe6ef");
      grad.addColorStop(0.55, "#ffe5c4");
      grad.addColorStop(1, "#b9b39c");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    // 远景屋顶
    ctx.fillStyle = "rgba(90, 80, 92, 0.45)";
    for (let i = 0; i < 7; i += 1) {
      ctx.fillRect(i * 78, 190 + (i % 3) * 14, 62, 130);
      ctx.fillStyle = "rgba(70, 62, 74, 0.5)";
      ctx.beginPath();
      ctx.moveTo(i * 78 - 6, 190 + (i % 3) * 14);
      ctx.lineTo(i * 78 + 31, 160 + (i % 3) * 14);
      ctx.lineTo(i * 78 + 68, 190 + (i % 3) * 14);
      ctx.fill();
      ctx.fillStyle = "rgba(90, 80, 92, 0.45)";
    }
    // 樱花
    ctx.strokeStyle = "rgba(120, 90, 80, 0.55)";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(410, 250);
    ctx.quadraticCurveTo(430, 150, 470, 90);
    ctx.stroke();
    for (let i = 0; i < 18; i += 1) {
      ctx.fillStyle = ["#f6c9d3", "#f2b8c6", "#fae1e6"][i % 3];
      ctx.beginPath();
      ctx.arc(400 + Math.random() * 110, 70 + Math.random() * 110, 16 + Math.random() * 12, 0, Math.PI * 2);
      ctx.fill();
    }
    // 窗光
    ctx.fillStyle = "rgba(255, 240, 200, 0.18)";
    ctx.fillRect(0, 0, w, h * 0.4);
  });
}

function counterBox(group, x, z, w, d, h, color = "#b98a63", top = "#e7d7bd") {
  box(group, w, h, d, color, x, h / 2 + 0.05, z, { outline: true, outlineOpacity: 0.35 });
  box(group, w + 0.08, 0.08, d + 0.08, top, x, h + 0.09, z, { outline: false });
  return { x, z, w, d, h };
}

/* 店里的店员：站在柜台后面，让店里有个活人 */
function clerk(group, x, z, yaw, uniform, apron, hair, line, capColor = "") {
  const c = new THREE.Group();
  c.position.set(x, 0.035, z);
  c.rotation.y = yaw;
  group.add(c);
  const skin = "#f4d6bf";
  for (const side of [-1, 1]) {
    box(c, 0.11, 0.5, 0.13, "#4f5660", side * 0.09, 0.28, 0, { outline: false });
    box(c, 0.13, 0.08, 0.2, "#3f3a36", side * 0.09, 0.04, 0.03, { outline: false });
  }
  box(c, 0.38, 0.52, 0.24, uniform, 0, 0.79, 0, { outline: true, outlineOpacity: 0.3 });
  box(c, 0.28, 0.4, 0.02, apron, 0, 0.76, 0.13, { outline: false });
  box(c, 0.1, 0.04, 0.012, "#e7d7bd", 0.09, 0.88, 0.145, { outline: false });
  for (const side of [-1, 1]) {
    box(c, 0.09, 0.42, 0.1, uniform, side * 0.235, 0.8, 0, { outline: false });
    sphere(c, 0.055, skin, side * 0.235, 0.57, 0, { segments: 6, rings: 5 });
  }
  sphere(c, 0.19, skin, 0, 1.26, 0, { segments: 11, rings: 9 });
  sphere(c, 0.195, hair, 0, 1.29, -0.05, {
    segments: 11,
    rings: 9,
    scale: [1.02, 0.96, 0.92],
  });
  box(c, 0.24, 0.09, 0.05, hair, 0, 1.38, 0.12, { outline: false });
  for (const side of [-1, 1]) {
    box(c, 0.032, 0.045, 0.012, "#2e2a2a", side * 0.07, 1.25, 0.18, {
      outline: false,
    });
  }
  box(c, 0.055, 0.012, 0.01, "#a34a52", 0, 1.16, 0.19, { outline: false });
  if (capColor) {
    cyl(c, 0.19, 0.2, 0.08, capColor, 0, 1.45, -0.02, {
      outline: false,
      segments: 12,
    });
    box(c, 0.26, 0.03, 0.12, capColor, 0, 1.43, 0.1, { outline: false });
  }
  c.userData.label = "店员";
  c.userData.kind = "clerk";
  c.userData.clerkLine = line;
  return c;
}

function tableRound(group, x, z, radius = 0.45, color = "#b98a63") {
  cyl(group, radius, radius, 0.07, color, x, 0.78, z, { outline: true, segments: 16 });
  cyl(group, 0.05, 0.07, 0.72, "#6b6258", x, 0.39, z, { outline: false, segments: 6 });
  cyl(group, radius * 0.55, radius * 0.6, 0.04, "#6b6258", x, 0.05, z, { outline: false, segments: 12 });
}

function chair(group, x, z, rotationY = 0, color = "#b98a63") {
  const c = new THREE.Group();
  c.position.set(x, 0, z);
  c.rotation.y = rotationY;
  box(c, 0.44, 0.06, 0.44, color, 0, 0.46, 0, { outline: false });
  box(c, 0.44, 0.42, 0.06, color, 0, 0.66, -0.2, { outline: false });
  for (const dx of [-0.17, 0.17]) {
    for (const dz of [-0.17, 0.17]) {
      box(c, 0.04, 0.46, 0.04, "#6b6258", dx, 0.23, dz, { outline: false });
    }
  }
  group.add(c);
}

function bookcase(group, x, z, w, h, d, rotationY = 0, seed = 1) {
  const shelf = new THREE.Group();
  shelf.position.set(x, 0, z);
  shelf.rotation.y = rotationY;
  box(shelf, w, h, d, "#8a6a4a", 0, h / 2 + 0.05, 0, { outline: true, outlineOpacity: 0.3 });
  const levels = Math.max(2, Math.floor(h / 0.55));
  const localRng = makeRNG(seed);
  const colors = ["#c96a5f", "#d7a55c", "#7f9a80", "#7088a8", "#e0cfa8", "#a86a78", "#5e7a8c"];
  for (let level = 0; level < levels; level += 1) {
    box(shelf, w - 0.1, 0.05, d - 0.04, "#b98a63", 0, 0.18 + level * 0.52, 0, { outline: false });
    let cursor = -w / 2 + 0.09;
    while (cursor < w / 2 - 0.14) {
      const bw = 0.06 + localRng() * 0.06;
      const bh = 0.28 + localRng() * 0.16;
      box(shelf, bw, bh, d * 0.7, pick(localRng, colors), cursor, 0.22 + level * 0.52 + bh / 2, 0, { outline: false });
      cursor += bw + 0.012;
    }
  }
  group.add(shelf);
  return shelf;
}

function plantIndoor(group, x, z, scale = 1) {
  cyl(group, 0.15 * scale, 0.12 * scale, 0.28 * scale, "#b0715a", x, 0.14 * scale, z, { outline: true, segments: 9 });
  cyl(group, 0.03 * scale, 0.04 * scale, 0.75 * scale, "#5f7f56", x, 0.55 * scale, z, { outline: false, segments: 5 });
  for (let i = 0; i < 6; i += 1) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.18 * scale, 6, 4), toon(i % 2 ? "#6f8f63" : "#84a273"));
    const angle = (i / 6) * Math.PI * 2;
    leaf.position.set(x + Math.cos(angle) * 0.2 * scale, (0.75 + (i % 3) * 0.14) * scale, z + Math.sin(angle) * 0.2 * scale);
    leaf.scale.set(1.1, 0.6, 0.45);
    group.add(leaf);
  }
}

function wallPoster(group, text, sub, x, y, z, w, h, rotationY = 0, bg = "#f4ecdd", fg = "#3c4a66") {
  box(group, w + 0.06, h + 0.06, 0.03, "#8a7a64", x, y, z, { outline: false });
  addSign(group, text, sub, x, y, z + (rotationY === 0 ? 0.03 : -0.03), w, h, rotationY, bg, fg);
}

function makeExit(group, w, d) {
  // 门边的玻璃出口
  const door = new THREE.Group();
  door.position.set(-w / 2 + 0.62, 0, d / 2 - 0.12);
  group.add(door);
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.9), glass(0.26, "#b8d7d2"));
  pane.position.set(0, 0.98, 0);
  door.add(pane);
  for (const dx of [-0.48, 0.48]) {
    box(door, 0.05, 1.98, 0.08, "#6b6258", dx, 1.0, 0, { outline: false });
  }
  box(door, 1.0, 0.06, 0.09, "#6b6258", 0, 1.98, 0, { outline: false });
  box(door, 0.04, 0.24, 0.04, "#c9a468", 0.35, 0.92, 0.06, { outline: false });
  addSign(door, "出口", "", 0, 2.2, 0.05, 0.55, 0.24, 0, "#f4ecdd", "#b8574a");
  markInteractive(pane, { kind: "exit" });
  label(door, "出口", "exit");

  plane(group, 1.2, 0.6, "#8f7f68", -w / 2 + 1.2, d / 2 - 0.55, 0.035);
}

/* ── 各房间 ─────────────────────────────────────────── */
const ROOM_DEFS = {
  konbini: {
    name: "潮风便利店",
    w: 11,
    d: 8,
    wall: "#f4ecdf",
    floor: "#d9cdb9",
    outside: "street",
    build(group, w, d) {
      // 冷柜（后墙）
      box(group, 8.4, 2.2, 0.6, "#e5edf0", 0, 1.15, -d / 2 + 0.55, { outline: true });
      for (let i = 0; i < 6; i += 1) {
        const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.8), glass(0.24));
        pane.position.set(-3.4 + i * 1.36, 1.2, -d / 2 + 0.88);
        group.add(pane);
        for (let r = 0; r < 3; r += 1) {
          for (let c = 0; c < 3; c += 1) {
            box(group, 0.16, 0.24, 0.12, ["#d46a5f", "#e0bd58", "#6ea86e", "#6f8fc4", "#d78fb4"][(r + c + i) % 5], -3.7 + i * 1.36 + c * 0.28, 0.55 + r * 0.44, -d / 2 + 0.75, { outline: false });
          }
        }
      }
      // 中央货架
      for (const z of [-1.4, 0.2, 1.8]) {
        box(group, 5.6, 0.1, 0.6, "#b9b0a0", 1.6, 0.08, z, { outline: false });
        for (const sx of [-1.15, 4.35]) {
          box(group, 0.08, 1.78, 0.6, "#c9c0b0", sx, 0.95, z, { outline: false });
        }
        for (let r = 0; r < 3; r += 1) {
          box(group, 5.6, 0.06, 0.55, "#e2dccd", 1.6, 0.45 + r * 0.5, z, { outline: false });
          box(group, 5.5, 0.05, 0.04, "#f7f2e6", 1.6, 0.48 + r * 0.5, z + 0.29, { outline: false });
          for (let i = 0; i < 12; i += 1) {
            box(group, 0.3, 0.3, 0.38, ["#d46a5f", "#e0bd58", "#6ea86e", "#6f8fc4", "#d78fb4", "#e8d7b6"][(i + r) % 6], -1.1 + i * 0.44, 0.65 + r * 0.5, z, { outline: false });
          }
          for (let i = 0; i < 5; i += 1) {
            box(group, 0.18, 0.07, 0.02, "#fffdf4", 0.1 + i * 0.7, 0.52 + r * 0.5, z + 0.315, { outline: false });
          }
        }
      }
      // 收银台
      counterBox(group, -3.9, 2.0, 2.6, 0.8, 1.0);
      box(group, 0.5, 0.32, 0.4, "#34343a", -4.5, 1.28, 2.0, { outline: false });
      box(group, 0.6, 0.4, 0.5, "#c85f55", -3.3, 1.3, 2.0, { outline: false });
      // 收银台后的踏脚凳，小猫娘打工时站上去
      box(group, 0.42, 0.34, 0.34, "#b98a63", -4.0, 0.17, 1.2, { outline: true });
      addSign(group, "レジ", "", -3.9, 1.45, 2.45, 0.7, 0.24, 0, "#f7efe2", "#3c4a66");
      // 热食柜
      box(group, 1.7, 0.7, 0.9, "#e8c98d", 2.4, 0.5, 2.9, { outline: true });
      const hotGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.5), glass(0.2));
      hotGlass.position.set(2.4, 0.95, 3.36);
      group.add(hotGlass);
      for (let i = 0; i < 3; i += 1) {
        sphere(group, 0.1, "#c98b52", 1.9 + i * 0.45, 0.72, 2.9, { scale: [1.2, 0.6, 1], segments: 7, rings: 5 });
      }
      // 杂志架
      for (let i = 0; i < 5; i += 1) {
        const magazine = box(group, 0.42, 0.58, 0.04, ["#f3a68b", "#9fcbb5", "#f2d18b", "#7fa4c9", "#e8a7b8"][i], 3.4 + i * 0.46, 0.8, 2.6, { outline: false });
        magazine.rotation.x = -0.24;
      }
      // ATM
      box(group, 0.9, 1.8, 0.6, "#4f5660", w / 2 - 0.8, 0.95, 1.9, { outline: true });
      box(group, 0.5, 0.4, 0.05, "#8fd7c0", w / 2 - 0.8, 1.3, 2.22, { outline: false });
      // 冷柜灯带
      box(group, 8.2, 0.06, 0.1, "#eaf9ff", 0, 2.24, -d / 2 + 0.95, {
        outline: false,
        matOpts: { emissive: new THREE.Color("#eaf9ff"), emissiveIntensity: 1.2 },
      });
      // 冰淇淋柜
      box(group, 2.2, 0.9, 0.9, "#eef3f3", -3.0, 0.5, 3.2, { outline: true });
      const iceLid = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.72), glass(0.3));
      iceLid.rotation.x = -Math.PI / 2;
      iceLid.position.set(-3.0, 0.98, 3.2);
      group.add(iceLid);
      for (let i = 0; i < 5; i += 1) {
        cyl(group, 0.13, 0.13, 0.26, ["#e8a7b8", "#f2d18b", "#9fcbb5", "#e4b18b", "#f7efe2"][i], -3.75 + i * 0.36, 1.05, 3.2, { outline: false, segments: 10 });
      }
      // 堂食小吧台
      box(group, 0.8, 0.95, 2.0, "#e6ddcc", w / 2 - 0.65, 0.5, -0.3, { outline: true });
      box(group, 0.86, 0.07, 2.05, "#f4ecdd", w / 2 - 0.65, 1.02, -0.3, { outline: false });
      for (const dz of [-0.85, 0.2]) {
        cyl(group, 0.16, 0.16, 0.07, "#c9503f", w / 2 - 1.35, 0.62, -0.3 + dz, { outline: false, segments: 10 });
        cyl(group, 0.04, 0.05, 0.6, "#4f4a44", w / 2 - 1.35, 0.31, -0.3 + dz, { outline: false, segments: 6 });
      }
      // 购物篮
      for (let i = 0; i < 3; i += 1) {
        box(group, 0.55, 0.3, 0.4, i % 2 ? "#c9503f" : "#6f8fc4", w / 2 - 0.6, 0.22 + i * 0.32, 3.25, { outline: true });
      }
      wallPoster(group, "おにぎり", "新発売", -2.0, 2.45, -d / 2 + 0.1, 1.6, 0.55, 0, "#f7efe2", "#c9503f");
      wallPoster(group, "夏祭り", "花火大会", -1.2, 2.4, -d / 2 + 0.1, 1.7, 0.6);
      clerk(group, -4.85, 1.2, 0, "#6f8fc4", "#f7efe2", "#3a2e2c", "欢迎光临，慢慢看。", "#6f8fc4");
      makeExit(group, w, d);
    },
  },
  cafe: {
    name: "喫茶 あかり",
    w: 7,
    d: 6,
    wall: "#f0e4d2",
    floor: "#b98a63",
    outside: "street",
    build(group, w, d) {
      counterBox(group, 0, -d / 2 + 1.1, 4.6, 0.75, 1.05, "#8a6a4a", "#e0cdb0");
      // 咖啡机
      box(group, 1.0, 0.75, 0.55, "#4e555a", 1.2, 1.35, -d / 2 + 1.1, { outline: true });
      box(group, 0.25, 0.15, 0.2, "#22242a", 1.2, 1.0, -d / 2 + 1.35, { outline: false });
      // 杯子
      for (let i = 0; i < 6; i += 1) {
        cyl(group, 0.07, 0.06, 0.1, "#f4ecdd", -1.5 + i * 0.3, 1.2, -d / 2 + 1.0, { outline: false, segments: 8 });
      }
      // 蛋糕柜
      box(group, 1.7, 0.9, 0.8, "#e8e2d4", -2.1, 0.55, 1.3, { outline: true });
      const cakeGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.55), glass(0.24));
      cakeGlass.position.set(-2.1, 0.98, 1.71);
      group.add(cakeGlass);
      for (let i = 0; i < 3; i += 1) {
        cyl(group, 0.14, 0.14, 0.16, ["#f2d18b", "#e8a7b8", "#f7efe2"][i], -2.55 + i * 0.45, 0.82, 1.3, { outline: false, segments: 10 });
      }
      // 桌椅
      for (const [x, z] of [[1.6, 0.2], [2.1, 2.0], [-1.4, 2.1]]) {
        tableRound(group, x, z, 0.42);
        chair(group, x - 0.62, z, Math.PI / 2);
        chair(group, x + 0.62, z, -Math.PI / 2);
      }
      // 窗边座位
      chair(group, -w / 2 + 1.0, -0.8, Math.PI / 2, "#8a6a4a");
      // 小物件
      // 收银与菜单
      box(group, 0.45, 0.3, 0.38, "#4f5660", -1.6, 1.24, -1.85, { outline: false });
      box(group, 0.5, 0.06, 0.1, "#f4ecdd", -1.6, 1.42, -1.85, { outline: false });
      addSign(group, "MENU", "珈琲  ·  ケーキ  ·  トースト", -2.1, 2.15, -d / 2 + 0.12, 1.4, 0.75, 0, "#3d4a44", "#f4ecdd");
      // 衣帽架
      cyl(group, 0.04, 0.06, 1.8, "#6b5140", w / 2 - 0.55, 0.9, 2.35, { outline: false, segments: 6 });
      for (let i = 0; i < 3; i += 1) {
        cyl(group, 0.02, 0.02, 0.35, "#8a6a4a", w / 2 - 0.55, 1.55, 2.35, { outline: false, rotation: [Math.PI / 2, (i / 3) * Math.PI * 2, 0], segments: 4 });
      }
      // 窗边小桌
      tableRound(group, -w / 2 + 1.2, 0.95, 0.34);
      cyl(group, 0.06, 0.05, 0.1, "#f4ecdd", -w / 2 + 1.05, 0.87, 0.9, { outline: false, segments: 8 });
      cyl(group, 0.06, 0.05, 0.1, "#f4ecdd", -w / 2 + 1.38, 0.87, 1.02, { outline: false, segments: 8 });
      plantIndoor(group, w / 2 - 0.6, 2.0, 1.1);
      plantIndoor(group, -w / 2 + 0.6, 2.3, 0.9);
      wallPoster(group, "本日の珈琲", "あかりブレンド", 1.6, 2.2, -d / 2 + 0.1, 1.5, 0.5, 0, "#5a4a3c", "#f4ecdd");
      clerk(group, -0.4, -2.45, 0, "#3d4a44", "#f4ecdd", "#5a4038", "今天想喝点什么？");
      makeExit(group, w, d);
    },
  },
  bookstore: {
    name: "本と珈琲",
    w: 7,
    d: 6,
    wall: "#e9dcc8",
    floor: "#a9825d",
    outside: "street",
    build(group, w, d) {
      bookcase(group, -w / 2 + 0.45, -1.2, 0.55, 2.6, 3.4, Math.PI / 2, 3);
      bookcase(group, w / 2 - 0.45, -1.0, 0.55, 2.6, 3.6, -Math.PI / 2, 4);
      bookcase(group, 0, -d / 2 + 0.5, 4.6, 2.5, 0.55, 0, 5);
      // 中央矮架
      bookcase(group, 1.3, 1.1, 2.4, 1.35, 0.5, 0, 6);
      // 阅读桌
      box(group, 1.5, 0.07, 0.8, "#8a6a4a", -1.8, 0.76, 1.4, { outline: true });
      for (const dx of [-0.6, 0.6]) {
        for (const dz of [-0.3, 0.3]) {
          cyl(group, 0.035, 0.035, 0.74, "#6b5140", -1.8 + dx, 0.38, 1.4 + dz, { outline: false, segments: 5 });
        }
      }
      box(group, 0.32, 0.06, 0.24, "#f4ecdd", -1.8, 0.82, 1.4, { outline: false });
      chair(group, -1.8, 2.15, Math.PI);
      // 书堆
      for (let i = 0; i < 5; i += 1) {
        box(group, 0.3, 0.05, 0.22, ["#c96a5f", "#7f9a80", "#d7a55c"][i % 3], 1.7, 0.2 + i * 0.055, 2.3, { outline: false });
      }
      // 收银台
      counterBox(group, 2.4, 2.3, 1.3, 0.6, 1.0, "#8a6a4a", "#e7d7bd");
      box(group, 0.42, 0.28, 0.34, "#3f3a36", 2.1, 1.22, 2.3, { outline: false });
      box(group, 0.44, 0.05, 0.1, "#f4ecdd", 2.1, 1.4, 2.3, { outline: false });
      // 阅读椅
      chair(group, -2.7, 1.9, -Math.PI / 2, "#8a6a4a");
      // 新刊堆
      for (let i = 0; i < 4; i += 1) {
        box(group, 0.34, 0.05, 0.26, ["#c96a5f", "#7f9a80", "#d7a55c", "#7088a8"][i], 0.5 + i * 0.42, 0.84, 2.4, { outline: false });
      }
      plantIndoor(group, w / 2 - 0.7, 2.2, 1.0);
      wallPoster(group, "新刊", "入荷しました", 0.2, 2.5, -d / 2 + 0.1, 1.4, 0.45);
      clerk(group, 2.4, 1.75, 0, "#7f9a80", "#f4ecdd", "#3a2e2c", "新刊在靠窗那边。");
      makeExit(group, w, d);
    },
  },
  bakery: {
    name: "パン工房 こむぎ",
    w: 7,
    d: 6,
    wall: "#f6ead4",
    floor: "#b98a63",
    outside: "street",
    build(group, w, d) {
      // 展示柜
      box(group, 3.4, 0.95, 0.85, "#b98a63", -0.2, 0.55, -0.4, { outline: true });
      const glassTop = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.7), glass(0.22));
      glassTop.rotation.x = -Math.PI / 2;
      glassTop.position.set(-0.2, 1.05, -0.4);
      group.add(glassTop);
      for (let i = 0; i < 10; i += 1) {
        sphere(group, 0.13, ["#d99a5b", "#e8bd7a", "#c98b52"][i % 3], -1.6 + (i % 5) * 0.7, 0.86, -0.65 + Math.floor(i / 5) * 0.5, { scale: [1.3, 0.7, 1], segments: 8, rings: 6 });
      }
      // 烤箱
      box(group, 1.5, 1.7, 0.9, "#6f6a64", w / 2 - 1.1, 0.9, -d / 2 + 0.7, { outline: true });
      box(group, 1.1, 0.7, 0.06, "#c98b52", w / 2 - 1.1, 0.95, -d / 2 + 1.17, { outline: false });
      // 面包架
      for (let r = 0; r < 3; r += 1) {
        box(group, 1.8, 0.05, 0.5, "#8a6a4a", -w / 2 + 1.2, 1.0 + r * 0.55, -d / 2 + 0.6, { outline: false });
        for (let i = 0; i < 4; i += 1) {
          sphere(group, 0.1, "#d99a5b", -w / 2 + 0.55 + i * 0.43, 1.1 + r * 0.55, -d / 2 + 0.6, { scale: [1.5, 0.55, 0.8], segments: 7, rings: 5 });
        }
      }
      counterBox(group, 1.7, 1.9, 2.0, 0.7, 1.0);
      box(group, 0.4, 0.28, 0.35, "#34343a", 1.4, 1.24, 1.9, { outline: false });
      // 面粉袋
      for (let i = 0; i < 3; i += 1) {
        const sack = box(group, 0.42, 0.6, 0.32, "#e9dcc6", -w / 2 + 0.65, 0.34, 1.8 + i * 0.45, { outline: true });
        sack.rotation.z = 0.04 * i;
      }
      // 收银
      box(group, 0.42, 0.28, 0.34, "#3f3a36", 1.4, 1.24, 1.9, { outline: false });
      box(group, 0.44, 0.05, 0.1, "#f4ecdd", 1.4, 1.42, 1.9, { outline: false });
      // 烤盘与夹子
      for (let i = 0; i < 4; i += 1) {
        box(group, 0.9, 0.05, 0.55, "#b9b3a5", -w / 2 + 1.0, 0.12 + i * 0.07, 2.35, { outline: false });
      }
      box(group, 0.45, 0.04, 0.08, "#8f9a96", 2.4, 1.15, 1.2, { outline: false });
      addSign(group, "本日のおすすめ", "あんぱん  ·  クリームパン", 2.0, 2.35, -d / 2 + 0.12, 1.9, 0.6, 0, "#3d4a44", "#f4ecdd");
      wallPoster(group, "焼きたて", "こむぎ", -1.2, 2.4, -d / 2 + 0.1, 1.6, 0.55, 0, "#f4e3c4", "#b06a3a");
      clerk(group, 1.7, 1.35, 0, "#f4ecdd", "#8a6a4a", "#8a6a4a", "刚出炉的面包，很香吧。", "#f7efe2");
      makeExit(group, w, d);
    },
  },
  flower: {
    name: "花の店 ふう",
    w: 7,
    d: 6,
    wall: "#f6ece4",
    floor: "#c9b28f",
    outside: "courtyard",
    build(group, w, d) {
      const colors = ["#e8a7b8", "#f2d18b", "#9fcbb5", "#e39cae", "#f2e6d8", "#d98a9a"];
      // 花桶两排
      for (let row = 0; row < 2; row += 1) {
        for (let i = 0; i < 6; i += 1) {
          const bucket = new THREE.Group();
          bucket.position.set(-w / 2 + 0.75 + i * 0.92, 0, -0.6 + row * 1.9);
          cyl(bucket, 0.2, 0.16, 0.4, "#8f9a96", 0, 0.2, 0, { outline: true, segments: 10 });
          for (let f = 0; f < 5; f += 1) {
            cyl(bucket, 0.012, 0.012, 0.7, "#5f7f56", (f - 2) * 0.04, 0.7, (f % 2 ? 0.04 : -0.04), { outline: false, segments: 4 });
            sphere(bucket, 0.09, colors[(i + f + row) % colors.length], (f - 2) * 0.06, 1.05, (f % 2 ? 0.05 : -0.05), { segments: 7, rings: 5 });
          }
          group.add(bucket);
        }
      }
      // 工作台
      box(group, 2.6, 0.08, 1.0, "#b98a63", 1.7, 0.86, 2.1, { outline: true });
      for (const dx of [-1.1, 1.1]) {
        for (const dz of [-0.4, 0.4]) {
          box(group, 0.07, 0.84, 0.07, "#8a6a4a", 1.7 + dx, 0.42, 2.1 + dz, { outline: false });
        }
      }
      // 包装纸
      for (let i = 0; i < 4; i += 1) {
        const roll = cyl(group, 0.07, 0.07, 0.7, ["#f4ecdd", "#f3a68b", "#9fcbb5", "#f2d18b"][i], 1.0 + i * 0.3, 1.0, 2.0, { outline: false, segments: 8 });
        roll.rotation.z = Math.PI / 2;
      }
      // 花束
      for (let i = 0; i < 3; i += 1) {
        const bouquet = new THREE.Group();
        bouquet.position.set(-1.8 + i * 0.6, 0.9, 2.0);
        for (let f = 0; f < 6; f += 1) {
          sphere(bouquet, 0.09, colors[(i + f) % colors.length], (Math.random() - 0.5) * 0.3, 0.25 + Math.random() * 0.2, (Math.random() - 0.5) * 0.2, { segments: 7, rings: 5 });
        }
        cyl(bouquet, 0.03, 0.03, 0.4, "#e9dcc6", 0, 0, 0, { outline: false, segments: 4 });
        group.add(bouquet);
      }
      // 收银与缎带
      box(group, 0.42, 0.28, 0.34, "#3f3a36", 1.3, 1.24, 2.1, { outline: false });
      for (let i = 0; i < 5; i += 1) {
        const spool = cyl(group, 0.09, 0.09, 0.16, ["#f3a68b", "#9fcbb5", "#f2d18b", "#e8a7b8", "#f4ecdd"][i], 2.2 + (i % 3) * 0.22, 0.95, 1.9 + Math.floor(i / 3) * 0.25, { outline: false, segments: 10 });
        spool.rotation.x = Math.PI / 2;
      }
      // 花束冷藏柜
      box(group, 1.3, 1.9, 0.7, "#dfe8e6", -w / 2 + 1.0, 0.98, 2.5, { outline: true });
      const cooler = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.65), glass(0.26));
      cooler.position.set(-w / 2 + 1.0, 1.02, 2.86);
      group.add(cooler);
      for (let i = 0; i < 3; i += 1) {
        sphere(group, 0.12, ["#f3a68b", "#f2d18b", "#e8a7b8"][i], -w / 2 + 0.7 + i * 0.32, 0.9, 2.5, { segments: 7, rings: 5 });
      }
      // 吊盆
      for (const [hx, hz] of [[-2.4, -0.8], [2.5, -0.6], [-0.4, 2.4]]) {
        cyl(group, 0.01, 0.01, 0.5, "#8a7a64", hx, 2.85, hz, { outline: false, segments: 4 });
        cyl(group, 0.16, 0.12, 0.18, "#b0715a", hx, 2.55, hz, { outline: true, segments: 8 });
        for (let i = 0; i < 4; i += 1) {
          sphere(group, 0.13, i % 2 ? "#6f8f63" : "#84a273", hx + Math.cos((i / 4) * 6.28) * 0.14, 2.45, hz + Math.sin((i / 4) * 6.28) * 0.14, { segments: 6, rings: 4 });
        }
      }
      plantIndoor(group, w / 2 - 0.6, 2.3, 1.2);
      wallPoster(group, "ふう", "季節の花束", 0, 2.45, -d / 2 + 0.1, 1.5, 0.5, 0, "#f6ece4", "#b5717f");
      clerk(group, 1.3, 1.5, 0, "#e8a7b8", "#f7efe2", "#5a4038", "要包一束花吗？");
      makeExit(group, w, d);
    },
  },
  pharmacy: {
    name: "みなと薬局",
    w: 7,
    d: 6,
    wall: "#f2f5f0",
    floor: "#d9d4c8",
    outside: "street",
    build(group, w, d) {
      // 药架
      const medColors = ["#eef5f0", "#f7f7f2", "#dfe8e4", "#f4ecdd", "#d8e6ee"];
      const medShelf = (x, z, width, rotY) => {
        const shelf = new THREE.Group();
        shelf.position.set(x, 0, z);
        shelf.rotation.y = rotY;
        group.add(shelf);
        box(shelf, width, 2.5, 0.5, "#eef1e9", 0, 1.25, 0, { outline: true, outlineOpacity: 0.28 });
        for (let r = 0; r < 4; r += 1) {
          box(shelf, width - 0.12, 0.05, 0.44, "#dfe8e4", 0, 0.42 + r * 0.55, 0, { outline: false });
          const count = Math.max(4, Math.floor(width / 0.42));
          for (let i = 0; i < count; i += 1) {
            box(shelf, 0.26, 0.2, 0.12, medColors[(r + i) % medColors.length], -width / 2 + 0.24 + i * 0.42, 0.55 + r * 0.55, 0.3, { outline: false });
            box(shelf, 0.12, 0.07, 0.02, ["#6f9f7f", "#c9503f", "#6f8fc4"][(r + i) % 3], -width / 2 + 0.24 + i * 0.42, 0.57 + r * 0.55, 0.37, { outline: false });
          }
        }
        box(shelf, width - 0.12, 0.1, 0.06, "#b9c9c0", 0, 2.56, 0.18, { outline: false });
      };
      medShelf(-w / 2 + 0.45, -0.4, 3.4, Math.PI / 2);
      medShelf(w / 2 - 0.45, -0.2, 3.0, -Math.PI / 2);
      medShelf(0, -d / 2 + 0.45, 3.6, 0);
      // 墙上的绿十字
      const crossMat = glow("#74b48c", 0.8);
      box(group, 0.7, 0.2, 0.06, "#74b48c", 0, 2.82, -d / 2 + 0.12, { material: crossMat, outline: false });
      box(group, 0.2, 0.7, 0.06, "#74b48c", 0, 2.82, -d / 2 + 0.12, { material: crossMat, outline: false });
      counterBox(group, -1.7, 1.9, 2.4, 0.7, 1.0, "#eef1e9", "#f7f7f2");
      box(group, 0.4, 0.28, 0.35, "#4f5660", -2.0, 1.24, 1.9, { outline: false });
      // 体重计
      cyl(group, 0.32, 0.32, 0.12, "#e8e2d4", 2.1, 0.07, 1.8, { outline: true, segments: 16 });
      box(group, 0.12, 0.55, 0.08, "#8f9a96", 2.1, 0.3, 1.8, { outline: false });
      // 候诊椅
      for (let i = 0; i < 2; i += 1) {
        chair(group, 1.4 + i * 0.75, 2.6, Math.PI, "#8fb4a8");
      }
      // 收银与处方窗
      box(group, 0.42, 0.28, 0.34, "#3f3a36", -2.1, 1.24, 1.9, { outline: false });
      box(group, 0.44, 0.05, 0.1, "#f4ecdd", -2.1, 1.42, 1.9, { outline: false });
      box(group, 1.1, 0.7, 0.12, "rgba(0,0,0,0)", w / 2 - 1.0, 1.8, -1.1, {
        outline: false,
        material: new THREE.MeshStandardMaterial({ color: "#dfe8e4", transparent: true, opacity: 0.55 }),
      });
      addSign(group, "処方せん", "受付", w / 2 - 1.0, 2.1, -1.0, 0.8, 0.3, 0, "#e8f1ea", "#4f7f6a");
      for (let i = 0; i < 5; i += 1) {
        cyl(group, 0.06, 0.06, 0.16, ["#eef1e9", "#cfe0d4", "#f4ecdd"][i % 3], -2.9 + i * 0.28, 1.22, 1.7, { outline: false, segments: 8 });
      }
      plantIndoor(group, w / 2 - 0.6, 2.3, 1.0);
      wallPoster(group, "お薬手帳", "お持ちください", -1.4, 2.35, -d / 2 + 0.1, 1.5, 0.5, 0, "#eef1e9", "#4f7f6a");
      clerk(group, -1.7, 1.35, 0, "#eef1e9", "#dfe8e4", "#3a2e2c", "有处方的话给我就好。");
      makeExit(group, w, d);
    },
  },
  ramen: {
    name: "らーめん 灯",
    w: 7,
    d: 6,
    wall: "#5a4a40",
    floor: "#8f7455",
    outside: "night",
    build(group, w, d) {
      // L 形吧台
      box(group, 3.7, 0.95, 0.7, "#6f5238", 0.2, 0.52, 0.3, { outline: true });
      box(group, 3.8, 0.09, 0.8, "#b98a63", 0.2, 1.03, 0.3, { outline: false });
      for (let i = 0; i < 5; i += 1) {
        const stool = new THREE.Group();
        stool.position.set(-1.5 + i * 0.85, 0, 1.45);
        cyl(stool, 0.18, 0.18, 0.08, "#c9503f", 0, 0.58, 0, { outline: true, segments: 12 });
        cyl(stool, 0.04, 0.05, 0.56, "#4f4a44", 0, 0.29, 0, { outline: false, segments: 6 });
        group.add(stool);
      }
      // 厨房
      box(group, 4.6, 1.0, 1.1, "#7a6a5c", 0.2, 0.55, -d / 2 + 1.1, { outline: true });
      for (let i = 0; i < 3; i += 1) {
        cyl(group, 0.18, 0.16, 0.3, "#6f7278", -1.3 + i * 1.1, 1.2, -d / 2 + 1.0, { outline: true, segments: 10 });
        cyl(group, 0.14, 0.14, 0.03, "#f4ecdd", -1.3 + i * 1.1, 1.37, -d / 2 + 1.0, { outline: false, segments: 10 });
      }
      // 排气罩
      box(group, 4.6, 0.5, 1.3, "#4f5660", 0.2, 2.55, -d / 2 + 1.1, { outline: true });
      // 面碗
      for (let i = 0; i < 4; i += 1) {
        cyl(group, 0.18, 0.12, 0.13, "#f4ecdd", -1.2 + i * 0.75, 1.12, -d / 2 + 1.7, { outline: false, segments: 10 });
        sphere(group, 0.1, "#e8b45c", -1.2 + i * 0.75, 1.16, -d / 2 + 1.7, { scale: [1.2, 0.5, 1], segments: 7, rings: 5 });
      }
      // 啤酒冰箱
      box(group, 0.9, 1.8, 0.7, "#4f6f8c", w / 2 - 0.6, 0.95, 1.9, { outline: true });
      const fridgeGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.5), glass(0.28));
      fridgeGlass.position.set(w / 2 - 0.6, 1.05, 2.26);
      group.add(fridgeGlass);
      // 暖帘
      for (let i = 0; i < 4; i += 1) {
        box(group, 0.5, 0.65, 0.04, "#33415c", -0.85 + i * 0.57, 2.55, d / 2 - 0.2, { outline: false });
      }
      // 食券机
      box(group, 0.65, 1.35, 0.55, "#4f5660", -w / 2 + 0.75, 0.72, 2.05, { outline: true });
      box(group, 0.45, 0.5, 0.05, "#8fd7c0", -w / 2 + 0.75, 0.95, 2.34, { outline: false });
      for (let i = 0; i < 6; i += 1) {
        box(group, 0.1, 0.06, 0.03, "#f4ecdd", -w / 2 + 0.6 + (i % 3) * 0.14, 0.62 - Math.floor(i / 3) * 0.1, 2.34, { outline: false });
      }
      // 调味与餐具
      for (let i = 0; i < 3; i += 1) {
        cyl(group, 0.05, 0.05, 0.16, ["#c9503f", "#f4ecdd", "#3f3a36"][i], -0.9 + i * 0.3, 1.12, 0.25, { outline: false, segments: 8 });
      }
      cyl(group, 0.09, 0.08, 0.24, "#dfe8e6", 1.0, 1.16, 0.3, { outline: false, segments: 10 });
      for (let i = 0; i < 5; i += 1) {
        cyl(group, 0.17, 0.13, 0.09, "#f4ecdd", -0.5 + i * 0.02, 1.05 + i * 0.075, -d / 2 + 1.7, { outline: false, segments: 10 });
      }
      wallPoster(group, "らーめん", "灯", 0, 2.2, -d / 2 + 0.1, 1.4, 0.5, 0, "#33415c", "#f4ecdd");
      clerk(group, 0.2, -0.75, 0, "#33415c", "#f4ecdd", "#2e2a2a", "欢迎，随便坐。");
      makeExit(group, w, d);
    },
  },
  post: {
    name: "朝雾邮便局",
    w: 7,
    d: 6,
    wall: "#f0e2d2",
    floor: "#c9b28f",
    outside: "street",
    build(group, w, d) {
      // 柜台与玻璃隔断
      counterBox(group, 0, 0.1, 5.0, 0.8, 1.05, "#b98a63", "#e7d7bd");
      const partition = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 0.55), glass(0.22));
      partition.position.set(0, 1.6, 0.1);
      group.add(partition);
      for (let i = 0; i < 4; i += 1) {
        box(group, 0.05, 0.55, 0.06, "#8a7a64", -1.8 + i * 1.2, 1.6, 0.1, { outline: false });
      }
      // 秤
      box(group, 0.5, 0.12, 0.4, "#dfe2e0", -1.4, 1.22, 0.1, { outline: false });
      box(group, 0.34, 0.12, 0.24, "#dfe2e0", -1.4, 1.34, 0.1, { outline: false });
      // 包裹
      for (let i = 0; i < 3; i += 1) {
        box(group, 0.55, 0.5, 0.45, "#c9a97f", 1.4 + i * 0.6, 0.3, 1.8, { outline: true });
        box(group, 0.57, 0.06, 0.47, "#e9dcc6", 1.4 + i * 0.6, 0.55, 1.8, { outline: false });
      }
      // 邮票展示
      for (let i = 0; i < 8; i += 1) {
        box(group, 0.22, 0.28, 0.02, ["#e8a7b8", "#f2d18b", "#9fcbb5", "#8fb4d8"][i % 4], -2.4 + (i % 4) * 0.3, 2.1 - Math.floor(i / 4) * 0.38, -d / 2 + 0.12, { outline: false });
      }
      // 邮筒口
      for (let i = 0; i < 3; i += 1) {
        box(group, 0.45, 0.08, 0.1, "#5a4a3c", -1.2 + i * 1.2, 1.9, -d / 2 + 0.1, { outline: false });
      }
      chair(group, -2.2, 2.4, Math.PI, "#b98a63");
      // 邮票展示柜
      box(group, 1.5, 0.9, 0.65, "#e8e2d4", 1.8, 0.5, 2.35, { outline: true });
      const stampTop = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.5), glass(0.25));
      stampTop.rotation.x = -Math.PI / 2;
      stampTop.position.set(1.8, 0.97, 2.35);
      group.add(stampTop);
      for (let i = 0; i < 6; i += 1) {
        box(group, 0.16, 0.02, 0.2, ["#e8a7b8", "#f2d18b", "#9fcbb5", "#8fb4d8"][i % 4], 1.4 + (i % 3) * 0.25, 0.96, 2.2 + Math.floor(i / 3) * 0.3, { outline: false });
      }
      // 印章架与服务铃
      for (let i = 0; i < 4; i += 1) {
        cyl(group, 0.045, 0.05, 0.14, "#a9825d", -0.2 + i * 0.16, 1.18, 0.45, { outline: false, segments: 8 });
      }
      const bell = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), toon("#c8a468"));
      bell.scale.y = 0.7;
      bell.position.set(1.9, 1.19, 0.5);
      group.add(bell);
      cyl(group, 0.03, 0.05, 0.18, "#8a7a64", 1.9, 1.1, 0.5, { outline: false, segments: 6 });
      wallPoster(group, "6月", "郵便局だより", -2.4, 2.1, -d / 2 + 0.1, 1.0, 0.7, 0, "#f4ecdd", "#b8574a");
      wallPoster(group, "〒", "切手・はがき", 2.3, 2.1, -d / 2 + 0.1, 1.2, 0.5, 0, "#f4ecdd", "#b8574a");
      clerk(group, 0, -0.75, 0, "#3c4a66", "#f4ecdd", "#2e2a2a", "寄信还是取包裹？");
      makeExit(group, w, d);
    },
  },
  clinic: {
    name: "朝雾诊疗所",
    w: 7,
    d: 6,
    wall: "#f4f6f3",
    floor: "#dfe2dc",
    outside: "courtyard",
    build(group, w, d) {
      // 受付
      counterBox(group, 1.3, 0.6, 2.2, 0.7, 1.0, "#eef1e9", "#f7f7f2");
      box(group, 0.4, 0.28, 0.35, "#4f5660", 1.0, 1.24, 0.6, { outline: false });
      // 候诊椅
      for (let i = 0; i < 3; i += 1) {
        chair(group, -2.4 + i * 0.8, 1.8, Math.PI, "#8fb4a8");
      }
      // 诊查床与帘子
      box(group, 0.9, 0.6, 2.0, "#e8eef0", -w / 2 + 1.0, 0.35, -0.2, { outline: true });
      sphere(group, 0.2, "#f4ecdd", -w / 2 + 1.0, 0.72, -1.0, { scale: [1.2, 0.5, 1], segments: 8, rings: 6 });
      for (let i = 0; i < 5; i += 1) {
        const curtain = box(group, 0.02, 1.9, 0.32, "#cfdde2", -w / 2 + 1.8, 1.1, -1.4 + i * 0.32, { outline: false });
        curtain.material.transparent = true;
        curtain.material.opacity = 0.7;
      }
      box(group, 0.06, 0.06, 2.2, "#8f9a96", -w / 2 + 1.8, 2.05, -0.4, { outline: false });
      // 药柜
      box(group, 1.2, 1.9, 0.5, "#eef1e9", w / 2 - 0.7, 1.0, -d / 2 + 0.55, { outline: true });
      for (let r = 0; r < 4; r += 1) {
        for (let c = 0; c < 4; c += 1) {
          cyl(group, 0.06, 0.06, 0.16, ["#dfe8df", "#f4ecdd", "#cfe0d4"][(r + c) % 3], w / 2 - 1.1 + c * 0.26, 0.5 + r * 0.4, -d / 2 + 0.82, { outline: false, segments: 6 });
        }
      }
      // 诊查灯
      cyl(group, 0.035, 0.05, 1.9, "#8f9a96", -1.1, 0.95, -1.25, { outline: false, segments: 6 });
      const lampHead = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.28, 12, 1, false), toon("#e8eef0"));
      lampHead.position.set(-1.1, 1.98, -1.25);
      lampHead.rotation.x = Math.PI;
      group.add(lampHead);
      const examGlow = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), glow("#fff1cf", 1.4));
      examGlow.position.set(-1.1, 1.9, -1.25);
      group.add(examGlow);
      // 血压计与药瓶
      box(group, 0.3, 0.16, 0.24, "#dfe8ea", 1.0, 1.22, 0.6, { outline: false });
      for (let i = 0; i < 4; i += 1) {
        cyl(group, 0.055, 0.055, 0.15, ["#dfe8df", "#f4ecdd", "#cfe0d4"][i % 3], w / 2 - 1.2 + i * 0.16, 1.9, -d / 2 + 0.85, { outline: false, segments: 8 });
      }
      addSign(group, "予防接種", "受付中", -1.8, 2.35, -d / 2 + 0.12, 1.4, 0.5, 0, "#f4f6f3", "#6f93a8");
      plantIndoor(group, w / 2 - 0.6, 2.3, 0.95);
      wallPoster(group, "予防接種", "受付中", -1.8, 2.35, -d / 2 + 0.1, 1.4, 0.5, 0, "#f4f6f3", "#6f93a8");
      clerk(group, 1.3, 0.0, 0, "#dfe8e4", "#f4f6f3", "#3a2e2c", "请先坐一会儿。");
      makeExit(group, w, d);
    },
  },
  school: {
    name: "朝雾町立小学 教室",
    w: 10,
    d: 8,
    wall: "#f2ead9",
    floor: "#c9b28f",
    outside: "courtyard",
    noWindow: true,
    build(group, w, d) {
      // 左侧的大窗
      const pane = new THREE.Mesh(
        new THREE.PlaneGeometry(3.6, 1.5),
        new THREE.MeshBasicMaterial({ map: makeOutsideTexture("courtyard") })
      );
      pane.position.set(-w / 2 + 0.09, 2.0, 0.9);
      pane.rotation.y = Math.PI / 2;
      group.add(pane);
      for (const dz of [-1.0, 2.8]) {
        box(group, 0.08, 1.7, 0.08, "#8a7a64", -w / 2 + 0.16, 2.0, dz, { outline: false });
      }
      box(group, 0.08, 0.08, 3.9, "#8a7a64", -w / 2 + 0.16, 2.78, 0.9, { outline: false });
      box(group, 0.08, 0.08, 3.9, "#8a7a64", -w / 2 + 0.16, 1.22, 0.9, { outline: false });
      box(group, 0.08, 1.6, 0.08, "#8a7a64", -w / 2 + 0.16, 2.0, 0.9, { outline: false });
      // 黑板
      box(group, 6.2, 2.0, 0.12, "#3d4a44", 0, 1.9, -d / 2 + 0.18, { outline: true });
      box(group, 6.4, 0.1, 0.24, "#a98a63", 0, 0.9, -d / 2 + 0.2, { outline: false });
      addSign(group, "朝霧町立小学校", "6月 · 教室", 0, 2.9, -d / 2 + 0.12, 2.4, 0.35, 0, "#f2ead9", "#5a4a3c");
      // 黑板字
      const chalk = ["今日の予定", "・国語", "・夏の詩", "・放課後、図書館"].join("   ");
      addSign(group, "今日の予定", "国語  ·  夏の詩  ·  放課後は図書館", 0, 1.9, -d / 2 + 0.25, 5.2, 1.3, 0, "#3d4a44", "#eef1e8");
      // 讲台
      box(group, 1.8, 0.8, 0.7, "#a98a63", -3.2, 0.45, -d / 2 + 1.1, { outline: true });
      box(group, 0.55, 0.04, 0.4, "#f4ecdd", -3.0, 0.87, -d / 2 + 1.0, { outline: false });
      sphere(group, 0.09, "#c9503f", -3.7, 0.92, -d / 2 + 1.1, { scale: [1, 0.9, 1], segments: 8, rings: 6 });
      chair(group, -3.2, -d / 2 + 1.75, 0, "#8a6a4a");
      // 课桌
      for (let row = 0; row < 3; row += 1) {
        for (let col = 0; col < 4; col += 1) {
          const x = -3.0 + col * 2.0;
          const z = -1.0 + row * 1.6;
          box(group, 1.0, 0.06, 0.6, "#c9a97f", x, 0.72, z, { outline: true });
          for (const dx of [-0.4, 0.4]) {
            for (const dz of [-0.22, 0.22]) {
              box(group, 0.05, 0.7, 0.05, "#8a6a4a", x + dx, 0.36, z + dz, { outline: false });
            }
          }
          chair(group, x, z + 0.75, Math.PI, "#a98a63");
          if ((row + col) % 3 === 0) {
            box(group, 0.3, 0.035, 0.22, "#f4ecdd", x - 0.22, 0.77, z + 0.06, { outline: false });
            box(group, 0.3, 0.035, 0.22, "#8fb4c8", x - 0.22, 0.81, z + 0.06, { outline: false });
            cyl(group, 0.012, 0.012, 0.2, "#e8c98d", x + 0.28, 0.76, z + 0.15, { outline: false, rotation: [0, 0, Math.PI / 2], segments: 4 });
          }
        }
      }
      // 储物柜
      for (let i = 0; i < 5; i += 1) {
        box(group, 0.55, 1.3, 0.4, "#c9b28f", w / 2 - 0.55, 0.68, -2.4 + i * 0.62, { outline: true });
        box(group, 0.5, 0.04, 0.03, "#8a6a4a", w / 2 - 0.55, 1.0, -2.4 + i * 0.62, { outline: false });
      }
      // 挂钟
      cyl(group, 0.3, 0.3, 0.06, "#f4ecdd", 0, 2.6, -d / 2 + 0.1, { outline: true, rotation: [Math.PI / 2, 0, 0], segments: 16 });
      // 樱枝从窗外探进来
      cyl(group, 0.04, 0.06, 1.2, "#7d5c40", -w / 2 + 1.2, 2.4, -d / 2 + 0.9, { outline: false, rotation: [0.4, 0, 0.7], segments: 5 });
      for (let i = 0; i < 7; i += 1) {
        sphere(group, 0.12, ["#f6cdd5", "#f2bcc8", "#fae3e6"][i % 3], -w / 2 + 0.9 + i * 0.3, 2.5 + (i % 3) * 0.16, -d / 2 + 0.9, { segments: 6, rings: 5 });
      }
      // 粉笔槽与粉笔
      box(group, 6.0, 0.07, 0.2, "#a98a63", 0, 0.85, -d / 2 + 0.24, { outline: false });
      for (let i = 0; i < 5; i += 1) {
        box(group, 0.18, 0.045, 0.045, "#f4ecdd", -1.6 + i * 0.5, 0.9, -d / 2 + 0.24, { outline: false });
      }
      // 书包挂钩
      for (let i = 0; i < 4; i += 1) {
        box(group, 0.1, 0.18, 0.16, "#8a7a64", w / 2 - 0.18, 1.35, -2.2 + i * 0.7, { outline: false });
        if (i % 2 === 0) {
          const bag = box(group, 0.26, 0.34, 0.3, i === 0 ? "#c96a5f" : "#5f7f8c", w / 2 - 0.38, 1.15, -2.2 + i * 0.7, { outline: false });
          bag.rotation.z = 0.05;
        }
      }
      // 教室后墙海报
      addSign(group, "理科", "観察ノート", w / 2 - 0.14, 2.3, 1.5, 1.0, 0.6, -Math.PI / 2, "#f4ecdd", "#5f8a6a");
      addSign(group, "国語", "夏の詩", w / 2 - 0.14, 2.3, 2.3, 1.0, 0.6, -Math.PI / 2, "#f4ecdd", "#b5717f");
      // 天花板灯（用点光源照亮，不放置可见灯条，避免挡住黑板）
      // 窗帘
      for (const z of [-0.6, 2.4]) {
        const curtain = box(group, 0.04, 1.6, 0.5, "#f3efe4", -w / 2 + 0.18, 2.0, z, { outline: false });
        curtain.material.transparent = true;
        curtain.material.opacity = 0.82;
      }
      makeExit(group, w, d);
    },
  },
  station: {
    name: "朝雾站 候车室",
    w: 8,
    d: 6,
    wall: "#e9dcc6",
    floor: "#b9a98f",
    outside: "night",
    build(group, w, d) {
      // 售票机
      box(group, 1.0, 1.7, 0.6, "#4f5660", -w / 2 + 0.9, 0.95, -0.4, { outline: true });
      box(group, 0.55, 0.5, 0.05, "#8fd7c0", -w / 2 + 0.9, 1.35, -0.08, { outline: false });
      box(group, 0.4, 0.08, 0.05, "#f4ecdd", -w / 2 + 0.9, 0.85, -0.08, { outline: false });
      // 长椅
      for (let i = 0; i < 2; i += 1) {
        const bench = new THREE.Group();
        bench.position.set(0.6 + i * 2.3, 0, 0.4);
        box(bench, 1.9, 0.08, 0.5, "#a87d55", 0, 0.46, 0, { outline: true });
        box(bench, 1.9, 0.34, 0.08, "#a87d55", 0, 0.68, -0.26, { outline: false });
        for (const dx of [-0.75, 0.75]) {
          box(bench, 0.07, 0.44, 0.42, "#5f6368", dx, 0.22, 0, { outline: false });
        }
        group.add(bench);
      }
      // 时刻表
      box(group, 2.4, 1.5, 0.08, "#33415c", 2.4, 1.85, -d / 2 + 0.18, { outline: true });
      addSign(group, "時刻表", "6:12  6:40  7:05", 2.4, 1.85, -d / 2 + 0.23, 2.2, 1.3, 0, "#33415c", "#f4ecdd");
      // 火炉与失物招领
      cyl(group, 0.3, 0.34, 0.8, "#4f5660", -2.2, 0.4, 2.1, { outline: true, segments: 10 });
      box(group, 0.8, 1.0, 0.5, "#a98a63", 3.2, 0.5, 2.2, { outline: true });
      addSign(group, "忘れ物", "", 3.2, 0.75, 2.46, 0.6, 0.2, 0, "#f4ecdd", "#5a4a3c");
      // 自动改札
      for (const gx of [-1.8, -0.4]) {
        box(group, 0.85, 0.95, 0.5, "#c9c4b8", gx, 0.5, 1.55, { outline: true });
        box(group, 0.6, 0.06, 0.35, "#8fd7c0", gx, 0.99, 1.55, { outline: false, matOpts: { emissive: new THREE.Color("#8fd7c0"), emissiveIntensity: 0.5 } });
        box(group, 0.08, 0.14, 0.4, "#8f9a96", gx + 0.42, 0.9, 1.55, { outline: false });
      }
      // 投币储物柜
      for (let r = 0; r < 3; r += 1) {
        for (let c = 0; c < 3; c += 1) {
          box(group, 0.5, 0.55, 0.35, r === 1 && c === 2 ? "#8fb4c8" : "#b9b3a5", w / 2 - 0.45, 0.35 + r * 0.6, -1.7 + c * 0.55, { outline: true, outlineOpacity: 0.25 });
          box(group, 0.06, 0.12, 0.03, "#6b6258", w / 2 - 0.45, 0.35 + r * 0.6, -1.7 + c * 0.55 + 0.19, { outline: false });
        }
      }
      // 路线图
      const routeMap = canvasTexture(256, 384, (ctx, cw, ch) => {
        ctx.fillStyle = "#f7f2e6";
        ctx.fillRect(0, 0, cw, ch);
        ctx.strokeStyle = "#5f8a6a";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(20, 90);
        ctx.bezierCurveTo(90, 70, 150, 150, 236, 120);
        ctx.stroke();
        ctx.strokeStyle = "#8fb4c8";
        ctx.beginPath();
        ctx.moveTo(30, 250);
        ctx.bezierCurveTo(110, 300, 170, 210, 240, 280);
        ctx.stroke();
        for (const [x, y] of [[20, 90], [86, 88], [150, 120], [236, 120], [30, 250], [120, 270], [186, 230], [240, 280]]) {
          ctx.fillStyle = "#f7f2e6";
          ctx.beginPath();
          ctx.arc(x, y, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#4f5660";
          ctx.lineWidth = 3;
          ctx.stroke();
        }
        ctx.fillStyle = "#3c4a66";
        ctx.font = "700 26px sans-serif";
        ctx.fillText("朝霧線", 24, 40);
      });
      const mapMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.8), new THREE.MeshBasicMaterial({ map: routeMap }));
      mapMesh.position.set(-w / 2 + 0.1, 1.85, 1.3);
      mapMesh.rotation.y = Math.PI / 2;
      group.add(mapMesh);
      // 自动贩卖机与挂钟
      box(group, 0.9, 1.7, 0.6, "#e8e2d4", -3.2, 0.85, 1.7, { outline: true });
      box(group, 0.7, 1.4, 0.04, "#d9f0ef", -3.2, 0.9, 2.02, { outline: false, matOpts: { emissive: new THREE.Color("#d9f0ef"), emissiveIntensity: 0.5 } });
      cyl(group, 0.26, 0.26, 0.06, "#f4ecdd", 1.0, 2.55, -d / 2 + 0.1, { outline: true, rotation: [Math.PI / 2, 0, 0], segments: 16 });
      wallPoster(group, "朝霧駅", "ようこそ", -2.4, 2.4, -d / 2 + 0.1, 1.6, 0.55, 0, "#f4ecdd", "#3c4a66");
      makeExit(group, w, d);
    },
  },
  apartment: {
    name: "她的房间",
    w: 7,
    d: 6,
    wall: "#f1e6d8",
    floor: "#b98a63",
    outside: "night",
    build(group, w, d) {
      // 床
      box(group, 2.3, 0.4, 3.0, "#c9a97f", -1.9, 0.25, -0.7, { outline: true });
      box(group, 2.2, 0.22, 2.9, "#f6efe4", -1.9, 0.52, -0.7, { outline: false });
      box(group, 2.2, 0.1, 1.4, "#f3c8cf", -1.9, 0.66, -1.35, { outline: false });
      // 枕头
      box(group, 0.75, 0.16, 0.4, "#fbf7f1", -2.25, 0.7, -1.85, { outline: false });
      box(group, 0.75, 0.16, 0.4, "#fbf7f1", -1.55, 0.7, -1.85, { outline: false });
      // 床头小柜与台灯
      box(group, 0.6, 0.6, 0.55, "#a9825d", -w / 2 + 0.45, 0.34, -1.8, { outline: true });
      cyl(group, 0.05, 0.06, 0.35, "#6b6258", -w / 2 + 0.45, 0.82, -1.8, { outline: false, segments: 6 });
      const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.22, 10, 1, false), toon("#f3c8cf"));
      lampShade.position.set(-w / 2 + 0.45, 1.02, -1.8);
      lampShade.rotation.x = Math.PI;
      group.add(lampShade);
      const lampGlow = new THREE.PointLight("#ffd7a8", 0.9, 4, 2);
      lampGlow.position.set(-w / 2 + 0.45, 0.95, -1.8);
      group.add(lampGlow);
      // 书桌
      box(group, 2.0, 0.07, 0.8, "#b98a63", 1.6, 0.78, -d / 2 + 0.9, { outline: true });
      for (const dx of [-0.85, 0.85]) {
        for (const dz of [-0.3, 0.3]) {
          box(group, 0.06, 0.76, 0.06, "#8a6a4a", 1.6 + dx, 0.38, -d / 2 + 0.9 + dz, { outline: false });
        }
      }
      // 笔记本与杯子
      box(group, 0.5, 0.04, 0.34, "#f4ecdd", 1.5, 0.83, -d / 2 + 0.9, { outline: false });
      cyl(group, 0.07, 0.06, 0.12, "#9fcbb5", 2.3, 0.88, -d / 2 + 0.8, { outline: false, segments: 8 });
      // 椅子
      chair(group, 1.6, -d / 2 + 2.0, 0, "#a9825d");
      // 衣柜
      box(group, 1.3, 2.4, 0.65, "#a9825d", w / 2 - 0.7, 1.25, -1.5, { outline: true });
      for (const dz of [-0.33, 0.33]) {
        box(group, 0.04, 2.05, 0.58, "#b98a63", w / 2 - 1.36, 1.28, -1.5 + dz, { outline: false });
        box(group, 0.05, 0.05, 0.24, "#c8a468", w / 2 - 1.4, 1.35, -1.5 + dz, { outline: false });
      }
      box(group, 1.34, 0.1, 0.7, "#8a6a4a", w / 2 - 0.7, 2.48, -1.5, { outline: false });
      // 书桌小灯
      cyl(group, 0.03, 0.04, 0.35, "#6b6258", 0.7, 0.98, -d / 2 + 0.75, { outline: false, segments: 6 });
      const deskShade = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.18, 10, 1, false), toon("#f3c8cf"));
      deskShade.position.set(0.7, 1.18, -d / 2 + 0.75);
      deskShade.rotation.x = Math.PI;
      group.add(deskShade);
      const deskGlow = new THREE.PointLight("#ffd8a8", 0.7, 3, 2);
      deskGlow.position.set(0.7, 1.1, -d / 2 + 0.75);
      group.add(deskGlow);
      // 挂钟与窗帘
      cyl(group, 0.24, 0.24, 0.06, "#f4ecdd", 2.1, 2.55, -d / 2 + 0.1, { outline: true, rotation: [Math.PI / 2, 0, 0], segments: 16 });
      for (const cx2 of [-1.2, 1.2]) {
        const curtain = box(group, 0.44, 1.5, 0.03, "#f3efe4", cx2, 1.8, -d / 2 + 0.2, { outline: false });
        curtain.material.transparent = true;
        curtain.material.opacity = 0.8;
      }
      // 书架
      bookcase(group, w / 2 - 0.4, 1.4, 0.5, 1.9, 1.8, -Math.PI / 2, 22);
      // 小圆地毯
      const rug = new THREE.Mesh(new THREE.CircleGeometry(1.1, 24), toon("#e8b7bf"));
      rug.rotation.x = -Math.PI / 2;
      rug.position.set(0.6, 0.04, 0.9);
      group.add(rug);
      // 猫窝
      cyl(group, 0.42, 0.45, 0.22, "#f3c8cf", -0.7, 0.12, 1.7, { outline: true, segments: 16 });
      cyl(group, 0.34, 0.34, 0.1, "#fbf7f1", -0.7, 0.2, 1.7, { outline: false, segments: 16 });
      // 玩偶
      for (let i = 0; i < 3; i += 1) {
        const plush = sphere(group, 0.2, ["#f7e3c8", "#e8a7b8", "#cfe0d4"][i], 0.4 + i * 0.42, 0.3, 2.2, { segments: 10, rings: 8 });
        plush.scale.y = 0.9;
        sphere(group, 0.07, "#3b3440", 0.4 + i * 0.42 - 0.06, 0.32, 2.3, { segments: 5, rings: 4 });
        sphere(group, 0.07, "#3b3440", 0.4 + i * 0.42 + 0.06, 0.32, 2.3, { segments: 5, rings: 4 });
      }
      // 小窗与窗帘
      box(group, 1.9, 0.12, 0.12, "#8a7a64", w / 2 - 0.15, 2.5, 1.2, { outline: false, rotation: [0, Math.PI / 2, 0] });
      // 串灯
      for (let i = 0; i < 8; i += 1) {
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), glow("#ffe2ad", 1.2));
        bulb.position.set(-w / 2 + 0.7 + i * 0.75, 2.55 - Math.sin((i / 7) * Math.PI) * 0.18, -d / 2 + 0.16);
        group.add(bulb);
      }
      // 小桌
      tableRound(group, 0.9, 1.0, 0.4);
      cyl(group, 0.09, 0.08, 0.18, "#9fcbb5", 0.95, 0.9, 1.0, { outline: false, segments: 8 });
      // 穿衣镜
      box(group, 0.06, 1.7, 0.8, "#c8a468", w / 2 - 0.14, 0.95, 0.25, { outline: true });
      const mirror = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 1.55), new THREE.MeshStandardMaterial({ color: "#cfe0e6", roughness: 0.08, metalness: 0.6 }));
      mirror.position.set(w / 2 - 0.2, 0.98, 0.25);
      mirror.rotation.y = -Math.PI / 2;
      group.add(mirror);
      // 拖鞋
      for (const dx of [-0.28, 0.28]) {
        box(group, 0.18, 0.05, 0.32, "#f3c8cf", -1.6 + dx, 0.07, 0.9, { outline: false });
      }
      // 猫玩具
      sphere(group, 0.08, "#e8a7b8", -0.2, 0.12, 1.4, { scale: [1.4, 0.8, 1], segments: 8, rings: 6 });
      cyl(group, 0.01, 0.01, 0.4, "#8a7a64", 0.2, 0.1, 1.55, { outline: false, rotation: [Math.PI / 2, 0.4, 0], segments: 4 });
      // 小摆件
      for (let i = 0; i < 3; i += 1) {
        cyl(group, 0.05, 0.04, 0.18, ["#9fcbb5", "#f3c8cf", "#e8c98d"][i], w / 2 - 1.4 + i * 0.2, 1.88, -d / 2 + 0.45, { outline: false, segments: 8 });
      }
      wallPoster(group, "6月", "期末テスト", -1.2, 2.25, -d / 2 + 0.1, 0.9, 0.6, 0, "#f4ecdd", "#b5717f");
      wallPoster(group, "夏の予定", "花火 · 海 · 樱花", w / 2 - 1.8, 2.35, -d / 2 + 0.1, 1.5, 0.5, 0, "#f4ecdd", "#b5717f");
      // 小沙发：追番、看书用
      const sofa = new THREE.Group();
      sofa.position.set(2.2, 0, 2.55);
      box(sofa, 1.6, 0.34, 0.66, "#e8b7bf", 0, 0.22, 0, { outline: true });
      box(sofa, 1.6, 0.46, 0.18, "#e0a5b0", 0, 0.52, 0.26, { outline: true });
      for (const dx of [-0.55, 0.55]) {
        box(sofa, 0.5, 0.12, 0.5, "#f7e3e6", dx, 0.42, -0.02, { outline: false });
      }
      for (const dx of [-0.82, 0.82]) {
        box(sofa, 0.12, 0.3, 0.6, "#d99aa6", dx, 0.4, 0, { outline: false });
      }
      group.add(sofa);
      makeExit(group, w, d);
    },
  },
  library: {
    name: "朝雾图书馆",
    w: 9,
    d: 7,
    wall: "#e9dcc6",
    floor: "#a9825d",
    outside: "courtyard",
    build(group, w, d) {
      for (const x of [-w / 2 + 0.45, -1.0, 1.0, w / 2 - 0.45]) {
        bookcase(group, x, -0.6, 0.55, 2.7, 4.6, Math.PI / 2, 30 + x * 3);
      }
      bookcase(group, 0, -d / 2 + 0.45, 5.4, 2.6, 0.55, 0, 41);
      // 阅读桌
      for (const [x, z] of [[-1.8, 1.9], [1.8, 1.9]]) {
        box(group, 2.2, 0.08, 0.95, "#8a6a4a", x, 0.78, z, { outline: true });
        for (const dx of [-0.95, 0.95]) {
          for (const dz of [-0.35, 0.35]) {
            box(group, 0.06, 0.76, 0.06, "#6b5140", x + dx, 0.38, z + dz, { outline: false });
          }
        }
        for (const dx of [-0.55, 0.55]) {
          chair(group, x + dx, z + 0.85, Math.PI, "#a9825d");
          // 绿灯
          cyl(group, 0.03, 0.04, 0.3, "#c8a468", x + dx, 0.96, z - 0.1, { outline: false, segments: 6 });
          const shade = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.16, 10, 1, false), toon("#5f8a6a"));
          shade.position.set(x + dx, 1.16, z - 0.1);
          shade.rotation.x = Math.PI;
          group.add(shade);
          const glowSpot = new THREE.PointLight("#d9f0c8", 0.45, 2.4, 2);
          glowSpot.position.set(x + dx, 1.05, z - 0.1);
          group.add(glowSpot);
        }
      }
      // 还书车
      box(group, 1.0, 0.8, 0.5, "#8a7a64", w / 2 - 1.0, 0.4, 2.2, { outline: true });
      for (let i = 0; i < 4; i += 1) {
        box(group, 0.2, 0.28, 0.3, ["#c96a5f", "#7f9a80", "#d7a55c", "#7088a8"][i], w / 2 - 1.35 + i * 0.24, 0.92, 2.2, { outline: false });
      }
      // 梯子
      const ladder = new THREE.Group();
      ladder.position.set(-w / 2 + 1.3, 0, 1.9);
      for (const dx of [-0.24, 0.24]) {
        box(ladder, 0.06, 2.6, 0.06, "#a9825d", dx, 1.3, 0, { outline: false });
      }
      for (let i = 0; i < 6; i += 1) {
        box(ladder, 0.54, 0.05, 0.05, "#a9825d", 0, 0.3 + i * 0.4, 0, { outline: false });
      }
      group.add(ladder);
      // 地球仪
      const globe = new THREE.Group();
      globe.position.set(3.4, 0, 2.7);
      cyl(globe, 0.05, 0.08, 0.7, "#6b5140", 0, 0.35, 0, { outline: false, segments: 6 });
      sphere(globe, 0.32, "#8fb4c8", 0, 0.95, 0, { segments: 14, rings: 10 });
      const globeRing = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.02, 6, 20), toon("#c8a468"));
      globeRing.position.y = 0.95;
      globeRing.rotation.x = Math.PI / 2.4;
      globe.add(globeRing);
      group.add(globe);
      // 卡片目录柜
      box(group, 1.1, 1.2, 0.6, "#8a6a4a", -w / 2 + 1.0, 0.65, 2.85, { outline: true });
      for (let r = 0; r < 3; r += 1) {
        for (let c = 0; c < 3; c += 1) {
          box(group, 0.26, 0.18, 0.04, "#e9dcc6", -w / 2 + 0.65 + c * 0.31, 0.95 - r * 0.26, 3.16, { outline: false });
        }
      }
      // 杂志架
      for (let i = 0; i < 5; i += 1) {
        const mag = box(group, 0.36, 0.5, 0.04, ["#f3a68b", "#9fcbb5", "#f2d18b", "#7fa4c9", "#e8a7b8"][i], 3.6, 0.85 + (i % 2) * 0.04, 0.4 + i * 0.4, { outline: false });
        mag.rotation.x = -0.18;
      }
      // 取书凳
      box(group, 0.5, 0.32, 0.4, "#a9825d", -2.2, 0.18, 0.9, { outline: true });
      plantIndoor(group, w / 2 - 0.7, 2.5, 1.1);
      wallPoster(group, "静かに", "SILENT PLEASE", 0, 2.55, -d / 2 + 0.1, 1.7, 0.45, 0, "#f4ecdd", "#5a4a3c");
      makeExit(group, w, d);
    },
  },
};

export function buildInteriors() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#17141f");
  scene.fog = new THREE.Fog("#17141f", 18, 34);
  const ambient = new THREE.AmbientLight("#ffe6c8", 0.72);
  scene.add(ambient);
  const hemi = new THREE.HemisphereLight("#ffdfc0", "#2a2030", 0.32);
  scene.add(hemi);
  const key = new THREE.DirectionalLight("#ffe2c0", 0.8);
  key.position.set(5, 10, 8);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -10;
  key.shadow.camera.right = 10;
  key.shadow.camera.top = 10;
  key.shadow.camera.bottom = -10;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 40;
  key.shadow.bias = -0.0008;
  scene.add(key);

  const rooms = {};
  for (const [id, def] of Object.entries(ROOM_DEFS)) {
    const group = new THREE.Group();
    group.visible = false;
    scene.add(group);
    shell(group, def.w, def.d, def);
    def.build(group, def.w, def.d);
    addRoomFurniture(group, id);
    label(group, def.name, "interior", { id });
    rooms[id] = {
      id,
      name: def.name,
      group,
      w: def.w,
      d: def.d,
      spawn: { x: 0, z: def.d / 2 - 1.3 },
      bounds: { x: def.w / 2 - 0.5, z: def.d / 2 - 0.5 },
    };
  }
  return { scene, rooms, ambient, hemi };
}

export function roomName(id) {
  return ROOM_DEFS[id] ? ROOM_DEFS[id].name : id;
}

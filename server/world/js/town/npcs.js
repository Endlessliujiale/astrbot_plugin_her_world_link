import * as THREE from "three";
import {
  C,
  box,
  cyl,
  sphere,
  toon,
  addOutline,
  label,
  makeRNG,
  pick,
  range,
} from "./kit.js";

const HAIR_COLORS = ["#3a2e2c", "#5a4038", "#2e2a2a", "#8a6a4a", "#c9a97f", "#e8e2d8", "#7a5a6a"];
const SHIRT_COLORS = ["#f4ecdd", "#8fb4c8", "#c9a0a8", "#9fcbb5", "#e8c98d", "#b9a8c8", "#7f9a80", "#e8a7b8"];
const PANTS_COLORS = ["#4f5660", "#6b6258", "#33415c", "#8a7a64", "#5a4a40"];
const SKIN_COLORS = ["#f4d6bf", "#ecc9ab", "#f7ddc8", "#e3bfa2"];
const GIVEN = ["葵", "澪", "陽菜", "結衣", "湊", "蓮", "楓", "千夏", "悠", "慎", "紬", "朔", "灯", "凪", "遥", "光"];
const FAMILY = ["春野", "夏目", "秋山", "冬木", "朝霧", "海原", "小町", "白石", "森川", "高瀬"];

function makeName(rng) {
  return `${pick(rng, FAMILY)} ${pick(rng, GIVEN)}`;
}

function buildNpcBody(rng, scale = 1) {
  const root = new THREE.Group();
  const model = new THREE.Group();
  root.add(model);

  const skin = toon(pick(rng, SKIN_COLORS));
  const hairColor = pick(rng, HAIR_COLORS);
  const hairMat = toon(hairColor);
  const shirtMat = toon(pick(rng, SHIRT_COLORS));
  const pantsMat = toon(pick(rng, PANTS_COLORS));
  const shoeMat = toon("#4a3a30");

  const legGeo = new THREE.CylinderGeometry(0.055, 0.05, 0.56, 7);
  const legs = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.11, 0.66, 0);
    model.add(pivot);
    const leg = new THREE.Mesh(legGeo, pantsMat);
    leg.position.y = -0.3;
    leg.castShadow = true;
    pivot.add(leg);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.22), shoeMat);
    shoe.position.set(0, -0.6, 0.04);
    shoe.castShadow = true;
    pivot.add(shoe);
    legs.push(pivot);
  }

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.34, 4, 9), shirtMat);
  body.position.y = 0.98;
  body.castShadow = true;
  model.add(body);
  addOutline(body, C.ink, 0.28);

  // 领口与脖子
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.12, 7), skin);
  neck.position.y = 1.28;
  model.add(neck);
  const collarMat = toon(new THREE.Color(pick(rng, SHIRT_COLORS)).multiplyScalar(0.78).getStyle());
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.022, 5, 12), collarMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.2;
  model.add(collar);

  const armGeo = new THREE.CylinderGeometry(0.045, 0.04, 0.46, 6);
  const sleeveGeo = new THREE.CylinderGeometry(0.062, 0.056, 0.16, 7);
  const arms = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.21, 1.12, 0);
    model.add(pivot);
    const sleeve = new THREE.Mesh(sleeveGeo, shirtMat);
    sleeve.position.y = -0.07;
    sleeve.castShadow = true;
    pivot.add(sleeve);
    const arm = new THREE.Mesh(armGeo, skin);
    arm.position.y = -0.27;
    arm.castShadow = true;
    pivot.add(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), skin);
    hand.position.y = -0.5;
    pivot.add(hand);
    arms.push(pivot);
  }

  // 裙子或短裤
  if (rng() > 0.55) {
    const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.32, 10), toon(pick(rng, SHIRT_COLORS)));
    skirt.position.y = 0.68;
    skirt.castShadow = true;
    model.add(skirt);
  }

  const head = new THREE.Group();
  head.position.y = 1.48;
  model.add(head);
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 11), skin);
  face.castShadow = true;
  head.add(face);
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.215, 14, 11, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat
  );
  hairCap.position.y = 0.02;
  head.add(hairCap);
  const bangs = new THREE.Mesh(new THREE.SphereGeometry(0.1, 9, 7), hairMat);
  bangs.scale.set(1.6, 0.45, 0.6);
  bangs.position.set(0, 0.12, 0.14);
  head.add(bangs);

  const style = Math.floor(rng() * 4);
  if (style === 1) {
    // 马尾
    const tie = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), toon("#c9503f"));
    tie.position.set(0, 0.1, -0.2);
    head.add(tie);
    const tail = cyl(head, 0.05, 0.02, 0.5, hairColor, 0, -0.12, -0.26, { outline: false, segments: 6 });
    tail.rotation.x = -0.3;
  } else if (style === 2) {
    // 丸子头
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 7), hairMat);
    bun.position.set(0, 0.22, -0.12);
    head.add(bun);
  } else if (style === 3) {
    // 长发
    for (const side of [-1, 1]) {
      const lock = cyl(head, 0.055, 0.04, 0.5, hairColor, side * 0.18, -0.14, 0.01, { outline: false, segments: 6 });
      lock.rotation.z = side * 0.05;
    }
  }

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 5), toon("#2e2a2a"));
    eye.position.set(side * 0.075, 0.015, 0.18);
    head.add(eye);
  }
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 0.01), toon("#a34a52"));
  mouth.position.set(0, -0.075, 0.19);
  head.add(mouth);

  // 小包
  if (rng() > 0.45) {
    const bag = box(model, 0.28, 0.32, 0.14, pick(rng, ["#b98a63", "#5a4a40", "#8fb4c8"]), 0.2, 0.92, -0.16, {
      outline: false,
    });
    bag.rotation.z = -0.08;
    const strap = box(model, 0.04, 0.6, 0.03, "#6b6258", 0.15, 1.16, -0.1, { outline: false });
    strap.rotation.z = 0.32;
  }

  // 帽子
  if (rng() > 0.82) {
    const brim = cyl(model, 0.3, 0.3, 0.03, "#e8d7b6", 0, 1.66, 0.02, { outline: false, segments: 14 });
    const crown = cyl(model, 0.2, 0.22, 0.16, "#e8d7b6", 0, 1.75, 0.02, { outline: false, segments: 14 });
  }

  model.scale.setScalar(scale);
  root.userData.model = model;
  root.userData.legs = legs;
  root.userData.arms = arms;
  root.userData.head = head;
  root.userData.phase = rng() * 6.28;
  return root;
}

function buildRoutes() {
  return [
    // 南侧人行道往返
    [
      [-26, 4.4],
      [-6, 4.4],
      [5.2, 4.4],
      [5.2, 20.2],
      [5.2, 25.8],
      [2.8, 25.8],
      [2.8, 4.4],
      [-26, 4.4],
    ],
    // 北侧人行道
    [
      [25.5, -1.6],
      [8, -1.6],
      [1.6, -1.6],
      [-8, -1.6],
      [-25.5, -1.6],
      [-25.5, -1.0],
      [-8, -1.0],
      [1.6, -1.0],
      [8, -1.0],
      [25.5, -1.0],
      [25.5, -1.6],
    ],
    // 公园
    [
      [-25, 22.6],
      [-13.2, 22.6],
      [-13.2, 27.0],
      [-24.6, 27.0],
      [-25, 22.6],
    ],
    // 车站与学校之间
    [
      [7.4, -2.2],
      [7.4, -12.0],
      [7.4, -18.6],
      [7.4, -2.2],
    ],
    // 河岸
    [
      [-25.5, 21.0],
      [-11, 21.0],
      [9, 21.0],
      [25.5, 21.0],
      [25.5, 21.4],
      [8, 21.4],
      [-11, 21.4],
      [-25.5, 21.4],
      [-25.5, 21.0],
    ],
  ];
}

export function createNpcs(scene, refs, groundHeight) {
  const rng = makeRNG(Date.now() % 100000);
  const group = new THREE.Group();
  scene.add(group);

  const routes = buildRoutes();
  const npcs = [];
  const count = 13;
  const used = new Set();
  for (let i = 0; i < count; i += 1) {
    let name = makeName(rng);
    let guard = 0;
    while (used.has(name) && guard < 20) {
      name = makeName(rng);
      guard += 1;
    }
    used.add(name);

    const scale = 0.92 + rng() * 0.14;
    const root = buildNpcBody(rng, scale);
    const route = routes[i % routes.length];
    const start = route[Math.floor(rng() * route.length)];
    root.position.set(
      start[0] + (rng() - 0.5) * 0.8,
      groundHeight ? groundHeight(start[0], start[1]) + 0.02 : 0.15,
      start[1] + (rng() - 0.5) * 0.6
    );
    label(root, name, "npc", { npcName: name });
    group.add(root);

    const npc = {
      root,
      name,
      route,
      target: Math.floor(rng() * route.length),
      speed: 0.62 + rng() * 0.5,
      pause: rng() * 2,
      phase: rng() * 6.28,
      visible: true,
      scale,
      greetLine: pick(rng, [
        "今天风很舒服呢。",
        "樱花落得满地都是。",
        "你好呀，小猫娘。",
        "车站那边的车快来了。",
        "这家面包店很香。",
        "傍晚的河面很好看。",
      ]),
    };
    npcs.push(npc);
  }

  function setVisible(npc, visible) {
    if (npc.visible === visible) return;
    npc.visible = visible;
    npc.root.visible = visible;
  }

  function update(dt, hour, t) {
    const active = hour >= 6.2 && hour <= 21.4;
    for (const npc of npcs) {
      setVisible(npc, active || (hour > 21.4 && npc === npcs[0]) || (hour < 6.2 && npc === npcs[1]));
      if (!npc.visible) continue;

      const target = npc.route[npc.target];
      const dx = target[0] - npc.root.position.x;
      const dz = target[1] - npc.root.position.z;
      const distance = Math.hypot(dx, dz);

      if (npc.pause > 0) {
        npc.pause -= dt;
        const swing = Math.sin(t * 1.2 + npc.phase) * 0.02;
        npc.root.userData.legs[0].rotation.x += (0 - npc.root.userData.legs[0].rotation.x) * 0.1;
        npc.root.userData.legs[1].rotation.x += (0 - npc.root.userData.legs[1].rotation.x) * 0.1;
        npc.root.userData.arms[0].rotation.x += (swing - npc.root.userData.arms[0].rotation.x) * 0.1;
        npc.root.userData.arms[1].rotation.x += (-swing - npc.root.userData.arms[1].rotation.x) * 0.1;
        npc.root.userData.head.rotation.y = Math.sin(t * 0.6 + npc.phase) * 0.25;
        npc.root.position.y += (groundHeight(npc.root.position.x, npc.root.position.z) + 0.02 - npc.root.position.y) * 0.15;
        continue;
      }

      if (distance < 0.25) {
        npc.target = (npc.target + 1) % npc.route.length;
        npc.pause = 0.6 + Math.random() * 3.4;
        continue;
      }

      const step = Math.min(distance, npc.speed * dt);
      const nx = npc.root.position.x + (dx / distance) * step;
      const nz = npc.root.position.z + (dz / distance) * step;
      npc.root.position.x = nx;
      npc.root.position.z = nz;
      const yTarget = groundHeight(nx, nz) + 0.02;
      npc.root.position.y += (yTarget - npc.root.position.y) * Math.min(1, dt * 8);

      const yaw = Math.atan2(dx, dz);
      let delta = yaw - npc.root.rotation.y;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      npc.root.rotation.y += delta * Math.min(1, dt * 6);

      npc.phase += dt * npc.speed * 9;
      const swing = Math.sin(npc.phase) * 0.5;
      npc.root.userData.legs[0].rotation.x = swing;
      npc.root.userData.legs[1].rotation.x = -swing;
      npc.root.userData.arms[0].rotation.x = -swing * 0.65;
      npc.root.userData.arms[1].rotation.x = swing * 0.65;
      npc.root.userData.model.position.y = Math.abs(Math.sin(npc.phase)) * 0.025;
      npc.root.userData.head.rotation.y *= 0.9;
    }
  }

  function findNearest(x, z, radius = 8) {
    let best = null;
    let bestDistance = radius;
    for (const npc of npcs) {
      if (!npc.visible) continue;
      const distance = Math.hypot(npc.root.position.x - x, npc.root.position.z - z);
      if (distance < bestDistance) {
        best = npc;
        bestDistance = distance;
      }
    }
    return best ? { npc: best, distance: bestDistance } : null;
  }

  return { group, npcs, update, findNearest };
}

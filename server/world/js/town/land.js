import * as THREE from "three";
import {
  C,
  TOWN,
  box,
  cyl,
  plane,
  sphere,
  toon,
  glow,
  glass,
  addOutline,
  addSign,
  label,
  canvasTexture,
  makeRNG,
  pick,
  range,
  wall,
} from "./kit.js";

const HALF = TOWN.half;

/* ── 樱花树 ─────────────────────────────────────────── */
export function makeSakuraTree(parent, x, z, scale = 1, rng = Math.random, refs = null) {
  const group = new THREE.Group();
  group.position.set(x, 0.11, z);
  parent.add(group);

  const trunkColor = "#6e5444";
  const trunk = cyl(group, 0.13 * scale, 0.23 * scale, 2.3 * scale, trunkColor, 0, 1.15 * scale, 0, {
    outline: true,
    segments: 7,
  });
  trunk.rotation.z = (rng() - 0.5) * 0.08;

  const blossomColors = ["#f6cdd5", "#f2bcc8", "#fae3e6", "#e9a8b8", "#f8d7dd"];
  const branches = 5 + Math.floor(rng() * 3);
  for (let i = 0; i < branches; i += 1) {
    const angle = (i / branches) * Math.PI * 2 + rng() * 0.5;
    const tilt = 0.5 + rng() * 0.35;
    const length = (1.2 + rng() * 0.7) * scale;
    const branch = cyl(
      group,
      0.035 * scale,
      0.09 * scale,
      length,
      trunkColor,
      Math.cos(angle) * length * 0.34,
      (2.15 + Math.sin(tilt) * length * 0.4) * scale,
      Math.sin(angle) * length * 0.34,
      { outline: true, segments: 5 }
    );
    branch.rotation.z = -Math.cos(angle) * tilt;
    branch.rotation.x = Math.sin(angle) * tilt;

    const tipX = Math.cos(angle) * length * 0.72;
    const tipZ = Math.sin(angle) * length * 0.72;
    const tipY = (2.25 + Math.sin(tilt) * length * 0.78) * scale;
    const clusters = 3 + Math.floor(rng() * 2);
    for (let k = 0; k < clusters; k += 1) {
      const blob = new THREE.Mesh(
        new THREE.IcosahedronGeometry((0.38 + rng() * 0.34) * scale, 0),
        toon(pick(rng, blossomColors), { flatShading: true })
      );
      blob.position.set(
        tipX + (rng() - 0.5) * 0.7 * scale,
        tipY + (rng() - 0.5) * 0.5 * scale,
        tipZ + (rng() - 0.5) * 0.7 * scale
      );
      blob.castShadow = true;
      blob.receiveShadow = true;
      group.add(blob);
      if (rng() > 0.55) addOutline(blob, "#c58a97", 0.22);
    }
  }

  // 树冠中心的几团花
  for (let i = 0; i < 6; i += 1) {
    const blob = new THREE.Mesh(
      new THREE.IcosahedronGeometry((0.42 + rng() * 0.28) * scale, 0),
      toon(pick(rng, blossomColors), { flatShading: true })
    );
    blob.position.set(
      (rng() - 0.5) * 1.5 * scale,
      (2.7 + rng() * 0.8) * scale,
      (rng() - 0.5) * 1.5 * scale
    );
    blob.castShadow = true;
    group.add(blob);
  }

  // 树下的落花
  const carpet = new THREE.Mesh(
    new THREE.CircleGeometry(1.5 * scale, 14),
    new THREE.MeshBasicMaterial({ color: "#f4c9d2", transparent: true, opacity: 0.42, depthWrite: false })
  );
  carpet.rotation.x = -Math.PI / 2;
  carpet.position.set(x, 0.126, z);
  parent.add(carpet);

  group.userData.phase = rng() * Math.PI * 2;
  label(group, "樱花树", "sakura");
  if (refs && refs.sakura) refs.sakura.push(group);
  return group;
}

/* ── 花瓣 ───────────────────────────────────────────── */
function buildPetals(world, refs) {
  const count = 300;
  const geometry = new THREE.PlaneGeometry(0.11, 0.075);
  const material = new THREE.MeshBasicMaterial({
    color: "#f7c9d3",
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.94,
    depthWrite: false,
  });
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.frustumCulled = false;
  world.add(mesh);
  const dummy = new THREE.Object3D();
  const items = [];
  for (let i = 0; i < count; i += 1) {
    items.push({
      x: range(Math.random, -HALF, HALF),
      y: range(Math.random, 0.4, 9),
      z: range(Math.random, -HALF, HALF),
      vy: 0.16 + Math.random() * 0.22,
      sway: 0.2 + Math.random() * 0.5,
      phase: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 2.4,
      rot: Math.random() * Math.PI * 2,
      scale: 0.7 + Math.random() * 0.8,
    });
  }
  refs.petals = { mesh, items, dummy };

  // 水面漂浮的花瓣
  const floating = [];
  for (let i = 0; i < 36; i += 1) {
    const planeMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.14, 0.1),
      new THREE.MeshBasicMaterial({ color: "#f8d5dc", side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    planeMesh.rotation.x = -Math.PI / 2;
    planeMesh.position.set(range(Math.random, -26, 26), 0.31, range(Math.random, 17.1, 19.9));
    world.add(planeMesh);
    floating.push({ mesh: planeMesh, speed: 0.18 + Math.random() * 0.2, phase: Math.random() * 6.28 });
  }
  refs.floatingPetals = floating;
}

function updatePetals(refs, t, dt) {
  const petals = refs.petals;
  if (!petals) return;
  const { mesh, items, dummy } = petals;
  for (let i = 0; i < items.length; i += 1) {
    const p = items[i];
    p.y -= p.vy * dt;
    p.x += Math.sin(t * 0.6 + p.phase) * p.sway * dt + 0.16 * dt;
    p.rot += p.spin * dt;
    if (p.y < 0.12 || p.x > HALF) {
      p.y = range(Math.random, 5.5, 9.5);
      p.x = range(Math.random, -HALF, HALF - 6);
      p.z = range(Math.random, -HALF, HALF);
    }
    dummy.position.set(p.x, p.y, p.z);
    dummy.rotation.set(p.rot * 0.7, p.rot, p.rot * 1.3);
    dummy.scale.setScalar(p.scale);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;

  for (const f of refs.floatingPetals || []) {
    f.mesh.position.x += f.speed * dt;
    f.mesh.position.z += Math.sin(t * 0.5 + f.phase) * 0.06 * dt;
    if (f.mesh.position.x > 27) f.mesh.position.x = -27;
  }
}

/* ── 河道 ───────────────────────────────────────────── */
function buildCanal(world, refs) {
  const canal = new THREE.Group();
  world.add(canal);

  // 石砌驳岸
  for (const z of [16.55, 20.45]) {
    box(canal, 56, 0.42, 0.34, "#a6a092", 0, 0.31, z, { outline: true, outlineOpacity: 0.3 });
    box(canal, 56, 0.06, 0.42, "#c2bbab", 0, 0.54, z, { outline: false });
    for (let x = -27; x < 27; x += 1.4) {
      box(canal, 0.05, 0.34, 0.36, "#8d877b", x, 0.34, z + (z < 18 ? 0.18 : -0.18), { outline: false });
    }
  }

  // 水
  const uniforms = { uTime: { value: 0 } };
  refs.waterUniforms = uniforms;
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
        p.z += sin(p.x * 0.55 + uTime * 0.8) * 0.05;
        p.z += sin(p.y * 1.6 - uTime * 0.6) * 0.03;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float ripple = sin(vUv.x * 60.0 + uTime * 1.2) * 0.5 + 0.5;
        float ripple2 = sin(vUv.y * 22.0 - uTime * 0.8) * 0.5 + 0.5;
        vec3 deep = vec3(0.15, 0.32, 0.38);
        vec3 shallow = vec3(0.35, 0.58, 0.60);
        vec3 color = mix(deep, shallow, ripple * 0.28 + ripple2 * 0.22 + vUv.y * 0.25);
        float shine = smoothstep(0.72, 1.0, sin(vUv.x * 90.0 + uTime * 2.0) * 0.5 + 0.5);
        color += vec3(0.16, 0.12, 0.08) * shine * 0.35;
        gl_FragColor = vec4(color, 0.9);
      }
    `,
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(56, 3.9, 80, 12), waterMaterial);
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, 0.3, 18.5);
  canal.add(water);

  // 河底
  plane(canal, 56, 3.9, "#2f4a4e", 0, 18.5, 0.16);
  // 水草
  for (let i = 0; i < 18; i += 1) {
    const x = -26 + Math.random() * 52;
    const z = 17.2 + Math.random() * 2.6;
    cyl(canal, 0.02, 0.05, 0.5 + Math.random() * 0.5, "#3f6b52", x, 0.35, z, { outline: false, segments: 4 });
  }

  // 锦鲤
  refs.koi = [];
  for (let i = 0; i < 5; i += 1) {
    const koi = new THREE.Group();
    const body = sphere(koi, 0.1, i % 2 ? "#e28b5c" : "#f2e6d8", 0, 0, 0, {
      scale: [1.7, 0.7, 0.85],
      segments: 8,
      rings: 6,
      castShadow: false,
    });
    body.castShadow = false;
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 4), toon(i % 2 ? "#d9794c" : "#efe1d2"));
    tail.rotation.z = Math.PI / 2;
    tail.position.x = -0.2;
    koi.add(tail);
    koi.position.set(-20 + i * 9, 0.2, 17.4 + (i % 3) * 0.7);
    koi.rotation.y = Math.random() * 6.28;
    canal.add(koi);
    refs.koi.push({ group: koi, tail, phase: Math.random() * 6.28, speed: 0.22 + Math.random() * 0.2 });
  }

  // 主桥（南来北往的坡道）
  const bridge = new THREE.Group();
  canal.add(bridge);
  box(bridge, 4.4, 0.18, 4.9, "#cfc6b5", 4, 0.68, 18.5, { outline: true, outlineOpacity: 0.35 });
  for (const z of [16.2, 20.8]) {
    const ramp = box(bridge, 4.4, 0.14, 1.4, "#c9c0b0", 4, 0.48, z, { outline: false });
    ramp.rotation.x = z < 18 ? -0.16 : 0.16;
  }
  for (const x of [1.95, 6.05]) {
    box(bridge, 0.1, 0.9, 4.9, "#8b8c84", x, 1.1, 18.5, { outline: false });
    box(bridge, 0.16, 0.1, 4.9, "#e6ddcb", x, 1.57, 18.5, { outline: false });
    for (const z of [16.4, 18.5, 20.6]) {
      box(bridge, 0.1, 1.0, 0.1, "#8b8c84", x, 1.1, z, { outline: false });
    }
  }
  // 桥墩
  for (const x of [3.0, 5.0]) {
    box(bridge, 0.5, 0.5, 3.4, "#8d877b", x, 0.24, 18.5, { outline: false });
  }
  label(bridge, "小桥", "bridge");
  bridge.userData.center = { x: 4, z: 18.5 };

  // 步行木桥
  const foot = new THREE.Group();
  canal.add(foot);
  box(foot, 2.2, 0.14, 5.0, "#a9825d", -18, 0.68, 18.5, { outline: true, outlineOpacity: 0.4 });
  for (let i = 0; i < 12; i += 1) {
    box(foot, 2.2, 0.05, 0.08, "#8f6c4c", -18, 0.76, 16.2 + i * 0.42, { outline: false });
  }
  for (const x of [-19.05, -16.95]) {
    box(foot, 0.09, 1.0, 5.0, "#7d5c40", x, 1.18, 18.5, { outline: false });
    box(foot, 0.14, 0.08, 5.0, "#9b7653", x, 1.65, 18.5, { outline: false });
    for (const z of [16.3, 18.5, 20.7]) {
      box(foot, 0.1, 0.95, 0.1, "#7d5c40", x, 1.15, z, { outline: false });
    }
  }
  label(foot, "木桥", "bridge");
  foot.userData.center = { x: -18, z: 18.5 };

  // 河上的小木船
  const boat = new THREE.Group();
  boat.position.set(-8.5, 0.34, 18.4);
  boat.rotation.y = 0.18;
  box(boat, 2.6, 0.34, 1.0, "#8a6a4a", 0, 0.15, 0, { outline: true });
  box(boat, 2.2, 0.18, 0.72, "#5a412e", 0, 0.3, 0, { outline: false });
  for (const dx of [-1.25, 1.25]) {
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.7, 4), toon("#8a6a4a"));
    tip.rotation.z = dx < 0 ? Math.PI / 2 : -Math.PI / 2;
    tip.position.set(dx, 0.2, 0);
    tip.scale.set(0.5, 1, 1);
    boat.add(tip);
  }
  box(boat, 0.18, 0.08, 0.8, "#a9825d", -0.6, 0.38, 0, { outline: false });
  box(boat, 0.18, 0.08, 0.8, "#a9825d", 0.55, 0.38, 0, { outline: false });
  const oar = box(boat, 0.05, 0.04, 2.4, "#b98a63", 0.9, 0.42, 0.2, { outline: false });
  oar.rotation.x = 0.1;
  const rope = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-9.6, 0.42, 18.4),
      new THREE.Vector3(-10.8, 0.65, 16.7),
    ]),
    new THREE.LineBasicMaterial({ color: "#c8b98f" })
  );
  canal.add(rope);
  cyl(canal, 0.06, 0.07, 0.7, "#6b6258", -10.8, 0.45, 16.7, { outline: false, segments: 6 });
  canal.add(boat);
  label(boat, "小木船", "prop");

  // 河岸樱树
  const northX = [-25, -18.5, -11.5, -5.5, 8.5, 15, 21.5, 26];
  const southX = [-25, -18, -11, 7.0, 16, 23, 26.5];
  northX.forEach((x, i) => makeSakuraTree(world, x, 15.8, 0.9 + (i % 3) * 0.08, Math.random, refs));
  southX.forEach((x, i) => makeSakuraTree(world, x, 21.2, 0.9 + (i % 2) * 0.1, Math.random, refs));

  buildPetals(world, refs);
}

/* ── 公园 ───────────────────────────────────────────── */
function buildPark(world, refs, rng) {
  const park = new THREE.Group();
  world.add(park);

  plane(park, 15.0, 7.4, "#98a878", -19.2, 24.7, 0.13);
  const path = plane(park, 15.0, 1.2, "#c3b9a4", -19.2, 21.9, 0.145);
  path.rotation.z = 0.01;

  // 秋千
  const swing = new THREE.Group();
  swing.position.set(-24.8, 0.13, 25.6);
  for (const z of [-1.1, 1.1]) {
    for (const x of [-1.15, 1.15]) {
      const leg = box(swing, 0.09, 2.3, 0.09, "#7f8b90", x, 1.15, z, { outline: false });
      leg.rotation.z = x < 0 ? 0.1 : -0.1;
    }
  }
  box(swing, 2.6, 0.09, 0.09, "#7f8b90", 0, 2.3, 0, { outline: false });
  refs.swings = [];
  for (const x of [-0.62, 0.62]) {
    const pivot = new THREE.Group();
    pivot.position.set(x, 2.26, 0);
    swing.add(pivot);
    for (const dz of [-0.32, 0.32]) {
      cyl(pivot, 0.015, 0.015, 1.5, "#9aa1a3", 0, -0.75, dz, { outline: false, segments: 4 });
    }
    box(pivot, 0.55, 0.07, 0.55, "#b98a63", 0, -1.5, 0, { outline: false });
    refs.swings.push({ pivot, phase: Math.random() * 6.28 });
  }
  park.add(swing);
  label(swing, "秋千", "furniture", { furnitureId: "park_swing" });

  // 滑梯
  const slide = new THREE.Group();
  slide.position.set(-16.6, 0.13, 26.2);
  box(slide, 0.9, 1.4, 0.9, "#d9b26b", 0, 0.7, 0.9, { outline: true });
  box(slide, 0.9, 0.09, 0.9, "#e8c98d", 0, 1.45, 0.9, { outline: false });
  for (let i = 0; i < 4; i += 1) {
    cyl(slide, 0.03, 0.03, 0.75, "#8d8d88", -0.35 + i * 0.24, 0.9, 1.35, { outline: false, segments: 5 });
  }
  const chute = box(slide, 0.72, 0.07, 3.2, "#e8a48c", 0, 0.95, -0.65, { outline: false });
  chute.rotation.x = -0.42;
  const chuteSideL = box(slide, 0.05, 0.34, 3.2, "#d98a74", -0.4, 1.08, -0.65, { outline: false });
  chuteSideL.rotation.x = -0.42;
  const chuteSideR = box(slide, 0.05, 0.34, 3.2, "#d98a74", 0.4, 1.08, -0.65, { outline: false });
  chuteSideR.rotation.x = -0.42;
  park.add(slide);
  label(slide, "滑梯", "furniture", { furnitureId: "park_slide" });

  // 沙坑
  const sandbox = new THREE.Group();
  sandbox.position.set(-20.6, 0.13, 26.4);
  box(sandbox, 2.6, 0.18, 0.14, "#a98a63", 0, 0.09, -0.9, { outline: false });
  box(sandbox, 2.6, 0.18, 0.14, "#a98a63", 0, 0.09, 0.9, { outline: false });
  box(sandbox, 0.14, 0.18, 1.9, "#a98a63", -1.24, 0.09, 0, { outline: false });
  box(sandbox, 0.14, 0.18, 1.9, "#a98a63", 1.24, 0.09, 0, { outline: false });
  plane(sandbox, 2.3, 1.65, "#e7d3a8", 0, 0, 0.04);
  box(sandbox, 0.24, 0.2, 0.24, "#d98a74", -0.5, 0.14, 0.2, { outline: false });
  park.add(sandbox);
  label(sandbox, "沙坑", "furniture", { furnitureId: "park_sandbox" });

  // 长椅
  function bench(x, z, rotationY = 0, furnitureId = "park_bench_1") {
    const group = new THREE.Group();
    group.position.set(x, 0.13, z);
    group.rotation.y = rotationY;
    for (let i = 0; i < 4; i += 1) {
      box(group, 2.0, 0.06, 0.12, "#a87d55", 0, 0.46, -0.18 + i * 0.14, { outline: false });
    }
    for (let i = 0; i < 3; i += 1) {
      const back = box(group, 2.0, 0.12, 0.05, "#a87d55", 0, 0.72 + i * 0.16, -0.3, { outline: false });
      back.rotation.x = -0.14;
    }
    for (const bx of [-0.78, 0.78]) {
      box(group, 0.08, 0.46, 0.5, "#5f6368", bx, 0.23, 0, { outline: false });
    }
    park.add(group);
    label(group, "长椅", "furniture", { furnitureId });
    return group;
  }
  bench(-23.0, 23.0, 0.2, "park_bench_1");
  bench(-15.6, 23.0, -0.1, "park_bench_2");

  // 公园钟
  const clock = new THREE.Group();
  clock.position.set(-19.0, 0.13, 23.4);
  cyl(clock, 0.06, 0.08, 2.6, "#5b5f64", 0, 1.3, 0, { outline: true });
  const face = cyl(clock, 0.42, 0.42, 0.09, "#f4ecdd", 0, 2.72, 0, { outline: true, rotation: [Math.PI / 2, 0, 0], segments: 20 });
  const hourHand = box(clock, 0.035, 0.22, 0.02, "#3c4a66", 0, 2.72, 0.075, { outline: false });
  hourHand.geometry.translate(0, 0.11, 0);
  const minuteHand = box(clock, 0.025, 0.32, 0.02, "#5c4a4a", 0, 2.72, 0.085, { outline: false });
  minuteHand.geometry.translate(0, 0.16, 0);
  refs.clockHands = { hourHand, minuteHand };
  park.add(clock);
  label(clock, "公园的钟", "clock");

  // 鸽子
  refs.pigeons = [];
  for (let i = 0; i < 4; i += 1) {
    const bird = new THREE.Group();
    const body = sphere(bird, 0.11, "#9b9aa0", 0, 0.12, 0, { scale: [1.2, 1, 1.5], segments: 7, rings: 5, castShadow: false });
    body.castShadow = false;
    const head = sphere(bird, 0.06, "#7f7e86", 0.1, 0.22, 0.05, { segments: 6, rings: 5, castShadow: false });
    head.castShadow = false;
    bird.position.set(-22 + i * 1.6, 0.15, 22.6 + (i % 2) * 1.1);
    park.add(bird);
    label(bird, "鸽子", "prop");
    refs.pigeons.push({ group: bird, baseY: 0.15, phase: Math.random() * 6.28, dir: Math.random() > 0.5 ? 1 : -1 });
  }

  makeSakuraTree(world, -21.2, 25.2, 1.18, rng, refs);
  makeSakuraTree(world, -14.6, 26.0, 0.92, rng, refs);

  // 公园入口小牌
  const board = new THREE.Group();
  board.position.set(-12.2, 0.13, 21.6);
  box(board, 0.08, 1.5, 0.08, "#6b6258", -0.5, 0.75, 0, { outline: false });
  box(board, 0.08, 1.5, 0.08, "#6b6258", 0.5, 0.75, 0, { outline: false });
  addSign(board, "朝霧公園", "ASAKIRI PARK", 0, 1.45, 0.05, 1.9, 0.6, 0, "#f4ecdd", "#3c4a66");
  park.add(board);
}

/* ── 铁路与列车 ─────────────────────────────────────── */
function buildRailway(world, refs, rng) {
  const rail = new THREE.Group();
  world.add(rail);

  box(rail, 56, 0.16, 2.8, "#8f8879", 0, 0.16, -25, { outline: false });
  for (let x = -27.5; x < 28; x += 0.85) {
    box(rail, 0.26, 0.08, 2.3, "#7a6a58", x, 0.25, -25, { outline: false });
  }
  for (const z of [-25.62, -24.38]) {
    box(rail, 56, 0.1, 0.09, "#6d6f78", 0, 0.31, z, { outline: false });
  }

  // 道口铺板
  box(rail, 4.3, 0.1, 3.0, "#b7ab94", 4, 0.33, -25, { outline: false });
  for (let i = 0; i < 6; i += 1) {
    box(rail, 0.08, 0.02, 3.0, "#8f8574", 2.4 + i * 0.65, 0.39, -25, { outline: false });
  }

  // 道口栏杆
  const gates = [];
  const gatePositions = [
    { x: 6.9, z: -23.2, dir: -1 },
    { x: 1.1, z: -26.8, dir: 1 },
  ];
  for (const cfg of gatePositions) {
    const post = new THREE.Group();
    post.position.set(cfg.x, 0.13, cfg.z);
    rail.add(post);
    cyl(post, 0.08, 0.1, 1.5, "#4f5058", 0, 0.75, 0, { outline: true, segments: 8 });
    const armPivot = new THREE.Group();
    armPivot.position.set(0, 1.15, 0);
    post.add(armPivot);
    for (let i = 0; i < 5; i += 1) {
      box(armPivot, 0.68, 0.07, 0.1, i % 2 ? "#e6ddc9" : "#c85f55", cfg.dir * (0.34 + i * 0.68), 0, 0, { outline: false });
    }
    // 警示灯
    const lampBox = box(post, 0.42, 0.3, 0.2, "#33343a", 0, 1.62, 0, { outline: false });
    const lampMats = [];
    for (const dx of [-0.1, 0.1]) {
      const mat = new THREE.MeshStandardMaterial({ color: "#d95757", emissive: new THREE.Color("#d95757"), emissiveIntensity: 0.2, roughness: 0.4 });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), mat);
      bulb.position.set(dx, 1.64, 0.13);
      post.add(bulb);
      lampMats.push(mat);
    }
    gates.push({ pivot: armPivot, mats: lampMats, closed: 0, open: 1.45 });
  }
  refs.gates = gates;

  // 接触网
  for (let x = -24; x <= 24; x += 12) {
    const pole = cyl(rail, 0.08, 0.1, 5.4, "#6f7078", x, 2.8, -26.9, { outline: true, segments: 6 });
    box(rail, 0.06, 0.06, 2.6, "#6f7078", x, 5.2, -26.0, { outline: false });
  }
  const wirePoints = [];
  for (let x = -28; x <= 28; x += 2) wirePoints.push(new THREE.Vector3(x, 4.75, -25));
  const wire = new THREE.Line(new THREE.BufferGeometry().setFromPoints(wirePoints), new THREE.LineBasicMaterial({ color: "#3b3b42" }));
  rail.add(wire);

  // 列车
  const train = new THREE.Group();
  train.visible = false;
  world.add(train);
  const cars = [];
  for (let c = 0; c < 3; c += 1) {
    const car = new THREE.Group();
    car.position.x = (c - 1) * 7.1;
    const body = box(car, 6.6, 2.0, 2.2, "#ece5d7", 0, 1.55, 0, { outline: true, outlineOpacity: 0.35 });
    box(car, 6.6, 0.24, 2.24, "#4f6f8c", 0, 0.72, 0, { outline: false });
    box(car, 6.62, 0.1, 2.26, "#c9a468", 0, 2.42, 0, { outline: false });
    for (let w = 0; w < 5; w += 1) {
      const winMat = new THREE.MeshStandardMaterial({
        color: "#a9c6cd",
        emissive: new THREE.Color("#ffe1a8"),
        emissiveIntensity: 0.35,
        roughness: 0.25,
      });
      refs.windowMats.push(winMat);
      for (const side of [-1, 1]) {
        const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.7), winMat);
        pane.position.set(-2.3 + w * 1.15, 1.78, side * 1.11);
        pane.rotation.y = side > 0 ? 0 : Math.PI;
        car.add(pane);
      }
    }
    if (c === 0 || c === 2) {
      const frontMat = new THREE.MeshStandardMaterial({ color: "#7e98a8", roughness: 0.2, metalness: 0.2 });
      const front = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.0), frontMat);
      front.position.set(c === 0 ? 3.31 : -3.31, 1.9, 0);
      front.rotation.y = c === 0 ? Math.PI / 2 : -Math.PI / 2;
      car.add(front);
    }
    for (const dx of [-2.2, 2.2]) {
      for (const dz of [-0.95, 0.95]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.1, 10), toon("#3a3a40"));
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(dx, 0.42, dz);
        car.add(wheel);
      }
    }
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), glow("#ffe6b0", 2.0));
    head.position.set(3.36, 1.05, 0);
    car.add(head);
    cars.push(car);
    train.add(car);
  }
  train.position.set(-50, 0.1, -25);
  train.userData.label = "列车";
  train.userData.kind = "train";
  refs.train = {
    group: train,
    cars,
    active: false,
    timer: 8,
    duration: 12,
    cycle: 46,
    x: -50,
  };

  // 站台
  const platform = new THREE.Group();
  world.add(platform);
  box(platform, 13.2, 0.28, 1.7, "#c8c0b0", 14, 0.42, -23.35, { outline: true, outlineOpacity: 0.3 });
  box(platform, 13.2, 0.04, 0.14, "#e0c479", 14, 0.58, -22.56, { outline: false });
  for (let x = 9; x <= 19; x += 5) {
    for (const z of [-22.9, -23.8]) {
      cyl(platform, 0.07, 0.09, 2.6, "#7b7f84", x, 1.85, z, { outline: false, segments: 6 });
    }
  }
  box(platform, 13.4, 0.1, 2.4, "#8d9096", 14, 3.16, -23.35, { outline: false });
  for (const x of [10.2, 14, 17.8]) {
    const bench = new THREE.Group();
    bench.position.set(x, 0.56, -23.4);
    box(bench, 1.7, 0.08, 0.45, "#a87d55", 0, 0.42, 0, { outline: false });
    box(bench, 1.7, 0.3, 0.08, "#a87d55", 0, 0.62, -0.24, { outline: false });
    box(bench, 0.07, 0.42, 0.42, "#5f6368", -0.68, 0.21, 0, { outline: false });
    box(bench, 0.07, 0.42, 0.42, "#5f6368", 0.68, 0.21, 0, { outline: false });
    platform.add(bench);
  }
  // 站名牌
  const signGroup = new THREE.Group();
  signGroup.position.set(14, 0.56, -22.5);
  box(signGroup, 2.6, 0.08, 0.08, "#7b7f84", 0, 0.9, 0, { outline: false });
  addSign(signGroup, "朝霧駅", "ASAKIRI STATION", 0, 1.5, 0.05, 2.2, 0.5, 0, "#f4ecdd", "#3c4a66");
  platform.add(signGroup);
  label(platform, "站台", "platform");
  platform.userData.center = { x: 14, z: -23.35 };

  refs.trainGroup = train;
  return { rail, gates };
}

/* ── 街道家具 ───────────────────────────────────────── */
function addKeiTruck(parent, x, z, color = "#e9e1d0", rotationY = 0) {
  const truck = new THREE.Group();
  truck.position.set(x, 0.13, z);
  truck.rotation.y = rotationY;
  box(truck, 3.0, 0.55, 1.5, color, 0, 0.52, 0, { outline: true });
  box(truck, 1.35, 1.05, 1.45, color, 1.0, 1.05, 0, { outline: true });
  box(truck, 0.06, 0.62, 1.2, "#8fb4c8", 1.69, 1.2, 0, { outline: false, material: glass(0.5, "#a9cfda") });
  box(truck, 1.55, 0.12, 1.42, "#cfc6b5", -0.65, 0.83, 0, { outline: false });
  box(truck, 1.45, 0.42, 1.36, "#d8cfbf", -0.65, 1.05, 0, { outline: true });
  for (const dx of [-0.95, 1.0]) {
    for (const dz of [-0.78, 0.78]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.12, 12), toon("#2f2f34"));
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(dx, 0.28, dz);
      truck.add(wheel);
    }
  }
  for (const dz of [-0.45, 0.45]) {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), glow("#ffe6b0", 1.2));
    lamp.position.set(1.7, 0.72, dz);
    truck.add(lamp);
  }
  addSign(truck, "朝霧商店", "", 0, 0.95, 0.76, 1.1, 0.28, 0, "#f4ecdd", "#4f6a6e");
  parent.add(truck);
  label(truck, "小货车", "prop");
  return truck;
}

function addCar(parent, x, z, color = "#a9c3cf", rotationY = 0) {
  const car = new THREE.Group();
  car.position.set(x, 0.13, z);
  car.rotation.y = rotationY;
  box(car, 3.5, 0.62, 1.62, color, 0, 0.52, 0, { outline: true });
  box(car, 1.9, 0.62, 1.5, color, -0.2, 1.08, 0, { outline: true });
  box(car, 1.5, 0.42, 1.52, "#3f4a56", -0.2, 1.12, 0, { outline: false });
  box(car, 0.06, 0.34, 1.35, "#8fb4c8", 0.76, 1.1, 0, { outline: false, material: glass(0.4) });
  for (const dx of [-1.05, 1.05]) {
    for (const dz of [-0.84, 0.84]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.12, 12), toon("#2f2f34"));
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(dx, 0.29, dz);
      car.add(wheel);
    }
  }
  for (const dz of [-0.5, 0.5]) {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), glow("#fff0c8", 1.1));
    lamp.position.set(1.76, 0.55, dz);
    car.add(lamp);
  }
  parent.add(car);
  label(car, "小汽车", "prop");
  return car;
}

function buildStreetFurniture(world, refs, rng) {
  const street = new THREE.Group();
  world.add(street);

  // 路灯
  refs.lampBulbs = [];
  const lampPositions = [
    [-22, 4.6, 1],
    [-11, 4.6, 1],
    [0.5, 4.6, 1],
    [10, 4.6, 1],
    [22, 4.6, 1],
    [-16, -1.6, -1],
    [-2.5, -1.6, -1],
    [14, -1.6, -1],
    [25, 22.8, 1],
  ];
  for (const [x, z, dir] of lampPositions) {
    const lamp = new THREE.Group();
    lamp.position.set(x, 0.13, z);
    cyl(lamp, 0.07, 0.1, 3.5, "#4e4b52", 0, 1.75, 0, { outline: true, segments: 7 });
    box(lamp, 0.9, 0.08, 0.08, "#4e4b52", dir * 0.4, 3.44, 0, { outline: false });
    const head = box(lamp, 0.5, 0.16, 0.3, "#3f3e45", dir * 0.82, 3.4, 0, { outline: false });
    const bulbMat = new THREE.MeshStandardMaterial({
      color: "#ffe6b8",
      emissive: new THREE.Color("#ffce83"),
      emissiveIntensity: 0,
      roughness: 0.35,
    });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), bulbMat);
    bulb.position.set(dir * 0.82, 3.3, 0);
    lamp.add(bulb);
    const light = new THREE.PointLight("#ffc98a", 0, 8, 2);
    light.position.set(dir * 0.82, 3.2, 0);
    lamp.add(light);
    street.add(lamp);
    refs.lampBulbs.push(bulbMat);
    refs.lampLights.push(light);
    label(lamp, "路灯", "lamp");
  }

  // 电线杆与电线
  const poleTops = [];
  for (const x of [-26, -14, -2, 10, 22]) {
    const pole = new THREE.Group();
    pole.position.set(x, 0.13, -2.7);
    cyl(pole, 0.09, 0.13, 6.2, "#776c60", 0, 3.1, 0, { outline: true, segments: 7 });
    box(pole, 1.5, 0.08, 0.08, "#5e554b", 0, 5.5, 0, { outline: false });
    box(pole, 1.1, 0.07, 0.07, "#5e554b", 0, 5.85, 0, { outline: false });
    for (const dx of [-0.6, 0, 0.6]) {
      cyl(pole, 0.035, 0.035, 0.16, "#c9c4b8", dx, 5.62, 0, { outline: false, segments: 5 });
    }
    street.add(pole);
    poleTops.push(new THREE.Vector3(x, 5.55, -2.7));
    label(pole, "电线杆", "prop");
  }
  for (let i = 0; i < poleTops.length - 1; i += 1) {
    for (const dy of [0, -0.3]) {
      const a = poleTops[i].clone();
      const b = poleTops[i + 1].clone();
      a.y += dy;
      b.y += dy;
      const mid = a.clone().lerp(b, 0.5);
      mid.y -= 0.55;
      const curve = new THREE.CatmullRomCurve3([a, mid, b]);
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(curve.getPoints(18)),
        new THREE.LineBasicMaterial({ color: "#34333a" })
      );
      street.add(line);
    }
  }

  // 自动贩卖机
  function vending(x, z, rotationY = 0, furnitureId = "street_vending_1") {
    const group = new THREE.Group();
    group.position.set(x, 0.13, z);
    group.rotation.y = rotationY;
    box(group, 1.1, 1.9, 0.72, "#e8e2d4", 0, 0.95, 0, { outline: true });
    const front = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.55), glow("#d9f0ef", 0.5));
    front.position.set(0, 1.02, 0.37);
    group.add(front);
    for (let row = 0; row < 3; row += 1) {
      for (let col = 0; col < 4; col += 1) {
        const colors = ["#d46a5f", "#e0bd58", "#6ea86e", "#6f8fc4"];
        box(group, 0.16, 0.26, 0.04, colors[(row + col) % 4], -0.33 + col * 0.22, 1.5 - row * 0.38, 0.4, { outline: false });
      }
    }
    addSign(group, "つめたい", "", 0, 1.78, 0.39, 0.8, 0.22, 0, "#2d5d7a", "#f7efe2");
    street.add(group);
    label(group, "自动贩卖机", "furniture", { furnitureId });
    return group;
  }
  vending(-12.4, 4.7, Math.PI, "street_vending_1");
  vending(12.6, -2.6, 0, "street_vending_2");

  // 邮筒
  const mailbox = new THREE.Group();
  mailbox.position.set(-16.2, 0.13, 5.25);
  cyl(mailbox, 0.26, 0.26, 0.9, "#c9503f", 0, 0.95, 0, { outline: true, segments: 14 });
  const cap = sphere(mailbox, 0.27, "#b84636", 0, 1.4, 0, { scale: [1, 0.55, 1], segments: 12, rings: 8 });
  box(mailbox, 0.32, 0.05, 0.06, "#5a2c27", 0, 1.22, 0.26, { outline: false });
  cyl(mailbox, 0.05, 0.06, 0.55, "#6b6258", 0, 0.3, 0, { outline: false });
  addSign(mailbox, "〒", "", 0, 1.02, 0.27, 0.3, 0.3, 0, "#f4ecdd", "#b84636");
  street.add(mailbox);
  label(mailbox, "邮筒", "furniture", { furnitureId: "street_mailbox" });

  // 巴士站
  const bus = new THREE.Group();
  bus.position.set(7.6, 0.13, -2.55);
  cyl(bus, 0.05, 0.06, 2.5, "#5f6368", 0, 1.25, 0, { outline: false });
  addSign(bus, "バス", "朝霧町役場 行", 0, 2.55, 0, 1.25, 0.48, 0, "#f4ecdd", "#3c4a66");
  box(bus, 2.2, 0.08, 0.6, "#a87d55", 0.1, 0.5, 0.9, { outline: false });
  for (const dx of [-0.8, 0.9]) {
    box(bus, 0.07, 0.5, 0.5, "#5f6368", dx, 0.25, 0.9, { outline: false });
  }
  box(bus, 2.6, 0.08, 0.9, "#8f9298", 0.1, 2.25, 0.55, { outline: false });
  street.add(bus);
  label(bus, "巴士站", "furniture", { furnitureId: "street_bus" });

  // 电话亭
  const booth = new THREE.Group();
  booth.position.set(1.0, 0.13, 4.7);
  box(booth, 0.9, 2.2, 0.9, "#4e7a6a", 0, 1.1, 0, { outline: true, material: glass(0.4, "#8fb8a5") });
  box(booth, 1.0, 0.12, 1.0, "#3f6357", 0, 2.2, 0, { outline: false });
  box(booth, 0.3, 0.5, 0.2, "#3b3b42", 0, 1.35, -0.3, { outline: false });
  street.add(booth);
  label(booth, "电话亭", "furniture", { furnitureId: "street_phone" });

  // 垃圾桶
  for (const [x, color] of [[-11.6, "#6f8fc4"], [-11.0, "#6ea86e"], [-10.4, "#c85f55"]]) {
    const bin = new THREE.Group();
    bin.position.set(x, 0.13, 5.3);
    box(bin, 0.36, 0.7, 0.36, color, 0, 0.35, 0, { outline: true });
    box(bin, 0.42, 0.06, 0.42, "#d9d4c8", 0, 0.72, 0, { outline: false });
    street.add(bin);
    label(bin, "垃圾桶", "prop");
  }

  // 自行车
  function bicycle(x, z, rotationY = 0, color = "#7c8f93") {
    const group = new THREE.Group();
    group.position.set(x, 0.13, z);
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
    street.add(group);
    label(group, "自行车", "prop");
    return group;
  }
  bicycle(7.2, -2.8, 0.2);
  bicycle(-9.8, 5.0, -0.3, "#b96a5e");
  addKeiTruck(world, -9.4, 2.5, "#e9e1d0", 0);
  addCar(world, 17.4, 2.4, "#a9c3cf", Math.PI);

  // 夏日彩旗
  const flagColors = ["#e8a7b8", "#f2d18b", "#9fcbb5", "#8fb4d8", "#f3a68b"];
  for (const [x1, x2] of [[-25.5, -2.2], [10.2, 25.5]]) {
    const start = new THREE.Vector3(x1, 4.3, 1.2);
    const end = new THREE.Vector3(x2, 4.3, 1.2);
    const mid = start.clone().lerp(end, 0.5);
    mid.y -= 0.45;
    const curve = new THREE.CatmullRomCurve3([start, mid, end]);
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(curve.getPoints(24)),
      new THREE.LineBasicMaterial({ color: "#4a4540" })
    );
    street.add(line);
    const points = curve.getPoints(16);
    for (let i = 1; i < points.length - 1; i += 1) {
      const p = points[i];
      const flag = new THREE.Mesh(
        new THREE.PlaneGeometry(0.36, 0.5),
        toon(flagColors[i % flagColors.length], { side: THREE.DoubleSide })
      );
      flag.position.set(p.x, p.y - 0.24, p.z);
      flag.rotation.z = 0.12 * Math.sin(i);
      street.add(flag);
    }
  }

  // 水洼
  refs.puddleMats = [];
  for (const [x, z, w, d] of [[-6.2, 4.2, 2.2, 0.7], [16.5, 4.1, 1.7, 0.6], [-2.2, -1.4, 1.5, 0.5]]) {
    const mat = new THREE.MeshStandardMaterial({
      color: "#b9d5de",
      transparent: true,
      opacity: 0.5,
      roughness: 0.05,
      metalness: 0.4,
      emissive: new THREE.Color("#f2b38c"),
      emissiveIntensity: 0.2,
    });
    const puddle = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    puddle.rotation.x = -Math.PI / 2;
    puddle.position.set(x, 0.17, z);
    puddle.receiveShadow = true;
    street.add(puddle);
    refs.puddleMats.push(mat);
  }

  // 街角旧招牌
  const cornerSign = new THREE.Group();
  cornerSign.position.set(6.8, 0.13, 5.0);
  box(cornerSign, 0.07, 2.4, 0.07, "#6b6258", 0, 1.2, 0, { outline: false });
  addSign(cornerSign, "朝霧町", "ASAKIRI-CHO", 0, 2.15, 0.05, 1.5, 0.55, 0.35, "#f4ecdd", "#3c4a66");
  street.add(cornerSign);
}

/* ── 天空 / 昼夜 ────────────────────────────────────── */
const SKY_KEYS = [
  { h: 0.0, top: "#0a0e22", bottom: "#1b2340", sun: "#5f7bb0", hemi: 0.2, fog: "#1d2438" },
  { h: 4.6, top: "#111832", bottom: "#3a3a5c", sun: "#6f7fb0", hemi: 0.24, fog: "#2a3048" },
  { h: 5.6, top: "#3d3f6d", bottom: "#e79a8e", sun: "#ff9f7a", hemi: 0.45, fog: "#8a707e" },
  { h: 6.8, top: "#7fa6cf", bottom: "#ffe3c4", sun: "#ffc48c", hemi: 0.68, fog: "#c6b6bb" },
  { h: 9.5, top: "#6fa7d8", bottom: "#e3f0f6", sun: "#fff0d2", hemi: 0.9, fog: "#cfe0e6" },
  { h: 12.0, top: "#5b9bd6", bottom: "#dff1f8", sun: "#fff7e8", hemi: 1.05, fog: "#d6e8ef" },
  { h: 15.5, top: "#6f9fce", bottom: "#ffe4c8", sun: "#ffe0b0", hemi: 0.95, fog: "#ded8d4" },
  { h: 17.3, top: "#7e8fc4", bottom: "#ffc9a6", sun: "#ffb87f", hemi: 0.78, fog: "#c9b0b2" },
  { h: 18.4, top: "#5b5f8e", bottom: "#ff9d78", sun: "#ff9366", hemi: 0.58, fog: "#a87f8e" },
  { h: 19.4, top: "#2f3154", bottom: "#8c6478", sun: "#9b6f8e", hemi: 0.38, fog: "#544660" },
  { h: 20.6, top: "#161c36", bottom: "#33385c", sun: "#5a6f9e", hemi: 0.24, fog: "#232940" },
  { h: 24.0, top: "#0a0e22", bottom: "#1b2340", sun: "#5f7bb0", hemi: 0.2, fog: "#1d2438" },
];

export function buildSky(scene, refs) {
  const uniforms = {
    uTop: { value: new THREE.Color("#7fa6cf") },
    uBottom: { value: new THREE.Color("#ffe3c4") },
    uOffset: { value: 0.0 },
  };
  const skyMaterial = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 vWorld;
      void main() {
        vWorld = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uBottom;
      uniform float uOffset;
      varying vec3 vWorld;
      void main() {
        float h = normalize(vWorld).y;
        float k = smoothstep(-0.02, 0.38, h + uOffset);
        vec3 color = mix(uBottom, uTop, k);
        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(160, 24, 16), skyMaterial);
  sky.visible = false;
  scene.add(sky);

  // 星星
  const starGeometry = new THREE.BufferGeometry();
  const positions = [];
  for (let i = 0; i < 420; i += 1) {
    const r = 130;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.12 + Math.random() * 0.85);
    positions.push(
      r * Math.sin(phi) * Math.cos(theta),
      r * Math.cos(phi) * 0.75 + 18,
      r * Math.sin(phi) * Math.sin(theta)
    );
  }
  starGeometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  const starMaterial = new THREE.PointsMaterial({
    color: "#fdf3dc",
    size: 1.1,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const stars = new THREE.Points(starGeometry, starMaterial);
  scene.add(stars);

  // 月亮
  const moon = new THREE.Mesh(new THREE.SphereGeometry(5.2, 20, 16), new THREE.MeshBasicMaterial({ color: "#f4eddd" }));
  moon.position.set(-70, 62, -95);
  moon.visible = false;
  scene.add(moon);

  // 太阳
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(7.5, 20, 16), new THREE.MeshBasicMaterial({ color: "#fff2cf" }));
  sunDisc.position.set(60, 55, 92);
  scene.add(sunDisc);

  refs.sky = { uniforms, stars, starMaterial, moon, sunDisc, colors: {} };
  return refs.sky;
}

function sampleSky(hour) {
  let a = SKY_KEYS[0];
  let b = SKY_KEYS[SKY_KEYS.length - 1];
  for (let i = 0; i < SKY_KEYS.length - 1; i += 1) {
    if (hour >= SKY_KEYS[i].h && hour <= SKY_KEYS[i + 1].h) {
      a = SKY_KEYS[i];
      b = SKY_KEYS[i + 1];
      break;
    }
  }
  const span = Math.max(0.0001, b.h - a.h);
  const t = Math.min(1, Math.max(0, (hour - a.h) / span));
  const ease = t * t * (3 - 2 * t);
  const lerp = (x, y) => new THREE.Color(x).lerp(new THREE.Color(y), ease);
  return {
    top: lerp(a.top, b.top),
    bottom: lerp(a.bottom, b.bottom),
    sun: lerp(a.sun, b.sun),
    hemi: a.hemi + (b.hemi - a.hemi) * ease,
    fog: lerp(a.fog, b.fog),
  };
}

export function applySky(scene, refs, hour, sunLight, hemiLight, ambientLight) {
  const sky = refs.sky;
  if (!sky) return;
  const colors = sampleSky(hour);
  sky.uniforms.uTop.value.copy(colors.top);
  sky.uniforms.uBottom.value.copy(colors.bottom);
  scene.fog.color.copy(colors.fog);

  const day = Math.max(0, Math.sin(((hour - 5.5) / 13) * Math.PI));
  const night = hour < 5.5 || hour > 18.6 ? 1 : 0;
  sky.starMaterial.opacity = Math.min(1, Math.max(0, (night ? 1 : 0) * 0.9));
  sky.stars.visible = sky.starMaterial.opacity > 0.02;
  sky.moon.visible = sky.stars.visible;

  const angle = ((hour - 6) / 24) * Math.PI * 2;
  sunLight.position.set(Math.cos(angle) * 42, 12 + Math.sin(angle) * 34, 62);
  sunLight.color.copy(colors.sun);
  sunLight.intensity = 0.42 + day * 1.4;
  hemiLight.intensity = colors.hemi;
  hemiLight.color.copy(colors.top);
  ambientLight.intensity = 0.4 + day * 0.22;

  if (sky.sunDisc) {
    sky.sunDisc.position.set(Math.cos(angle) * 105, 6 + Math.sin(angle) * 88, 105);
    sky.sunDisc.visible = hour > 5.2 && hour < 18.8;
    sky.sunDisc.material.color.copy(colors.sun);
  }
  if (sky.moon) {
    sky.moon.position.set(-Math.cos(angle) * 95, 24 + Math.sin(angle) * 48, -100);
  }
  return colors;
}

/* ── 组装 ───────────────────────────────────────────── */
export function buildLand(world, refs, rng = makeRNG(7)) {
  // 展示底座
  box(world, TOWN.size + 0.8, 0.7, TOWN.size + 0.8, "#2a2833", 0, -0.3, 0, { outline: false });
  box(world, TOWN.size + 1.0, 0.1, TOWN.size + 1.0, "#c8a468", 0, -0.68, 0, { outline: false });
  box(world, TOWN.size, 0.12, TOWN.size, "#403b48", 0, 0.05, 0, { outline: false });
  plane(world, TOWN.size, TOWN.size, C.grass, 0, 0, 0.115);

  // 草地色块，打破单调
  for (let i = 0; i < 26; i += 1) {
    const x = -25 + rng() * 50;
    const z = -25 + rng() * 50;
    if (Math.abs(z - 1.5) < 4.5 || Math.abs(z - 18.5) < 4.2 || Math.abs(z + 25) < 3.5) continue;
    plane(world, 2 + rng() * 3, 1.4 + rng() * 2, rng() > 0.5 ? "#849660" : "#9aab7b", x, z, 0.118);
  }

  // 主干道
  plane(world, 56, 5.0, C.road, 0, 1.5, 0.125);
  // 南北向街道
  plane(world, 4.0, 56, C.road, 4, 0, 0.124);
  // 人行道
  plane(world, 56, 1.0, C.sidewalk, 0, -1.5, 0.132);
  plane(world, 56, 1.0, C.sidewalk, 0, 4.5, 0.132);
  plane(world, 1.0, 56, C.sidewalk, 1.5, 0, 0.133);
  plane(world, 1.0, 56, C.sidewalk, 6.5, 0, 0.133);
  // 路缘
  for (const z of [-2.05, 5.05]) {
    box(world, 56, 0.1, 0.12, C.sidewalkEdge, 0, 0.13, z, { outline: false });
  }
  // 车道线
  for (let x = -27; x < 27; x += 3.4) {
    if (x > 0 && x < 8) continue;
    box(world, 1.5, 0.02, 0.1, "#d9d4c4", x, 0.145, 1.5, { outline: false });
  }
  // 斑马线
  for (let i = 0; i < 6; i += 1) {
    box(world, 0.5, 0.02, 3.6, "#e8e4d8", 2.4 + i * 0.62, 0.15, 1.5, { outline: false });
  }
  for (let i = 0; i < 5; i += 1) {
    box(world, 3.2, 0.02, 0.44, "#e8e4d8", 4, 0.151, -0.6 - i * 0.66, { outline: false });
  }
  // 井盖与排水沟
  for (const [x, z] of [[-7.5, 2.6], [18.2, 0.4], [4.0, 8.5]]) {
    cyl(world, 0.34, 0.34, 0.02, "#3c3c42", x, 0.16, z, { outline: false, segments: 18 });
    for (let i = 0; i < 3; i += 1) {
      box(world, 0.5, 0.012, 0.06, "#6c6c66", x, 0.172, z - 0.12 + i * 0.12, { outline: false });
    }
  }
  box(world, 1.2, 0.04, 0.26, "#3c3c42", -18.5, 0.15, 4.85, { outline: false });
  for (let i = 0; i < 4; i += 1) {
    box(world, 0.06, 0.014, 0.2, "#8f8f8a", -18.9 + i * 0.26, 0.17, 4.85, { outline: false });
  }

  // 后巷
  plane(world, 56, 2.6, "#b7ac98", 0, 14.6, 0.126);
  for (let x = -26; x < 27; x += 6) {
    box(world, 0.4, 0.4, 0.4, "#8a7c66", x, 0.3, 14.9, { outline: true });
  }

  buildCanal(world, refs);
  buildPark(world, refs, rng);
  buildRailway(world, refs, rng);
  buildStreetFurniture(world, refs, rng);

  // 车站前的樱树
  makeSakuraTree(world, 7.4, -18.2, 0.95, rng, refs);
  makeSakuraTree(world, 23.0, -17.4, 0.85, rng, refs);

  function update(t, dt) {
    if (refs.waterUniforms) refs.waterUniforms.uTime.value = t;
    updatePetals(refs, t, dt);

    for (const tree of refs.sakura || []) {
      tree.rotation.z = Math.sin(t * 0.62 + tree.userData.phase) * 0.006;
    }

    for (const koi of refs.koi || []) {
      koi.group.position.x += koi.speed * dt;
      koi.group.position.z = 17.4 + Math.sin(t * 0.5 + koi.phase) * 0.5 + (koi.phase % 1.2);
      koi.group.position.y = 0.24 + Math.sin(t * 1.4 + koi.phase) * 0.02;
      koi.tail.rotation.y = Math.sin(t * 6 + koi.phase) * 0.5;
      if (koi.group.position.x > 27) koi.group.position.x = -27;
    }

    for (const swing of refs.swings || []) {
      swing.pivot.rotation.x = Math.sin(t * 1.1 + swing.phase) * 0.24;
    }

    for (const bird of refs.pigeons || []) {
      bird.group.position.y = bird.baseY + Math.abs(Math.sin(t * 2.2 + bird.phase)) * 0.04;
      bird.group.rotation.y = Math.sin(t * 0.4 + bird.phase) * 0.6;
    }

    if (refs.clockHands) {
      const now = new Date();
      const minute = now.getMinutes();
      const hour = (now.getHours() % 12) + minute / 60;
      refs.clockHands.minuteHand.rotation.y = -(minute / 60) * Math.PI * 2;
      refs.clockHands.hourHand.rotation.y = -(hour / 12) * Math.PI * 2;
    }

    // 列车与道口
    const train = refs.train;
    if (train) {
      train.timer += dt;
      if (!train.active && train.timer > 18) {
        train.active = true;
        train.timer = 0;
        train.x = -50;
        train.group.visible = true;
      }
      if (train.active) {
        train.x += (100 / train.duration) * dt;
        train.group.position.x = train.x;
        if (train.x > 50) {
          train.active = false;
          train.group.visible = false;
          train.timer = 0;
        }
      }
      const approaching = train.active && train.x > -32 && train.x < 34;
      for (const gate of refs.gates || []) {
        const target = approaching ? gate.closed : gate.open;
        gate.pivot.rotation.y += (target - gate.pivot.rotation.y) * Math.min(1, dt * 2.6);
        for (let i = 0; i < gate.mats.length; i += 1) {
          gate.mats[i].emissiveIntensity = approaching ? (Math.sin(t * 10 + i * Math.PI) > 0 ? 2.2 : 0.15) : 0.1;
        }
      }
    }
  }

  return { update };
}

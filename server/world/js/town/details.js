import * as THREE from "three";
import { box, cyl, sphere, toon, glass, glow, addSign } from "./kit.js";

/* ── 沿墙细节 ───────────────────────────────────────── */

function addGutter(parent, w, x, y, z) {
  const gutter = cyl(parent, 0.06, 0.06, w, "#8d8a84", x, y, z, {
    outline: false,
    segments: 6,
  });
  gutter.rotation.z = Math.PI / 2;
  for (let i = 0; i < 5; i += 1) {
    box(parent, 0.05, 0.14, 0.05, "#6f7278", x - w / 2 + 0.3 + i * ((w - 0.6) / 4), y - 0.06, z, { outline: false });
  }
}

function addDownspout(parent, x, z, height, outward) {
  cyl(parent, 0.05, 0.05, height, "#8d8a84", x, height / 2 + 0.14, z, {
    outline: false,
    segments: 6,
  });
  for (const y of [0.75, 1.65, 2.55]) {
    if (y < height) {
      box(parent, 0.12, 0.04, 0.12, "#6f7278", x, y, z, { outline: false });
    }
  }
  const foot = cyl(parent, 0.05, 0.05, 0.26, "#8d8a84", x, 0.18, z + outward * 0.1, {
    outline: false,
    segments: 6,
  });
  foot.rotation.x = outward * 1.05;
}

function addWallLamp(parent, x, y, z, rotationY, refs) {
  const lamp = new THREE.Group();
  lamp.position.set(x, y, z);
  lamp.rotation.y = rotationY;
  box(lamp, 0.06, 0.06, 0.26, "#4e4b52", 0, 0, 0.11, { outline: false });
  box(lamp, 0.05, 0.18, 0.05, "#4e4b52", 0, 0.08, 0.22, { outline: false });
  const shade = new THREE.Mesh(
    new THREE.ConeGeometry(0.15, 0.13, 10, 1, true),
    toon("#4e4b52", { side: THREE.DoubleSide })
  );
  shade.position.set(0, 0.02, 0.26);
  shade.rotation.x = Math.PI;
  lamp.add(shade);
  const bulbMat = new THREE.MeshStandardMaterial({
    color: "#ffe6b8",
    emissive: new THREE.Color("#ffce83"),
    emissiveIntensity: 0.9,
    roughness: 0.3,
  });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), bulbMat);
  bulb.position.set(0, -0.035, 0.26);
  lamp.add(bulb);
  parent.add(lamp);
  if (refs && refs.signMats) refs.signMats.push(bulbMat);
  return lamp;
}

function addVent(parent, x, y, z, rotationY) {
  const vent = new THREE.Group();
  vent.position.set(x, y, z);
  vent.rotation.y = rotationY;
  box(vent, 0.34, 0.26, 0.07, "#d9d4c8", 0, 0, 0, { outline: false });
  for (let i = 0; i < 4; i += 1) {
    box(vent, 0.28, 0.024, 0.03, "#8d8a84", 0, 0.075 - i * 0.05, 0.05, { outline: false });
  }
  parent.add(vent);
}

function addMeterBox(parent, x, y, z, rotationY) {
  const meter = new THREE.Group();
  meter.position.set(x, y, z);
  meter.rotation.y = rotationY;
  box(meter, 0.34, 0.42, 0.12, "#d9d4c8", 0, 0, 0, { outline: false });
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.02, 12), toon("#eef3f3"));
  dial.rotation.x = Math.PI / 2;
  dial.position.z = 0.07;
  meter.add(dial);
  box(meter, 0.2, 0.025, 0.02, "#6f7278", 0, -0.12, 0.07, { outline: false });
  cyl(meter, 0.022, 0.022, 1.1, "#8d8a84", 0.11, -0.72, 0, { outline: false, segments: 5 });
  parent.add(meter);
}

function addPlaque(parent, text, sub, x, y, z, rotationY) {
  const plaque = new THREE.Group();
  plaque.position.set(x, y, z);
  plaque.rotation.y = rotationY;
  box(plaque, 0.74, 0.3, 0.05, "#f4ecdd", 0, 0, 0, { outline: false });
  addSign(plaque, text, sub, 0, 0, 0.032, 0.68, 0.24, 0, "#f4ecdd", "#3c4a66");
  parent.add(plaque);
}

export function addWallPoster(parent, text, sub, x, y, z, rotationY, w, h, bg, refs) {
  const poster = new THREE.Group();
  poster.position.set(x, y, z);
  poster.rotation.y = rotationY;
  box(poster, w + 0.06, h + 0.06, 0.03, "#efe4d2", 0, 0, 0, { outline: false });
  const sign = addSign(poster, text, sub, 0, 0, 0.025, w, h, 0, bg, "#3c4a66");
  sign.userData.baseRotZ = 0;
  sign.userData.phase = x * 0.7 + z * 0.3;
  if (refs && refs.posters) refs.posters.push(sign);
  parent.add(poster);
  return poster;
}

function addBollard(parent, x, z) {
  cyl(parent, 0.075, 0.09, 0.7, "#d9d4c8", x, 0.48, z, { outline: true, segments: 8 });
  cyl(parent, 0.078, 0.078, 0.09, "#c9503f", x, 0.79, z, { outline: false, segments: 8 });
  box(parent, 0.05, 0.04, 0.05, "#f4ecdd", x, 0.62, z, { outline: false });
}

function addDrainGrate(parent, x, z) {
  const grate = new THREE.Group();
  grate.position.set(x, 0.155, z);
  box(grate, 0.9, 0.03, 0.36, "#6f7278", 0, 0, 0, { outline: false });
  for (let i = 0; i < 5; i += 1) {
    box(grate, 0.06, 0.012, 0.3, "#3f4148", -0.32 + i * 0.16, 0.02, 0, { outline: false });
  }
  parent.add(grate);
}

function addWindowBox(parent, x, y, z, rotationY, width) {
  const planter = new THREE.Group();
  planter.position.set(x, y, z);
  planter.rotation.y = rotationY;
  box(planter, width, 0.2, 0.24, "#b0715a", 0, 0, 0, { outline: true, outlineOpacity: 0.28 });
  for (let i = 0; i < 5; i += 1) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.1, 7, 5), toon(i % 2 ? "#6f8f63" : "#84a273"));
    leaf.position.set(-width / 2 + 0.12 + i * ((width - 0.24) / 4), 0.13, 0);
    leaf.scale.set(1, 0.72, 0.65);
    planter.add(leaf);
    if (i % 2 === 0) {
      const flower = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 5), toon("#e8a7b8"));
      flower.position.set(-width / 2 + 0.12 + i * ((width - 0.24) / 4), 0.22, 0.03);
      planter.add(flower);
    }
  }
  parent.add(planter);
}

/* ── 店面小物 ───────────────────────────────────────── */

export function addStringLights(parent, x1, x2, y, z, refs) {
  const start = new THREE.Vector3(x1, y, z);
  const end = new THREE.Vector3(x2, y, z);
  const mid = start.clone().lerp(end, 0.5);
  mid.y -= 0.32;
  const curve = new THREE.CatmullRomCurve3([start, mid, end]);
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(curve.getPoints(20)),
    new THREE.LineBasicMaterial({ color: "#3f3a34" })
  );
  parent.add(line);
  const points = curve.getPoints(10);
  for (let i = 1; i < points.length - 1; i += 1) {
    const p = points[i];
    const mat = new THREE.MeshStandardMaterial({
      color: "#ffe3a8",
      emissive: new THREE.Color("#ffcf8a"),
      emissiveIntensity: 0.9,
      roughness: 0.3,
    });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 7, 5), mat);
    bulb.position.set(p.x, p.y - 0.08, p.z);
    parent.add(bulb);
    if (refs && refs.signMats) refs.signMats.push(mat);
  }
}

export function addKeiTruck(parent, x, z, color = "#a9cbd8", rotationY = 0) {
  const truck = new THREE.Group();
  truck.position.set(x, 0.14, z);
  truck.rotation.y = rotationY;
  box(truck, 1.05, 0.38, 1.9, color, 0, 0.38, 0, { outline: true });
  box(truck, 1.1, 0.62, 0.9, color, 0, 0.83, 0.55, { outline: true });
  box(truck, 1.16, 0.1, 0.96, "#e8f1f3", 0, 1.17, 0.55, { outline: false });
  const windshield = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.38), glass(0.42));
  windshield.position.set(0, 0.92, 1.01);
  truck.add(windshield);
  for (const dx of [-0.58, 0.58]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.1, 10), toon("#34343a"));
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(dx, 0.2, -0.58);
    truck.add(wheel);
    const wheel2 = wheel.clone();
    wheel2.position.z = 0.62;
    truck.add(wheel2);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), glow("#ffe9b8", 1.1));
    lamp.position.set(dx * 0.7, 0.52, 1.04);
    truck.add(lamp);
  }
  const lampMat = new THREE.MeshStandardMaterial({
    color: "#ffe9b8",
    emissive: new THREE.Color("#ffcf8a"),
    emissiveIntensity: 0.8,
    roughness: 0.3,
  });
  for (const dx of [-0.36, 0.36]) {
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.04), lampMat);
    tail.position.set(dx, 0.55, -0.97);
    truck.add(tail);
  }
  parent.add(truck);
  return truck;
}

export function addSurfboard(parent, x, z, rotationY = 0, color = "#f4f0e4") {
  const board = new THREE.Group();
  board.position.set(x, 0.14, z);
  board.rotation.y = rotationY;
  board.rotation.z = 0.2;
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 1.0, 6, 10), toon(color));
  body.position.y = 0.64;
  body.scale.set(1, 1, 0.22);
  body.castShadow = true;
  board.add(body);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.0, 0.04), toon("#7fb6c4"));
  stripe.position.set(0, 0.65, 0.025);
  board.add(stripe);
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 4), toon("#d9d4c8"));
  fin.position.set(0, 0.16, -0.02);
  fin.rotation.x = Math.PI;
  board.add(fin);
  parent.add(board);
  return board;
}

export function addSandals(parent, x, z, rotationY = 0) {
  const pair = new THREE.Group();
  pair.position.set(x, 0.155, z);
  pair.rotation.y = rotationY;
  for (const dx of [-0.11, 0.11]) {
    box(pair, 0.12, 0.03, 0.28, "#d9b38c", dx, 0.015, 0, { outline: false });
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 4, 8, Math.PI), toon("#8a6a4a"));
    strap.rotation.x = Math.PI / 2;
    strap.position.set(dx, 0.035, 0.02);
    pair.add(strap);
  }
  parent.add(pair);
}

export function addClosedUmbrella(parent, x, z, rotationY = 0) {
  const umbrella = new THREE.Group();
  umbrella.position.set(x, 0.14, z);
  umbrella.rotation.y = rotationY;
  umbrella.rotation.z = 0.14;
  cyl(umbrella, 0.03, 0.03, 1.55, "#8a7a64", 0, 0.78, 0, { outline: false, segments: 6 });
  const cloth = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.9, 8), toon("#f3a68b"));
  cloth.position.y = 0.92;
  umbrella.add(cloth);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 5), toon("#c9503f"));
  tip.position.y = 1.4;
  umbrella.add(tip);
  parent.add(umbrella);
  return umbrella;
}

export function addAshtray(parent, x, z) {
  cyl(parent, 0.045, 0.055, 0.8, "#5f6368", x, 0.54, z, { outline: true, segments: 6 });
  cyl(parent, 0.16, 0.16, 0.18, "#c9c4b8", x, 0.96, z, { outline: true, segments: 10 });
  cyl(parent, 0.12, 0.12, 0.02, "#8d8a84", x, 1.05, z, { outline: false, segments: 10 });
}

export function addMagazineRack(parent, x, z, rotationY = 0) {
  const rack = new THREE.Group();
  rack.position.set(x, 0.14, z);
  rack.rotation.y = rotationY;
  box(rack, 0.78, 0.08, 0.46, "#8a7a64", 0, 0.26, 0, { outline: false });
  box(rack, 0.78, 0.5, 0.05, "#8a7a64", 0, 0.52, -0.21, { outline: false });
  for (let i = 0; i < 4; i += 1) {
    box(rack, 0.15, 0.32, 0.035, ["#d46a5f", "#e0bd58", "#6ea86e", "#6f8fc4"][i], -0.29 + i * 0.19, 0.5, -0.17, { outline: false });
  }
  for (const dx of [-0.32, 0.32]) {
    for (const dz of [-0.17, 0.17]) {
      cyl(rack, 0.022, 0.022, 0.5, "#5f6368", dx, 0.25, dz, { outline: false, segments: 5 });
    }
  }
  parent.add(rack);
  return rack;
}

export function addParasol(parent, x, z) {
  const parasol = new THREE.Group();
  parasol.position.set(x, 0.14, z);
  cyl(parasol, 0.035, 0.04, 2.2, "#8a7a64", 0, 1.1, 0, { outline: false, segments: 6 });
  const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.42, 10, 1, true), toon("#f3c8cf", { side: THREE.DoubleSide }));
  canopy.position.y = 2.15;
  parasol.add(canopy);
  for (let i = 0; i < 10; i += 1) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 1.1), toon("#e8a7b8"));
    const angle = (i / 10) * Math.PI * 2;
    rib.position.set(Math.cos(angle) * 0.55, 2.12, Math.sin(angle) * 0.55);
    rib.rotation.y = -angle;
    rib.rotation.z = 0.18;
    parasol.add(rib);
  }
  parent.add(parasol);
  return parasol;
}

export function addBench(parent, x, z, rotationY = 0) {
  const bench = new THREE.Group();
  bench.position.set(x, 0.14, z);
  bench.rotation.y = rotationY;
  box(bench, 1.7, 0.08, 0.44, "#a87d55", 0, 0.44, 0, { outline: false });
  box(bench, 1.7, 0.3, 0.08, "#a87d55", 0, 0.64, -0.2, { outline: false });
  for (const dx of [-0.66, 0.66]) {
    box(bench, 0.07, 0.44, 0.4, "#5f6368", dx, 0.22, 0, { outline: false });
  }
  parent.add(bench);
  return bench;
}

export function addBookCart(parent, x, z, rotationY = 0) {
  const cart = new THREE.Group();
  cart.position.set(x, 0.14, z);
  cart.rotation.y = rotationY;
  box(cart, 0.9, 0.06, 0.52, "#8a6a4a", 0, 0.58, 0, { outline: false });
  box(cart, 0.9, 0.6, 0.05, "#8a6a4a", 0, 0.9, -0.24, { outline: false });
  for (let i = 0; i < 6; i += 1) {
    box(cart, 0.12, 0.32, 0.05, ["#d7a55c", "#a86a5c", "#7f9a80", "#7088a8", "#e0cfa8", "#c96a5f"][i], -0.34 + i * 0.13, 0.82, 0.18, { outline: false });
  }
  for (const dx of [-0.38, 0.38]) {
    for (const dz of [-0.2, 0.2]) {
      cyl(cart, 0.022, 0.022, 0.56, "#5f6368", dx, 0.28, dz, { outline: false, segments: 5 });
    }
  }
  parent.add(cart);
  return cart;
}

export function addCrateStack(parent, x, z, count = 3, color = "#a9825d") {
  const stack = new THREE.Group();
  stack.position.set(x, 0.14, z);
  for (let i = 0; i < count; i += 1) {
    box(stack, 0.46, 0.28, 0.38, i % 2 ? "#8a6a4a" : color, 0, 0.16 + i * 0.3, 0, { outline: true, outlineOpacity: 0.28 });
  }
  parent.add(stack);
  return stack;
}

export function addSack(parent, x, z, rotationY = 0) {
  const sack = new THREE.Group();
  sack.position.set(x, 0.14, z);
  sack.rotation.y = rotationY;
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 9, 7), toon("#e9dcc8"));
  body.position.y = 0.3;
  body.scale.set(0.8, 1.1, 0.75);
  sack.add(body);
  const tie = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.12, 6), toon("#c9b89c"));
  tie.position.y = 0.62;
  sack.add(tie);
  addSign(sack, "小麦粉", "", 0, 0.3, 0.22, 0.3, 0.2, 0, "#e9dcc8", "#8a6a4a");
  parent.add(sack);
  return sack;
}

export function addFlowerStand(parent, x, z, rotationY = 0) {
  const stand = new THREE.Group();
  stand.position.set(x, 0.14, z);
  stand.rotation.y = rotationY;
  for (let tier = 0; tier < 3; tier += 1) {
    box(stand, 1.6, 0.06, 0.45, "#a87d55", 0, 0.32 + tier * 0.42, 0.08 * tier, { outline: false });
    for (let i = 0; i < 5; i += 1) {
      const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.22, 8), toon("#8f9a96"));
      bucket.position.set(-0.6 + i * 0.3, 0.46 + tier * 0.42, 0.08 * tier);
      stand.add(bucket);
      for (let f = 0; f < 3; f += 1) {
        const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), toon(["#e8a7b8", "#f2d18b", "#9fcbb5", "#e39cae", "#f2e6d8"][(i + f + tier) % 5]));
        bloom.position.set(-0.6 + i * 0.3 + (f - 1) * 0.04, 0.66 + tier * 0.42, 0.08 * tier + (f % 2 ? 0.03 : -0.03));
        stand.add(bloom);
      }
    }
  }
  for (const dx of [-0.72, 0.72]) {
    box(stand, 0.06, 1.3, 0.06, "#6b6258", dx, 0.65, 0, { outline: false });
  }
  parent.add(stand);
  return stand;
}

export function addHangingBasket(parent, x, y, z) {
  const basket = new THREE.Group();
  basket.position.set(x, y, z);
  cyl(basket, 0.02, 0.02, 0.5, "#6b6258", 0, 0.25, 0, { outline: false, segments: 5 });
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.18, 10), toon("#b0715a"));
  pot.position.y = -0.04;
  basket.add(pot);
  for (let i = 0; i < 6; i += 1) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 5), toon(i % 2 ? "#6f8f63" : "#84a273"));
    const angle = (i / 6) * Math.PI * 2;
    leaf.position.set(Math.cos(angle) * 0.14, 0.08, Math.sin(angle) * 0.14);
    leaf.scale.set(1, 0.55, 0.7);
    basket.add(leaf);
  }
  for (let i = 0; i < 3; i += 1) {
    const flower = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), toon(["#e8a7b8", "#f2d18b", "#9fcbb5"][i]));
    flower.position.set(-0.1 + i * 0.1, 0.18, 0.06);
    basket.add(flower);
  }
  parent.add(basket);
  return basket;
}

export function addGasCylinder(parent, x, z) {
  const gas = new THREE.Group();
  gas.position.set(x, 0.14, z);
  cyl(gas, 0.18, 0.18, 0.72, "#c9c4b8", 0, 0.36, 0, { outline: true, segments: 12 });
  cyl(gas, 0.08, 0.12, 0.12, "#8d8a84", 0, 0.78, 0, { outline: false, segments: 8 });
  box(gas, 0.22, 0.06, 0.22, "#6f7278", 0, 0.72, 0, { outline: false });
  parent.add(gas);
  return gas;
}

export function addVendingMachine(parent, x, z, rotationY = 0) {
  const machine = new THREE.Group();
  machine.position.set(x, 0.14, z);
  machine.rotation.y = rotationY;
  box(machine, 1.0, 1.85, 0.68, "#e8e2d4", 0, 0.93, 0, { outline: true });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 1.2), glow("#d9f0ef", 0.5));
  front.position.set(0, 1.12, 0.35);
  machine.add(front);
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      box(machine, 0.15, 0.24, 0.04, ["#d46a5f", "#e0bd58", "#6ea86e", "#6f8fc4"][(row + col) % 4], -0.3 + col * 0.2, 1.55 - row * 0.34, 0.38, { outline: false });
    }
  }
  box(machine, 0.3, 0.1, 0.05, "#3f4148", 0.55, 0.9, 0.36, { outline: false });
  addSign(machine, "つめたい", "", 0, 1.75, 0.37, 0.7, 0.2, 0, "#2d5d7a", "#f7efe2");
  parent.add(machine);
  return machine;
}

export function addFence(parent, x1, x2, z, height = 1.0) {
  const fence = new THREE.Group();
  for (let x = x1; x <= x2; x += 1.1) {
    cyl(fence, 0.035, 0.04, height, "#8a7c68", x, height / 2 + 0.14, z, { outline: false, segments: 5 });
  }
  box(fence, x2 - x1, 0.05, 0.05, "#8a7c68", (x1 + x2) / 2, height * 0.55 + 0.14, z, { outline: false });
  box(fence, x2 - x1, 0.05, 0.05, "#8a7c68", (x1 + x2) / 2, height * 0.9 + 0.14, z, { outline: false });
  parent.add(fence);
  return fence;
}

export function addNoticeBoard(parent, x, z, rotationY = 0, width = 1.8) {
  const board = new THREE.Group();
  board.position.set(x, 0.14, z);
  board.rotation.y = rotationY;
  box(board, width, 1.15, 0.1, "#b28a61", 0, 1.28, 0, { outline: true });
  for (let i = 0; i < 6; i += 1) {
    const note = new THREE.Mesh(
      new THREE.PlaneGeometry(0.32, 0.4),
      new THREE.MeshBasicMaterial({
        map: null,
        color: ["#f3a68b", "#f2d18b", "#9fcbb5", "#e8a7b8", "#8fb4d8", "#f4ecdd"][i],
      })
    );
    note.position.set(-width / 2 + 0.28 + (i % 3) * (width - 0.56) / 2, 1.45 - Math.floor(i / 3) * 0.46, 0.06);
    board.add(note);
  }
  for (const dx of [-width / 2 + 0.12, width / 2 - 0.12]) {
    box(board, 0.07, 1.45, 0.07, "#6b6258", dx, 0.72, 0, { outline: false });
  }
  parent.add(board);
  return board;
}

export function addShoeLockers(parent, x, z, rotationY = 0) {
  const lockers = new THREE.Group();
  lockers.position.set(x, 0.14, z);
  lockers.rotation.y = rotationY;
  box(lockers, 1.8, 1.1, 0.4, "#c9c0b0", 0, 0.55, 0, { outline: true });
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 6; col += 1) {
      box(lockers, 0.25, 0.24, 0.03, "#b9b0a0", -0.72 + col * 0.29, 0.32 + row * 0.3, 0.21, { outline: false });
    }
  }
  parent.add(lockers);
  return lockers;
}

export function addTimetable(parent, x, y, z, rotationY = 0) {
  const board = new THREE.Group();
  board.position.set(x, y, z);
  board.rotation.y = rotationY;
  box(board, 1.1, 1.4, 0.08, "#f4ecdd", 0, 0, 0, { outline: true });
  for (let row = 0; row < 6; row += 1) {
    box(board, 0.9, 0.02, 0.02, "#8f8a80", 0, 0.48 - row * 0.18, 0.05, { outline: false });
    box(board, 0.18, 0.06, 0.02, "#3c4a66", -0.3, 0.54 - row * 0.18, 0.05, { outline: false });
  }
  addSign(board, "時刻表", "", 0, 0.62, 0.06, 0.8, 0.18, 0, "#f4ecdd", "#3c4a66");
  parent.add(board);
  return board;
}

export function addParkingSign(parent, x, z, rotationY = 0) {
  const sign = new THREE.Group();
  sign.position.set(x, 0.14, z);
  sign.rotation.y = rotationY;
  cyl(sign, 0.04, 0.05, 2.2, "#6f7278", 0, 1.1, 0, { outline: false, segments: 6 });
  box(sign, 0.5, 0.5, 0.06, "#3f6f9a", 0, 2.2, 0, { outline: true });
  addSign(sign, "P", "24H", 0, 2.2, 0.04, 0.42, 0.42, 0, "#3f6f9a", "#f7efe2");
  parent.add(sign);
  return sign;
}

/* ── 通用立面细节 ───────────────────────────────────── */

export function facadeDetails(parent, def, info, refs) {
  const { w, cx, frontZ, outward, frontRot } = info;
  const wallZ = frontZ + outward * 0.05;
  const trimColor = "#e6ddcb";
  const tileColor = new THREE.Color(def.color).multiplyScalar(0.86).getStyle();

  // 转角饰柱
  for (const x of [def.x1 + 0.09, def.x2 - 0.09]) {
    box(parent, 0.16, def.height - 0.16, 0.1, trimColor, x, def.height / 2 + 0.14, wallZ, { outline: false });
  }

  // 基座瓷砖带
  box(parent, w + 0.06, 0.32, 0.07, tileColor, cx, 0.3, wallZ, { outline: false });
  for (let i = 0; i < 9; i += 1) {
    box(
      parent,
      0.016,
      0.26,
      0.015,
      "#8f8a80",
      def.x1 + 0.45 + i * ((w - 0.9) / 8),
      0.3,
      wallZ + outward * 0.01,
      { outline: false }
    );
  }

  // 檐沟与落水管
  addGutter(parent, w + 0.34, cx, def.height + 0.12, frontZ + outward * 0.56);
  addDownspout(parent, def.x1 + 0.2, frontZ + outward * 0.5, def.height, outward);
  addDownspout(parent, def.x2 - 0.2, frontZ + outward * 0.5, def.height, outward);

  // 通风口、电表箱
  addVent(parent, cx - 1.4, def.height - 0.55, wallZ, frontRot);
  addVent(parent, cx + 1.4, def.height - 0.55, wallZ, frontRot);
  addMeterBox(parent, def.x2 - 1.75, 1.3, wallZ, frontRot);

  // 壁灯、门牌
  addWallLamp(parent, def.doorX - 1.15, 2.5, frontZ + outward * 0.08, frontRot, refs);
  addPlaque(
    parent,
    def.short,
    `朝霧町 ${Math.abs(Math.round(def.x1))}-${Math.abs(Math.round(def.z1))}`,
    def.doorX + 1.3,
    1.95,
    wallZ,
    frontRot
  );

  // 窗贴 / 海报
  if (def.style !== "school" && def.style !== "apartment") {
    addWallPoster(parent, "夏祭り", "花火大会", def.x1 + 1.8, 1.55, wallZ + outward * 0.03, frontRot, 0.55, 0.7, "#f3a68b", refs);
    addWallPoster(parent, "氷", "かき氷", def.x2 - 1.8, 1.38, wallZ + outward * 0.03, frontRot, 0.4, 0.5, "#9fcbb5", refs);
  }

  // 护柱、排水沟
  addBollard(parent, def.doorX - 1.9, frontZ + outward * 1.28);
  addBollard(parent, def.doorX + 1.9, frontZ + outward * 1.28);
  addDrainGrate(parent, cx, frontZ + outward * 1.2);

  // 二层窗台花箱
  if (def.height > 4.2 && def.style !== "school" && def.style !== "apartment") {
    addWindowBox(parent, cx + 1.15, def.height - 1.5, wallZ, frontRot, 1.0);
  }

  // 侧墙管线与电箱
  cyl(parent, 0.035, 0.035, def.height - 0.2, "#8d8a84", def.x2 + 0.07, def.height / 2 + 0.14, info.cz, {
    outline: false,
    segments: 5,
  });
  box(parent, 0.16, 0.26, 0.3, "#b9b3a5", def.x2 + 0.1, 1.7, info.cz + 0.7, { outline: false });
}

import * as THREE from "three";
import { gradientMap, addOutline } from "./kit.js";

const SKIN = "#f8dcc8";
const SKIN_SHADE = "#eec4ae";
const HAIR = "#f8f4ea";
const HAIR_SHADE = "#e8e0d2";
const DRESS = "#fbf7ef";
const TRIM = "#f3c8cf";
const NAVY = "#3f4a66";
const GOLD = "#f2c14e";
const DARK = "#3a2a2a";
const PINK = "#f0b8c0";
const SHOE = "#7a4f3f";
const HEAD_Y = 0.84;
const EYE_HEIGHT = 1.04;

function toon(color, opts = {}) {
  return new THREE.MeshToonMaterial({ color, gradientMap, ...opts });
}

const POSES = {
  stand: { modelY: 0, modelRX: 0, legL: 0, legR: 0, armL: 0, armR: 0, armLZ: 0.14, armRZ: -0.14, headZ: 0 },
  lie: { modelY: 0.14, modelRX: -Math.PI / 2, legL: 0.05, legR: -0.05, armL: 0.2, armR: -0.2, armLZ: 0.3, armRZ: -0.3, headZ: 0.08 },
  sit: { modelY: -0.08, modelRX: 0, legL: -Math.PI / 2, legR: -Math.PI / 2, armL: -0.26, armR: -0.26, armLZ: 0.16, armRZ: -0.16, headZ: 0 },
  eat: { modelY: -0.08, modelRX: 0, legL: -Math.PI / 2, legR: -Math.PI / 2, armL: -1.82, armR: -1.82, armLZ: 0.34, armRZ: -0.34, headZ: 0 },
};

export function createCatgirl() {
  const root = new THREE.Group();
  root.name = "catgirl";
  const model = new THREE.Group();
  root.add(model);

  const skinMat = toon(SKIN, { emissive: new THREE.Color("#6b4234"), emissiveIntensity: 0.12 });
  const skinShadeMat = toon(SKIN_SHADE);
  const hairMat = toon(HAIR, { emissive: new THREE.Color("#6b5a4a"), emissiveIntensity: 0.16 });
  const hairShadeMat = toon(HAIR_SHADE, { emissive: new THREE.Color("#5a4a3c"), emissiveIntensity: 0.12 });
  const dressMat = toon(DRESS, { emissive: new THREE.Color("#6b6258"), emissiveIntensity: 0.12 });
  const trimMat = toon(TRIM);
  const navyMat = toon(NAVY);
  const goldMat = toon(GOLD, { emissive: new THREE.Color("#a87418"), emissiveIntensity: 0.22 });
  const darkMat = toon(DARK);
  const shoeMat = toon(SHOE);
  const blushMat = new THREE.MeshBasicMaterial({ color: PINK, transparent: true, opacity: 0.5, depthWrite: false });

  function add(mesh, parent = model, outline = false) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    if (outline) addOutline(mesh, "#2b2630", 0.28);
    return mesh;
  }

  // ── 短腿与小皮鞋 ──
  const legs = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.1, 0.34, 0);
    model.add(pivot);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.16, 4, 8), skinMat);
    leg.position.y = -0.12;
    leg.castShadow = true;
    pivot.add(leg);
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.058, 0.15, 9), toon("#fdfbf6"));
    sock.position.y = -0.2;
    sock.castShadow = true;
    pivot.add(sock);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.085, 0.2), shoeMat);
    shoe.position.set(0, -0.29, 0.035);
    shoe.castShadow = true;
    pivot.add(shoe);
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.022, 0.045), toon("#5c3a2e"));
    strap.position.set(0, -0.25, 0.055);
    pivot.add(strap);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 0.02), goldMat);
    buckle.position.set(side * 0.045, -0.25, 0.08);
    pivot.add(buckle);
    legs.push(pivot);
  }

  // ── 短手臂 ──
  const arms = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.21, 0.52, 0);
    model.add(pivot);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.14, 4, 8), skinMat);
    arm.position.y = -0.1;
    arm.castShadow = true;
    pivot.add(arm);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.06, 8), trimMat);
    cuff.position.y = -0.2;
    pivot.add(cuff);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 9, 7), skinMat);
    hand.position.y = -0.25;
    hand.scale.set(1, 0.92, 0.9);
    hand.castShadow = true;
    pivot.add(hand);
    arms.push(pivot);
  }

  // ── 圆滚滚的身体与水手裙 ──
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), dressMat);
  body.position.y = 0.44;
  body.scale.set(1, 1.08, 0.9);
  add(body, model, true);

  const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.3, 14), trimMat);
  skirt.position.y = 0.3;
  add(skirt, model, true);
  // 裙褶
  for (let i = 0; i < 9; i += 1) {
    const angle = (i / 9) * Math.PI * 2;
    const pleat = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.3, 4), dressMat);
    pleat.position.set(Math.cos(angle) * 0.245, 0.3, Math.sin(angle) * 0.245);
    pleat.rotation.z = Math.cos(angle) * 0.18;
    pleat.rotation.x = Math.sin(angle) * 0.18;
    model.add(pleat);
  }
  const skirtTrim = new THREE.Mesh(new THREE.TorusGeometry(0.275, 0.015, 6, 20), dressMat);
  skirtTrim.rotation.x = Math.PI / 2;
  skirtTrim.position.y = 0.155;
  add(skirtTrim);

  // 水手领
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.03, 6, 16), navyMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.58;
  add(collar);
  const collarBack = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.03), navyMat);
  collarBack.position.set(0, 0.53, -0.15);
  collarBack.rotation.x = -0.14;
  add(collarBack);

  // 胸口蝴蝶结与铃铛
  for (const side of [-1, 1]) {
    const ribbon = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.12, 4), toon("#e08fa0"));
    ribbon.position.set(side * 0.06, 0.5, 0.17);
    ribbon.rotation.z = side * 0.5;
    add(ribbon);
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), toon("#d97e91"));
  knot.position.set(0, 0.5, 0.185);
  add(knot);
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.032, 9, 7), goldMat);
  bell.position.set(0, 0.44, 0.19);
  add(bell);

  // 裙摆樱花
  for (let i = 0; i < 4; i += 1) {
    const petal = new THREE.Mesh(new THREE.SphereGeometry(0.038, 6, 5), toon("#f0b8c0"));
    const angle = (i / 4) * Math.PI * 2 + 0.4;
    petal.position.set(Math.cos(angle) * 0.21, 0.33, Math.sin(angle) * 0.21);
    petal.scale.set(1, 0.45, 1);
    add(petal);
  }

  // ── 大头 ──
  const headGroup = new THREE.Group();
  headGroup.position.y = HEAD_Y;
  model.add(headGroup);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.33, 22, 18), skinMat);
  head.scale.set(1, 0.96, 0.93);
  add(head, headGroup, true);

  // 头发：后脑、刘海、鬓发
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.345, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.64),
    hairMat
  );
  hairCap.position.set(0, 0.02, -0.015);
  hairCap.scale.set(1.01, 1, 0.99);
  add(hairCap, headGroup, true);

  const bangs = [];
  for (let i = 0; i < 7; i += 1) {
    const t = (i / 6) * 2 - 1;
    const lock = new THREE.Mesh(new THREE.SphereGeometry(0.095, 9, 8), i % 2 ? hairShadeMat : hairMat);
    lock.position.set(t * 0.2, 0.19 - Math.abs(t) * 0.03, 0.245 - Math.abs(t) * 0.04);
    lock.scale.set(0.6, 0.86, 0.5);
    lock.rotation.z = t * 0.28;
    lock.rotation.x = -0.18;
    add(lock, headGroup);
    bangs.push(lock);
  }
  for (const side of [-1, 1]) {
    const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.18, 4, 8), hairMat);
    lock.position.set(side * 0.295, -0.1, 0.045);
    lock.rotation.z = side * 0.12;
    add(lock, headGroup);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), hairMat);
    tip.position.set(side * 0.305, -0.21, 0.045);
    tip.scale.set(0.85, 1.05, 0.85);
    add(tip, headGroup);
  }

  // 呆毛
  const ahogeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.3, 0.02),
    new THREE.Vector3(0.03, 0.42, 0.0),
    new THREE.Vector3(0.11, 0.46, 0.03),
  ]);
  const ahoge = new THREE.Mesh(new THREE.TubeGeometry(ahogeCurve, 10, 0.014, 5, false), hairMat);
  ahoge.castShadow = true;
  headGroup.add(ahoge);

  // 蓬松双马尾
  const twinTails = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.3, 0.06, -0.14);
    headGroup.add(pivot);
    const tie = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), toon("#e08fa0"));
    tie.position.set(0, 0, 0.01);
    pivot.add(tie);
    const puffs = [
      [side * 0.04, -0.12, 0.0, 0.095],
      [side * 0.08, -0.27, 0.03, 0.11],
      [side * 0.07, -0.42, 0.06, 0.085],
    ];
    for (const [px, py, pz, pr] of puffs) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(pr, 9, 7), hairMat);
      puff.position.set(px, py, pz);
      puff.scale.set(1, 1.18, 1);
      puff.castShadow = true;
      pivot.add(puff);
    }
    const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), toon("#fff9ef"));
    tailTip.position.set(side * 0.075, -0.55, 0.08);
    tailTip.scale.set(1, 1.2, 1);
    pivot.add(tailTip);
    twinTails.push({ pivot, side });
  }

  // 猫耳
  const ears = [];
  for (const side of [-1, 1]) {
    const earGroup = new THREE.Group();
    earGroup.position.set(side * 0.185, 0.3, -0.01);
    earGroup.rotation.z = side * 0.26;
    headGroup.add(earGroup);
    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.3, 5), hairMat);
    outer.position.y = 0.13;
    outer.castShadow = true;
    earGroup.add(outer);
    addOutline(outer, "#2b2630", 0.26);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.16, 5), toon(PINK));
    inner.position.set(0, 0.1, 0.035);
    earGroup.add(inner);
    const fluff = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 5), toon("#fff9ef"));
    fluff.position.set(side * -0.04, 0.04, 0.03);
    earGroup.add(fluff);
    ears.push(earGroup);
  }

  // 眼睛：大而圆
  const eyeGroups = [];
  for (const side of [-1, 1]) {
    const eye = new THREE.Group();
    eye.position.set(side * 0.128, 0.005, 0.285);
    headGroup.add(eye);
    const socket = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), toon("#fffdf8"));
    socket.scale.set(1, 1.28, 0.32);
    eye.add(socket);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), goldMat);
    iris.scale.set(1, 1.16, 0.3);
    iris.position.z = 0.026;
    eye.add(iris);
    const irisShade = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), toon("#d99a3a"));
    irisShade.scale.set(1, 0.7, 0.25);
    irisShade.position.set(0, -0.022, 0.043);
    eye.add(irisShade);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.024, 9, 7), darkMat);
    pupil.scale.set(1, 1.35, 0.35);
    pupil.position.z = 0.055;
    eye.add(pupil);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 5), new THREE.MeshBasicMaterial({ color: "#ffffff" }));
    glint.position.set(side * 0.015, 0.022, 0.067);
    eye.add(glint);
    const glint2 = new THREE.Mesh(new THREE.SphereGeometry(0.007, 5, 4), new THREE.MeshBasicMaterial({ color: "#ffffff" }));
    glint2.position.set(side * -0.019, -0.016, 0.069);
    eye.add(glint2);
    const lash = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.018, 0.018), darkMat);
    lash.position.set(0, 0.088, 0.018);
    lash.rotation.z = side * -0.08;
    eye.add(lash);
    const lashTip = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.016, 0.016), darkMat);
    lashTip.position.set(side * 0.074, 0.075, 0.02);
    lashTip.rotation.z = side * 0.5;
    eye.add(lashTip);
    eyeGroups.push(eye);
  }
  const brows = [];
  for (const side of [-1, 1]) {
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.013, 0.012), hairShadeMat);
    brow.position.set(side * 0.13, 0.125, 0.3);
    brow.rotation.z = side * 0.12;
    headGroup.add(brow);
    brows.push(brow);
  }

  // 猫嘴 ω
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, -0.105, 0.31);
  headGroup.add(mouthGroup);
  for (const side of [-1, 1]) {
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(0.022, 0.0065, 4, 10, Math.PI),
      toon("#a34a52")
    );
    arc.position.x = side * 0.021;
    arc.rotation.z = side > 0 ? Math.PI : 0;
    mouthGroup.add(arc);
  }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.018, 4), toon("#e79aa2"));
  nose.position.set(0, -0.055, 0.315);
  nose.rotation.x = Math.PI;
  headGroup.add(nose);

  const blushes = [];
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.CircleGeometry(0.055, 12), blushMat);
    cheek.position.set(side * 0.19, -0.045, 0.27);
    cheek.rotation.y = side * 0.32;
    headGroup.add(cheek);
    blushes.push(cheek);
  }

  // 樱花发夹
  for (const side of [-1, 1]) {
    const clip = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 5), toon("#f2a6b8"));
    clip.position.set(side * 0.25, 0.16, 0.2);
    clip.scale.set(1, 0.45, 0.6);
    headGroup.add(clip);
  }

  // ── 蓬松猫尾 ──
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.38, -0.14);
  model.add(tailPivot);
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.16, -0.16),
    new THREE.Vector3(0, 0.34, -0.34),
    new THREE.Vector3(0, 0.5, -0.42),
  ]);
  const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 18, 0.062, 7, false), hairMat);
  tail.castShadow = true;
  tailPivot.add(tail);
  for (let i = 0; i < 4; i += 1) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.075 - i * 0.006, 8, 6), hairMat);
    puff.position.set(0, 0.08 + i * 0.13, -0.08 - i * 0.11);
    tailPivot.add(puff);
  }
  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), toon("#fff9ef"));
  tailTip.position.set(0, 0.52, -0.44);
  tailPivot.add(tailTip);

  // ── 睡觉的小毯子、Zzz 和吃饭的小碗 ──
  const blanket = new THREE.Group();
  const blanketMesh = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.12, 0.74), toon("#f3c8cf"));
  blanketMesh.position.set(0, 0.34, 0.03);
  blanketMesh.castShadow = false;
  blanket.add(blanketMesh);
  const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.07, 0.24), toon("#fbf7ef"));
  pillow.position.set(0, 0.8, -0.08);
  pillow.castShadow = false;
  blanket.add(pillow);
  blanket.visible = false;
  model.add(blanket);

  const zzzCanvas = document.createElement("canvas");
  zzzCanvas.width = 128;
  zzzCanvas.height = 64;
  {
    const ctx = zzzCanvas.getContext("2d");
    ctx.clearRect(0, 0, 128, 64);
    ctx.fillStyle = "rgba(255, 248, 240, 0.96)";
    ctx.font = "700 46px 'Segoe UI', 'Microsoft YaHei', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Zzz", 64, 34);
  }
  const zzzTexture = new THREE.CanvasTexture(zzzCanvas);
  zzzTexture.colorSpace = THREE.SRGBColorSpace;
  const zzz = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: zzzTexture, transparent: true, opacity: 0.9, depthWrite: false })
  );
  zzz.position.set(0.46, 1.02, 0.05);
  zzz.scale.set(0.5, 0.25, 1);
  zzz.visible = false;
  root.add(zzz);

  const bowl = new THREE.Group();
  const bowlMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.08, 0.09, 12), toon("#f4ecdd"));
  bowl.add(bowlMesh);
  const rice = new THREE.Mesh(new THREE.SphereGeometry(0.088, 8, 6), toon("#fffdf8"));
  rice.position.y = 0.045;
  rice.scale.set(1, 0.42, 1);
  bowl.add(rice);
  for (const side of [-1, 1]) {
    const stick = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.28), toon("#a87d55"));
    stick.position.set(side * 0.026, 0.105, 0.03);
    stick.rotation.x = -0.24;
    bowl.add(stick);
  }
  bowl.position.set(0, 0.5, 0.31);
  bowl.visible = false;
  model.add(bowl);

  // ── 下雨时的小伞 ──
  const umbrella = new THREE.Group();
  const poleMat = toon("#6f5a50");
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.9, 6), poleMat);
  pole.position.y = 0.78;
  umbrella.add(pole);
  const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.24, 12), trimMat);
  canopy.position.y = 1.3;
  canopy.castShadow = true;
  umbrella.add(canopy);
  const canopyTop = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.24, 12), toon("#fdfbf6"));
  canopyTop.position.y = 1.31;
  canopyTop.scale.set(0.92, 0.9, 0.92);
  umbrella.add(canopyTop);
  const canopyRim = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.014, 5, 18), toon("#fdfbf6"));
  canopyRim.rotation.x = Math.PI / 2;
  canopyRim.position.y = 1.19;
  umbrella.add(canopyRim);
  const canopyTip = new THREE.Mesh(new THREE.SphereGeometry(0.035, 7, 5), goldMat);
  canopyTip.position.y = 1.45;
  umbrella.add(canopyTip);
  umbrella.position.set(0.24, 0, 0.05);
  umbrella.rotation.z = -0.1;
  umbrella.visible = false;
  model.add(umbrella);

  // ── 打工时的围裙 ──
  const apron = new THREE.Group();
  const apronMat = toon("#fdf6ea");
  const bib = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.012), apronMat);
  bib.position.set(0, 0.47, 0.178);
  bib.rotation.x = -0.05;
  apron.add(bib);
  const apronSkirt = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.012), apronMat);
  apronSkirt.position.set(0, 0.28, 0.19);
  apron.add(apronSkirt);
  for (const side of [-1, 1]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.2, 0.01), apronMat);
    strap.position.set(side * 0.08, 0.6, 0.16);
    strap.rotation.z = side * 0.16;
    apron.add(strap);
  }
  const apronPocket = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.08, 0.012), trimMat);
  apronPocket.position.set(0, 0.32, 0.198);
  apron.add(apronPocket);
  apron.visible = false;
  model.add(apron);

  // ── 运动状态 ──
  let sleeping = false;
  let eating = false;
  let umbrellaOn = false;
  let working = false;
  let swinging = false;
  const rig = { ...POSES.stand };
  let desiredPose = "stand";
  let currentPose = "stand";
  let moving = false;
  let moveStart = 0;
  let moveDuration = 0;
  let fromX = 0;
  let fromZ = 0;
  let toX = 0;
  let toZ = 0;
  let moveResolve = null;
  let yawTarget = 0;
  let groundY = 0;
  let platformY = null;
  let phase = 0;
  let blinkTimer = 2.4;
  let blinkLeft = 0;
  let baseExpression = "neutral";
  let reactionExpression = "";
  let reactionLeft = 0;
  let tailSpeed = 2.4;
  let baseTailSpeed = 2.4;
  let waveLeft = 0;
  let lookAt = null;
  let lookTimer = 0;

  const expressions = {
    neutral: { eye: 1, blush: 0.5, mouthY: 1, brow: 0 },
    happy: { eye: 0.5, blush: 0.72, mouthY: 1.35, brow: -0.14 },
    surprised: { eye: 1.2, blush: 0.34, mouthY: 1.8, brow: 0.2 },
    annoyed: { eye: 0.68, blush: 0.4, mouthY: 0.85, brow: 0.3 },
    shy: { eye: 0.76, blush: 1.0, mouthY: 0.9, brow: -0.05 },
    sleepy: { eye: 0.28, blush: 0.44, mouthY: 0.8, brow: 0.12 },
  };

  function applyRig(target) {
    Object.assign(rig, target);
  }

  function setPose(name, options = {}) {
    if (!POSES[name]) return;
    desiredPose = name;
    if (name === "lie" || name === "sit" || name === "eat") yawTarget = 0;
    if (options.instant) {
      currentPose = name;
      applyRig(POSES[name]);
    }
  }

  function setExpression(name) {
    if (expressions[name]) baseExpression = name;
  }

  function setSleeping(value) {
    sleeping = Boolean(value);
    if (sleeping) {
      eating = false;
      swinging = false;
      desiredPose = "lie";
    }
    blanket.visible = sleeping;
    zzz.visible = sleeping;
  }

  function setEating(value) {
    eating = Boolean(value);
    if (eating) {
      sleeping = false;
      swinging = false;
      desiredPose = "eat";
    }
    bowl.visible = eating;
    blanket.visible = false;
    zzz.visible = false;
  }

  function setSwinging(value) {
    swinging = Boolean(value);
    if (!swinging) model.position.z = 0;
  }

  function setUmbrella(value) {
    umbrellaOn = Boolean(value);
    umbrella.visible = umbrellaOn;
  }

  function setWorking(value) {
    working = Boolean(value);
    apron.visible = working;
  }

  function react(type) {
    const map = {
      pet: ["happy", 1.7],
      tease: ["annoyed", 1.3],
      feed: ["happy", 1.7],
      hug: ["shy", 2.0],
      flower: ["happy", 1.8],
      chat: ["neutral", 1.0],
      sleepy: ["sleepy", 2.0],
    };
    const item = map[type] || ["happy", 1.2];
    reactionExpression = item[0];
    reactionLeft = item[1];
    tailSpeed = type === "pet" || type === "feed" || type === "hug" ? 7.5 : 5;
  }

  function setGroundY(y, instant = false) {
    groundY = Number(y) || 0;
    if (instant) root.position.y = groundY;
  }

  function setPlatform(y) {
    platformY = y === null || y === undefined ? null : Number(y);
  }

  function moveTo(x, z, ms = 1600) {
    const dx = Number(x) - root.position.x;
    const dz = Number(z) - root.position.z;
    const distance = Math.hypot(dx, dz);
    if (distance < 0.04 || ms <= 0) {
      root.position.x = Number(x);
      root.position.z = Number(z);
      return Promise.resolve();
    }
    if (moveResolve) {
      const previous = moveResolve;
      moveResolve = null;
      previous();
    }
    moving = true;
    moveStart = performance.now();
    moveDuration = ms / 1000;
    fromX = root.position.x;
    fromZ = root.position.z;
    toX = Number(x);
    toZ = Number(z);
    yawTarget = Math.atan2(dx, dz);
    return new Promise((resolve) => {
      moveResolve = resolve;
    });
  }

  function teleport(x, z, y = 0.12) {
    if (moveResolve) {
      const resolve = moveResolve;
      moveResolve = null;
      resolve();
    }
    moving = false;
    root.position.set(x, y, z);
    groundY = y;
  }

  function faceTo(x, z) {
    yawTarget = Math.atan2(x - root.position.x, z - root.position.z);
  }

  function setYaw(yaw) {
    yawTarget = yaw;
    root.rotation.y = yaw;
  }

  function wave(seconds = 1.4) {
    waveLeft = seconds;
    react("happy");
  }

  function setLookAt(x, z, seconds = 3) {
    lookAt = { x, z };
    lookTimer = seconds;
  }

  function update(dt) {
    const step = Math.min(dt, 0.05);
    phase += step;
    blinkTimer -= step;
    if (blinkLeft > 0) blinkLeft -= step;
    if (blinkTimer <= 0) {
      blinkLeft = 0.11;
      blinkTimer = 2.6 + Math.random() * 3.4;
    }
    if (reactionLeft > 0) {
      reactionLeft -= step;
      if (reactionLeft <= 0) {
        reactionExpression = "";
        tailSpeed = baseTailSpeed;
      }
    }
    if (waveLeft > 0) waveLeft -= step;
    if (lookTimer > 0) lookTimer -= step;

    // 朝向
    if (lookAt && lookTimer > 0 && !moving) {
      yawTarget = Math.atan2(lookAt.x - root.position.x, lookAt.z - root.position.z);
    }
    let delta = yawTarget - root.rotation.y;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    root.rotation.y += delta * (1 - Math.exp(-9 * step));

    // 位移
    if (moving) {
      const t = Math.min(1, (performance.now() - moveStart) / (moveDuration * 1000));
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      root.position.x = fromX + (toX - fromX) * ease;
      root.position.z = fromZ + (toZ - fromZ) * ease;
      if (t >= 1) {
        moving = false;
        root.position.x = toX;
        root.position.z = toZ;
        if (desiredPose === "lie" || desiredPose === "sit" || desiredPose === "eat") yawTarget = 0;
        const resolve = moveResolve;
        moveResolve = null;
        if (resolve) resolve();
      }
    }
    const targetY = platformY === null ? groundY : platformY;
    root.position.y += (targetY - root.position.y) * Math.min(1, step * 10);

    const blend = 1 - Math.exp(-11 * step);
    if (moving) {
      const swing = Math.sin(phase * 9) * 0.6;
      rig.legL += (swing - rig.legL) * blend;
      rig.legR += (-swing - rig.legR) * blend;
      rig.armL += (-swing * 0.7 - rig.armL) * blend;
      rig.armR += (swing * 0.7 - rig.armR) * blend;
      rig.armLZ += (0.18 - rig.armLZ) * blend;
      rig.armRZ += (-0.18 - rig.armRZ) * blend;
      rig.modelY += (Math.abs(Math.sin(phase * 9)) * 0.035 - rig.modelY) * blend;
      rig.modelRX += (0 - rig.modelRX) * blend;
      rig.headZ += (0 - rig.headZ) * blend;
      currentPose = "walk";
    } else {
      const target = POSES[desiredPose] || POSES.stand;
      rig.modelY += (target.modelY - rig.modelY) * blend;
      rig.modelRX += (target.modelRX - rig.modelRX) * blend;
      rig.legL += (target.legL - rig.legL) * blend;
      rig.legR += (target.legR - rig.legR) * blend;
      rig.armL += (target.armL - rig.armL) * blend;
      rig.armR += (target.armR - rig.armR) * blend;
      rig.armLZ += (target.armLZ - rig.armLZ) * blend;
      rig.armRZ += (target.armRZ - rig.armRZ) * blend;
      rig.headZ += (target.headZ - rig.headZ) * blend;
      currentPose = desiredPose;
    }

    model.position.y = rig.modelY;
    model.rotation.x = rig.modelRX;
    legs[0].rotation.x = rig.legL;
    legs[1].rotation.x = rig.legR;
    arms[0].rotation.x = rig.armL;
    arms[1].rotation.x = rig.armR;
    arms[0].rotation.z = rig.armLZ;
    arms[1].rotation.z = rig.armRZ;

    // 荡秋千：身体前后摆，腿跟着踢
    if (swinging) {
      const sway = Math.sin(phase * 2.1);
      model.position.z = sway * 0.22;
      model.position.y += Math.abs(sway) * 0.035;
      model.rotation.x = rig.modelRX + sway * 0.07;
      legs[0].rotation.x += sway * 0.16;
      legs[1].rotation.x -= sway * 0.16;
    } else {
      model.position.z += (0 - model.position.z) * blend;
    }

    // 挥手覆盖右臂
    if (waveLeft > 0) {
      arms[1].rotation.z += (-2.5 - arms[1].rotation.z) * Math.min(1, step * 12);
      arms[1].rotation.x += (-0.2 - arms[1].rotation.x) * Math.min(1, step * 12);
    }

    // 吃饭：小碗端在胸前，手臂交替把饭送向嘴边
    if (eating) {
      const bite = (Math.sin(phase * 2.8) + 1) / 2;
      arms[1].rotation.x = -1.05 - bite * 0.75;
      arms[1].rotation.z = -0.32;
      arms[0].rotation.x = -0.78;
      arms[0].rotation.z = 0.32;
      headGroup.rotation.x += ((0.08 + bite * 0.06) - headGroup.rotation.x) * Math.min(1, step * 8);
      mouthGroup.scale.y = 0.85 + bite * 0.35;
      bowl.position.y = 0.5 + bite * 0.015;
    }

    // 睡觉：闭眼、呼吸放慢、尾巴蜷起来
    if (sleeping) {
      arms[0].rotation.x = 0.12;
      arms[1].rotation.x = 0.12;
      arms[0].rotation.z = 0.22;
      arms[1].rotation.z = -0.22;
      mouthGroup.scale.y = 0.75;
      zzz.position.set(0.45, 0.85 + Math.sin(phase * 1.4) * 0.06, -0.68);
      zzz.material.opacity = 0.5 + Math.sin(phase * 1.4) * 0.22;
      tailSpeed = 1.1;
    } else if (eating) {
      tailSpeed = 3.2;
    }

    const tilt = rig.headZ + Math.sin(phase * 1.4) * 0.02;
    headGroup.position.y = HEAD_Y + Math.sin(phase * 1.8) * 0.008;
    headGroup.rotation.z += (tilt - headGroup.rotation.z) * blend;
    headGroup.rotation.x += ((reactionExpression === "shy" ? -0.08 : 0) - headGroup.rotation.x) * blend;
    ears[0].rotation.z = 0.22 + Math.sin(phase * 1.7) * 0.045;
    ears[1].rotation.z = -0.22 - Math.sin(phase * 1.7 + 0.6) * 0.045;
    for (const { pivot, side } of twinTails) {
      pivot.rotation.z = side * 0.1 + Math.sin(phase * 1.6 + side) * 0.075;
      pivot.rotation.x = Math.sin(phase * 1.2 + side * 0.8) * 0.06;
    }
    tailPivot.rotation.y = Math.sin(phase * tailSpeed) * 0.22;
    tailPivot.rotation.z = 0.08 + Math.sin(phase * (tailSpeed * 0.65)) * 0.09;

    // 表情
    const expressionName = sleeping
      ? "sleepy"
      : reactionLeft > 0 && reactionExpression
        ? reactionExpression
        : baseExpression;
    const targetExpression = expressions[expressionName] || expressions.neutral;
    const eyeScale = sleeping ? 0.06 : targetExpression.eye * (blinkLeft > 0 ? 0.08 : 1);
    for (const eye of eyeGroups) eye.scale.y += (eyeScale - eye.scale.y) * blend;
    mouthGroup.scale.y += (targetExpression.mouthY - mouthGroup.scale.y) * blend;
    blushMat.opacity += (targetExpression.blush - blushMat.opacity) * (1 - Math.exp(-8 * step));
    brows[0].rotation.z = -0.12 - targetExpression.brow;
    brows[1].rotation.z = 0.12 + targetExpression.brow;

    body.scale.y = sleeping
      ? 1.08 + Math.sin(phase * 0.9) * 0.014
      : 1.08 + Math.sin(phase * 1.8) * 0.008;
  }

  root.setPose = setPose;
  root.setExpression = setExpression;
  root.setSleeping = setSleeping;
  root.setEating = setEating;
  root.setUmbrella = setUmbrella;
  root.setWorking = setWorking;
  root.setSwinging = setSwinging;
  root.react = react;
  root.moveTo = moveTo;
  root.teleport = teleport;
  root.faceTo = faceTo;
  root.setYaw = setYaw;
  root.wave = wave;
  root.setLookAt = setLookAt;
  root.setGroundY = setGroundY;
  root.setPlatform = setPlatform;
  root.update = update;
  root.getPose = () => (moving ? "walk" : currentPose);
  root.isMoving = () => moving;
  root.model = model;
  root.eyeHeight = EYE_HEIGHT;
  root.userData.label = "小猫娘";
  root.userData.kind = "catgirl";

  applyRig(POSES.stand);
  return root;
}

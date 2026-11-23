import * as THREE from "three";

const SKIN = "#f6d9c7";
const HAIR = "#f2f0ea";
const HAIR_SHADE = "#dcd8ce";
const DRESS = "#f8f6f2";
const NAVY = "#33415c";
const RED = "#c94f4f";
const GOLD = "#f2c14e";
const DARK = "#3a2a2a";
const PINK = "#f0b8c0";

const POSES = {
  stand: {
    modelY: 0,
    modelRX: 0,
    legL: 0,
    legR: 0,
    armL: 0,
    armR: 0,
    armLZ: 0.1,
    armRZ: -0.1,
    headZ: 0,
  },
  lie: {
    modelY: 0.1,
    modelRX: -Math.PI / 2,
    legL: 0.06,
    legR: -0.06,
    armL: 0.18,
    armR: -0.18,
    armLZ: 0.25,
    armRZ: -0.25,
    headZ: 0.08,
  },
  sit: {
    modelY: -0.22,
    modelRX: 0,
    legL: -Math.PI / 2,
    legR: -Math.PI / 2,
    armL: -0.3,
    armR: -0.3,
    armLZ: 0.14,
    armRZ: -0.14,
    headZ: 0,
  },
  eat: {
    modelY: -0.22,
    modelRX: 0,
    legL: -Math.PI / 2,
    legR: -Math.PI / 2,
    armL: -1.95,
    armR: -1.95,
    armLZ: 0.34,
    armRZ: -0.34,
    headZ: 0,
  },
  walk: {
    modelY: 0,
    modelRX: 0,
    legL: 0,
    legR: 0,
    armL: 0,
    armR: 0,
    armLZ: 0.1,
    armRZ: -0.1,
    headZ: 0,
  },
  picked: {
    modelY: 0.02,
    modelRX: 0.08,
    legL: -0.42,
    legR: 0.36,
    armL: -2.2,
    armR: -2.2,
    armLZ: 0.5,
    armRZ: -0.5,
    headZ: -0.05,
  },
};

function material(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.72,
    metalness: 0.02,
    flatShading: true,
    ...opts,
  });
}

export function createAvatar() {
  const root = new THREE.Group();
  root.name = "her";
  const model = new THREE.Group();
  root.add(model);

  const skinMat = material(SKIN);
  const hairMat = material(HAIR, { roughness: 0.86 });
  const hairShadeMat = material(HAIR_SHADE, { roughness: 0.9 });
  const dressMat = material(DRESS, { roughness: 0.9 });
  const navyMat = material(NAVY, { roughness: 0.8 });
  const redMat = material(RED, { roughness: 0.75 });
  const darkMat = material(DARK);
  const goldMat = material(GOLD, {
    emissive: new THREE.Color("#a87418"),
    emissiveIntensity: 0.22,
    roughness: 0.38,
  });
  const blushMat = new THREE.MeshBasicMaterial({
    color: PINK,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });

  function add(mesh, parent = model) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // 双腿：白袜 + 小皮鞋
  const legGeometry = new THREE.CylinderGeometry(0.052, 0.047, 0.56, 7);
  const sockGeometry = new THREE.CylinderGeometry(0.058, 0.052, 0.3, 7);
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.12, 0.68, 0);
  model.add(leftLeg);
  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.12, 0.68, 0);
  model.add(rightLeg);
  for (const leg of [leftLeg, rightLeg]) {
    const mesh = new THREE.Mesh(legGeometry, skinMat);
    mesh.position.y = -0.28;
    mesh.castShadow = true;
    leg.add(mesh);
    const sock = new THREE.Mesh(sockGeometry, dressMat);
    sock.position.y = -0.4;
    sock.castShadow = true;
    leg.add(sock);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.21), material("#6b4a3a"));
    shoe.position.set(0, -0.59, 0.05);
    shoe.castShadow = true;
    leg.add(shoe);
  }

  // 手臂
  const armGeometry = new THREE.CylinderGeometry(0.045, 0.04, 0.48, 7);
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.26, 1.13, 0);
  model.add(leftArm);
  const rightArm = new THREE.Group();
  rightArm.position.set(0.26, 1.13, 0);
  model.add(rightArm);
  for (const arm of [leftArm, rightArm]) {
    const mesh = new THREE.Mesh(armGeometry, skinMat);
    mesh.position.y = -0.24;
    mesh.castShadow = true;
    arm.add(mesh);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.052, 7, 6), skinMat);
    hand.position.y = -0.5;
    hand.castShadow = true;
    arm.add(hand);
  }

  // 身体、水手裙
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.3, 4, 10), dressMat);
  body.position.y = 0.94;
  add(body);
  const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.34, 10), navyMat);
  skirt.position.y = 0.7;
  add(skirt);
  const skirtTrim = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.022, 6, 14), dressMat);
  skirtTrim.rotation.x = Math.PI / 2;
  skirtTrim.position.y = 0.55;
  add(skirtTrim);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 6, 14), navyMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.18;
  add(collar);
  const ribbonL = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.12, 4), redMat);
  ribbonL.position.set(-0.07, 1.08, 0.17);
  ribbonL.rotation.z = 0.4;
  add(ribbonL);
  const ribbonR = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.12, 4), redMat);
  ribbonR.position.set(0.07, 1.08, 0.17);
  ribbonR.rotation.z = -0.4;
  add(ribbonR);

  // 头部组
  const headGroup = new THREE.Group();
  headGroup.position.y = 1.43;
  model.add(headGroup);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 16, 12), skinMat);
  add(head, headGroup);

  // 白发：顶部、刘海、侧发、双马尾
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.245, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.66),
    hairMat
  );
  hairCap.position.y = 0.015;
  add(hairCap, headGroup);
  const bangs = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), hairMat);
  bangs.scale.set(1.65, 0.52, 0.7);
  bangs.position.set(0, 0.14, 0.16);
  add(bangs, headGroup);
  for (const side of [-1, 1]) {
    const lock = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.03, 0.38, 6),
      hairMat
    );
    lock.position.set(side * 0.21, -0.13, 0.03);
    lock.rotation.z = side * 0.08;
    add(lock, headGroup);
  }

  const twinTails = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.225, -0.02, -0.03);
    headGroup.add(pivot);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(side * 0.06, -0.28, 0.02),
      new THREE.Vector3(side * 0.1, -0.55, 0.1),
      new THREE.Vector3(side * 0.06, -0.78, 0.18),
    ]);
    const tail = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 16, 0.062, 6, false),
      hairMat
    );
    tail.castShadow = true;
    pivot.add(tail);
    const tie = new THREE.Mesh(new THREE.SphereGeometry(0.07, 7, 6), redMat);
    tie.position.set(0, 0.03, 0.02);
    pivot.add(tie);
    twinTails.push({ pivot, side });
  }

  // 猫耳
  const ears = [];
  for (const side of [-1, 1]) {
    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.2, 4), hairMat);
    outer.position.set(side * 0.12, 0.25, 0);
    outer.rotation.z = side * 0.2;
    add(outer, headGroup);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.12, 4), material(PINK));
    inner.position.set(side * 0.12, 0.24, 0.035);
    inner.rotation.z = side * 0.2;
    add(inner, headGroup);
    ears.push(outer);
  }

  // 金色大眼睛
  const eyeGroups = [];
  for (const side of [-1, 1]) {
    const eye = new THREE.Group();
    eye.position.set(side * 0.085, 0.01, 0.205);
    headGroup.add(eye);
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), material("#fffdf8"));
    sclera.scale.set(1, 1.25, 0.35);
    eye.add(sclera);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), goldMat);
    iris.scale.set(1, 1.15, 0.3);
    iris.position.z = 0.035;
    eye.add(iris);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), darkMat);
    pupil.scale.set(1, 1.35, 0.4);
    pupil.position.z = 0.06;
    eye.add(pupil);
    const glint = new THREE.Mesh(
      new THREE.SphereGeometry(0.009, 5, 4),
      material("#ffffff", { emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.8 })
    );
    glint.position.set(side * 0.012, 0.018, 0.07);
    eye.add(glint);
    const lash = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.012, 0.012), darkMat);
    lash.position.set(0, 0.075, 0.02);
    eye.add(lash);
    eyeGroups.push(eye);
  }
  const brows = [];
  for (const side of [-1, 1]) {
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.012, 0.01), darkMat);
    brow.position.set(side * 0.085, 0.13, 0.215);
    headGroup.add(brow);
    brows.push(brow);
  }
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.015, 0.01), material("#a34a52"));
  mouth.position.set(0, -0.1, 0.225);
  headGroup.add(mouth);
  const blush = [];
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.CircleGeometry(0.04, 10), blushMat);
    cheek.position.set(side * 0.135, -0.045, 0.205);
    cheek.rotation.y = side * 0.18;
    headGroup.add(cheek);
    blush.push(cheek);
  }

  // 尾巴
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.78, -0.14);
  model.add(tailPivot);
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.2, -0.2),
    new THREE.Vector3(0, 0.36, -0.45),
    new THREE.Vector3(0, 0.28, -0.68),
  ]);
  const tail = new THREE.Mesh(
    new THREE.TubeGeometry(tailCurve, 18, 0.05, 6, false),
    hairMat
  );
  tail.castShadow = true;
  tailPivot.add(tail);
  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.07, 7, 6), material("#fff9ef"));
  tailTip.position.set(0, 0.28, -0.7);
  tailPivot.add(tailTip);

  const rig = {
    modelY: 0,
    modelRX: 0,
    legL: 0,
    legR: 0,
    armL: 0,
    armR: 0,
    armLZ: 0.1,
    armRZ: -0.1,
    headZ: 0,
  };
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
  let heightAnim = null;
  let pickLift = 0;
  let picked = false;
  let phase = 0;
  let blinkTimer = 3;
  let blinkLeft = 0;
  let baseExpression = "neutral";
  let reactionExpression = "";
  let reactionLeft = 0;
  let tailSpeed = 2;
  let baseTailSpeed = 2;

  const expressions = {
    neutral: { eye: 1, blush: 0.45, mouthX: 1, mouthY: 1, brow: 0 },
    happy: { eye: 0.55, blush: 0.65, mouthX: 1.35, mouthY: 1.2, brow: -0.12 },
    surprised: { eye: 1.18, blush: 0.3, mouthX: 0.8, mouthY: 1.9, brow: 0.18 },
    annoyed: { eye: 0.72, blush: 0.35, mouthX: 0.8, mouthY: 0.9, brow: 0.28 },
    shy: { eye: 0.78, blush: 1.0, mouthX: 0.9, mouthY: 0.9, brow: -0.05 },
  };

  function applyRig(target) {
    rig.modelY = target.modelY;
    rig.modelRX = target.modelRX;
    rig.legL = target.legL;
    rig.legR = target.legR;
    rig.armL = target.armL;
    rig.armR = target.armR;
    rig.armLZ = target.armLZ;
    rig.armRZ = target.armRZ;
    rig.headZ = target.headZ;
  }

  function setPose(name, options = {}) {
    if (!POSES[name]) return;
    desiredPose = name;
    if (name === "lie" || name === "sit" || name === "eat") {
      yawTarget = 0;
    }
    if (options.instant) {
      currentPose = name;
      applyRig(POSES[name]);
    }
  }

  function setExpression(name) {
    if (expressions[name]) {
      baseExpression = name;
    }
  }

  function react(type) {
    const map = {
      pet: ["happy", 1.6],
      tease: ["annoyed", 1.3],
      pickup: ["surprised", 1.4],
      putdown: ["happy", 1.0],
      feed: ["happy", 1.6],
      hug: ["shy", 1.8],
    };
    const item = map[type] || ["happy", 1.0];
    reactionExpression = item[0];
    reactionLeft = item[1];
    tailSpeed = type === "pet" || type === "feed" ? 7 : 5;
  }

  function setPickedUp(on) {
    picked = Boolean(on);
    if (picked) {
      if (moving) {
        moving = false;
        const resolve = moveResolve;
        moveResolve = null;
        if (resolve) resolve();
      }
      setPose("picked");
      reactionExpression = "surprised";
      reactionLeft = 1.2;
    } else if (desiredPose === "picked") {
      setPose("stand");
    }
  }

  function setHeight(y, ms = 600, instant = false) {
    const target = Number(y) || 0;
    if (instant || ms <= 0) {
      groundY = target;
      heightAnim = null;
      return;
    }
    heightAnim = {
      from: groundY,
      to: target,
      elapsed: 0,
      duration: ms / 1000,
    };
  }

  function moveTo(x, z, ms = 1500) {
    const dx = Number(x) - root.position.x;
    const dz = Number(z) - root.position.z;
    const distance = Math.hypot(dx, dz);
    if (distance < 0.035 || ms <= 0) {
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

  function update(dt) {
    const step = Math.min(dt, 0.05);
    phase += step;
    blinkTimer -= step;
    if (blinkLeft > 0) blinkLeft -= step;
    if (blinkTimer <= 0) {
      blinkLeft = 0.12;
      blinkTimer = 2.8 + Math.random() * 3.2;
    }
    if (reactionLeft > 0) {
      reactionLeft -= step;
      if (reactionLeft <= 0) {
        reactionExpression = "";
        tailSpeed = baseTailSpeed;
      }
    }

    // 朝向
    let delta = yawTarget - root.rotation.y;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    root.rotation.y += delta * (1 - Math.exp(-9 * step));

    // 高度
    if (heightAnim) {
      heightAnim.elapsed += step;
      const t = Math.min(1, heightAnim.elapsed / heightAnim.duration);
      const ease = t * t * (3 - 2 * t);
      groundY = heightAnim.from + (heightAnim.to - heightAnim.from) * ease;
      if (t >= 1) heightAnim = null;
    }
    const targetLift = picked ? 1.08 : 0;
    pickLift += (targetLift - pickLift) * (1 - Math.exp(-8 * step));
    root.position.y = groundY + pickLift;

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
        if (desiredPose === "lie" || desiredPose === "sit" || desiredPose === "eat") {
          yawTarget = 0;
        }
        const resolve = moveResolve;
        moveResolve = null;
        if (resolve) resolve();
      }
    }

    const blend = 1 - Math.exp(-11 * step);
    if (moving || desiredPose === "walk") {
      const swing = Math.sin(phase * 6) * 0.5;
      rig.legL += (swing - rig.legL) * blend;
      rig.legR += (-swing - rig.legR) * blend;
      rig.armL += (-swing * 0.72 - rig.armL) * blend;
      rig.armR += (swing * 0.72 - rig.armR) * blend;
      rig.armLZ += (0.1 - rig.armLZ) * blend;
      rig.armRZ += (-0.1 - rig.armRZ) * blend;
      rig.modelY += (0 - rig.modelY) * blend;
      rig.modelRX += (0 - rig.modelRX) * blend;
      rig.headZ += (0 - rig.headZ) * blend;
      currentPose = "walk";
    } else {
      const target = POSES[desiredPose];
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
    leftLeg.rotation.x = rig.legL;
    rightLeg.rotation.x = rig.legR;
    leftArm.rotation.x = rig.armL;
    rightArm.rotation.x = rig.armR;
    leftArm.rotation.z = rig.armLZ;
    rightArm.rotation.z = rig.armRZ;

    // 头部、耳朵、尾巴、双马尾
    const tilt = rig.headZ + Math.sin(phase * 1.4) * 0.015;
    headGroup.position.y = 1.43 + Math.sin(phase * 1.8) * 0.006;
    headGroup.rotation.z += (tilt - headGroup.rotation.z) * blend;
    headGroup.rotation.x +=
      ((reactionExpression === "shy" ? -0.08 : 0) - headGroup.rotation.x) * blend;
    ears[0].rotation.z = 0.2 + Math.sin(phase * 1.7) * 0.03;
    ears[1].rotation.z = -0.2 - Math.sin(phase * 1.7 + 0.6) * 0.03;
    for (const { pivot, side } of twinTails) {
      pivot.rotation.z = side * 0.08 + Math.sin(phase * 1.5 + side) * 0.05;
      pivot.rotation.x = Math.sin(phase * 1.1 + side * 0.8) * 0.035;
    }
    tailPivot.rotation.y = Math.sin(phase * tailSpeed) * (picked ? 0.24 : 0.16);
    tailPivot.rotation.z = 0.05 + Math.sin(phase * (tailSpeed * 0.65)) * 0.06;

    // 表情
    const expressionName =
      reactionLeft > 0 && reactionExpression ? reactionExpression : baseExpression;
    const targetExpression = expressions[expressionName] || expressions.neutral;
    const eyeScale = targetExpression.eye * (blinkLeft > 0 ? 0.12 : 1);
    for (const eye of eyeGroups) {
      eye.scale.y += (eyeScale - eye.scale.y) * blend;
    }
    mouth.scale.x += (targetExpression.mouthX - mouth.scale.x) * blend;
    mouth.scale.y += (targetExpression.mouthY - mouth.scale.y) * blend;
    mouth.position.y = -0.1 - (targetExpression.mouthY - 1) * 0.01;
    blushMat.opacity +=
      (targetExpression.blush - blushMat.opacity) * (1 - Math.exp(-8 * step));
    brows[0].rotation.z = -targetExpression.brow;
    brows[1].rotation.z = targetExpression.brow;

    // 呼吸
    body.scale.y = 1 + Math.sin(phase * 1.8) * 0.006;
  }

  root.setPose = setPose;
  root.setExpression = setExpression;
  root.react = react;
  root.setPickedUp = setPickedUp;
  root.setHeight = setHeight;
  root.moveTo = moveTo;
  root.update = update;
  root.getPose = () => (moving ? "walk" : currentPose);
  root.isMoving = () => moving;
  root.model = model;

  applyRig(POSES.stand);
  return root;
}

/**
 * 三花猫：便利店门口那只（两点半换关东煮时来）
 *
 * 用法：
 *   const cat = createCalicoCat();
 *   cat.group.position.set(x, groundY, z);
 *   cat.setYaw(Math.PI);          // 面朝街道
 *   cat.setVisible(false);
 *   scene.add(cat.group);
 *   // 每帧
 *   cat.setVisible(hour >= 14.5 && hour < 16.5);
 *   cat.setEating(/三花猫/.test(state.doing || ""));
 *   cat.update(t, dt);
 *
 * group 原点在脚底，蹲坐约 0.35 m 高，正面朝 +Z。
 */

import * as THREE from "three";
import { addOutline, sphere, cyl } from "./kit.js";

export function createCalicoCat() {
  const group = new THREE.Group();
  group.name = "calico_cat";

  // 身体：蹲坐的团子
  const body = sphere(group, 1, "#f6f1e7", 0, 0.125, -0.012, {
    scale: [0.125, 0.115, 0.155],
    segments: 16,
    rings: 12,
    castShadow: true,
  });
  addOutline(body);
  const bodyBase = body.scale.clone();

  // 三花斑块
  sphere(group, 1, "#e0913f", 0.062, 0.165, 0.045, {
    scale: [0.062, 0.052, 0.075],
    segments: 10,
    rings: 8,
    castShadow: true,
  });
  sphere(group, 1, "#4a3f3a", -0.07, 0.15, -0.055, {
    scale: [0.055, 0.05, 0.062],
    segments: 10,
    rings: 8,
    castShadow: true,
  });
  sphere(group, 1, "#f6f1e7", 0, 0.115, 0.115, {
    scale: [0.062, 0.058, 0.045],
    segments: 10,
    rings: 8,
  });

  // 四只白爪
  for (const [lx, lz] of [[0.062, 0.095], [-0.062, 0.095], [0.075, -0.075], [-0.075, -0.075]]) {
    sphere(group, 1, "#f6f1e7", lx, 0.028, lz, {
      scale: [0.032, 0.028, 0.042],
      segments: 8,
      rings: 6,
      castShadow: true,
    });
  }

  // 尾巴：三节
  const tail = new THREE.Group();
  tail.position.set(0, 0.11, -0.15);
  tail.rotation.x = -0.55;
  group.add(tail);
  cyl(tail, 0.02, 0.022, 0.08, "#e0913f", 0, 0.03, -0.04, { rotation: [-0.3, 0, 0], castShadow: true });
  cyl(tail, 0.016, 0.02, 0.08, "#e0913f", 0, 0.075, -0.085, { rotation: [-0.5, 0, 0], castShadow: true });
  sphere(tail, 0.025, "#4a3f3a", 0, 0.12, -0.125, { segments: 8, rings: 6, castShadow: true });

  // 头
  const head = new THREE.Group();
  head.position.set(0, 0.245, 0.09);
  group.add(head);
  const skull = sphere(head, 0.085, "#f6f1e7", 0, 0, 0, {
    scale: [1, 0.94, 0.96],
    segments: 16,
    rings: 12,
    castShadow: true,
  });
  addOutline(skull);
  sphere(head, 1, "#e0913f", 0.03, 0.062, -0.012, {
    scale: [0.052, 0.03, 0.05],
    segments: 10,
    rings: 8,
  });
  sphere(head, 1, "#f6f1e7", 0, -0.028, 0.07, {
    scale: [0.042, 0.032, 0.032],
    segments: 10,
    rings: 8,
  });
  sphere(head, 0.011, "#e7a3a8", 0, -0.018, 0.098, { segments: 6, rings: 6 });

  const eyeL = sphere(head, 0.015, "#2b2530", 0.036, 0.008, 0.072, {
    scale: [1, 1.12, 0.7],
    segments: 8,
    rings: 6,
  });
  const eyeR = sphere(head, 0.015, "#2b2530", -0.036, 0.008, 0.072, {
    scale: [1, 1.12, 0.7],
    segments: 8,
    rings: 6,
  });
  sphere(head, 0.005, "#ffffff", 0.031, 0.014, 0.083, { segments: 6, rings: 6 });
  sphere(head, 0.005, "#ffffff", -0.041, 0.014, 0.083, { segments: 6, rings: 6 });

  // 耳朵：用圆锥（rt=0）
  const earL = cyl(head, 0, 0.036, 0.06, "#e0913f", 0.056, 0.085, -0.012, {
    rotation: [0, 0, -0.16],
    segments: 4,
    castShadow: true,
  });
  const earR = cyl(head, 0, 0.036, 0.06, "#4a3f3a", -0.056, 0.085, -0.012, {
    rotation: [0, 0, 0.16],
    segments: 4,
    castShadow: true,
  });
  cyl(head, 0, 0.02, 0.036, "#e7a3a8", 0.056, 0.082, 0.002, {
    rotation: [0, 0, -0.16],
    segments: 4,
  });
  cyl(head, 0, 0.02, 0.036, "#e7a3a8", -0.056, 0.082, 0.002, {
    rotation: [0, 0, 0.16],
    segments: 4,
  });

  let eating = 0;
  let eatingTarget = 0;
  let visible = true;

  return {
    group,
    update(t, dt) {
      if (!visible) return;
      const breathe = 1 + Math.sin(t * 2.1) * 0.012;
      body.scale.set(bodyBase.x, bodyBase.y * breathe, bodyBase.z);
      const speed = eating > 0.5 ? 3.4 : 1.5;
      tail.rotation.z = Math.sin(t * speed) * (eating > 0.5 ? 0.28 : 0.16);
      tail.rotation.x = -0.55 + Math.sin(t * 0.9) * 0.06;
      const twitch = Math.sin(t * 0.63) > 0.985 ? 0.12 : 0;
      earL.rotation.z = -0.16 - twitch;
      earR.rotation.z = 0.16 + twitch;
      const blinkPhase = t % 4.2;
      const blink = blinkPhase > 3.95 && blinkPhase < 4.08 ? 0.12 : 1;
      eyeL.scale.y = 1.12 * blink;
      eyeR.scale.y = 1.12 * blink;
      eating += (eatingTarget - eating) * Math.min(1, dt * 5);
      head.rotation.x = eating * 0.52 + (eating > 0.5 ? Math.sin(t * 9) * 0.05 : 0);
    },
    setEating(on) {
      eatingTarget = on ? 1 : 0;
    },
    setVisible(on) {
      visible = Boolean(on);
      group.visible = visible;
    },
    setYaw(yaw) {
      group.rotation.y = yaw;
    },
  };
}

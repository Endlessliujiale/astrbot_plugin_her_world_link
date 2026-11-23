import * as THREE from "three";
import { createWorld } from "./scene.js";
import { createAvatar } from "./avatar.js";
import { createHUD } from "./hud.js";

const FALLBACK_ZONES = {
  bedroom: {
    label: "卧室",
    size: [6, 5],
    spots: {
      sleep: [5, 0.52, 4.05, "lie"],
      idle: [6.5, 0, 6.2, "stand"],
      dress: [3, 0, 2.8, "stand"],
    },
  },
};

const FALLBACK_STATE = {
  awake: true,
  zone: "bedroom",
  pose: "stand",
  doing: "等你回来",
  outfit: "白色水手裙",
  mood_label: "平静",
  affection: 70,
  hour_light: 0.3,
  picked_up: false,
  expression: "neutral",
  interaction: null,
};

const VALID_POSES = new Set(["stand", "lie", "sit", "eat", "walk", "picked"]);
const params = new URLSearchParams(window.location.search);
const WORLD_BASE =
  window.location.port === "8770"
    ? `${window.location.protocol}//${window.location.host}`
    : "http://127.0.0.1:8770";

// 小镇道路导航点，避免跨区域时直接从建筑里穿过去
const NAV_NODES = {
  home: [12.2, 12.2],
  hall: [10.8, 9.6],
  home_door: [8.6, 7.2],
  bedroom_in: [6.8, 6.4],
  living_in: [10.8, 5.8],
  kitchen_in: [7.0, 9.4],
  h15: [15, 12.2],
  h20: [20, 12.2],
  h25: [25, 12.2],
  h30: [30, 12.2],
  h35: [35, 12.2],
  konbini: [20, 10.8],
  kfc: [30, 10.8],
  shrine: [37, 10.8],
  s15: [15, 18.5],
  s20: [20, 18.5],
  s25: [25, 18.5],
  s27: [27, 18.5],
  s30: [30, 18.5],
  s35: [35, 18.5],
  station: [8, 18.5],
  park: [20, 19.0],
  school: [27, 19.0],
  v15: [15, 15.3],
  v20: [20, 15.3],
  v25: [25, 15.3],
  v30: [30, 15.3],
  v35: [35, 15.3],
};

const NAV_EDGES = [
  ["home", "hall"], ["hall", "home_door"], ["hall", "kitchen_in"],
  ["home_door", "bedroom_in"], ["home_door", "living_in"],
  ["home", "h15"], ["h15", "h20"], ["h20", "h25"], ["h25", "h30"], ["h30", "h35"],
  ["h35", "shrine"], ["h20", "konbini"], ["h30", "kfc"],
  ["h15", "v15"], ["v15", "s15"], ["h20", "v20"], ["v20", "s20"],
  ["h25", "v25"], ["v25", "s25"], ["h30", "v30"], ["v30", "s30"],
  ["h35", "v35"], ["v35", "s35"],
  ["s15", "s20"], ["s20", "s25"], ["s25", "s27"], ["s27", "s30"], ["s30", "s35"],
  ["s15", "station"], ["s20", "park"], ["s27", "school"],
];

const ZONE_ANCHOR = {
  bedroom: "bedroom_in",
  living: "living_in",
  kitchen: "kitchen_in",
  konbini: "konbini",
  kfc: "kfc",
  school: "school",
  park: "park",
  station: "station",
  shrine: "shrine",
};

const NAV_ADJ = {};
for (const [a, b] of NAV_EDGES) {
  (NAV_ADJ[a] = NAV_ADJ[a] || []).push(b);
  (NAV_ADJ[b] = NAV_ADJ[b] || []).push(a);
}

const world = createWorld(document.getElementById("app"));
const avatar = createAvatar();
world.avatarLayer.add(avatar);
const hud = createHUD();

const speech = document.getElementById("speech");
const pickupButton = document.querySelector("[data-interact='pickup']");
const interactionToggle = document.getElementById("interaction-toggle");
const sleepButton = document.getElementById("sleep-toggle");
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let pointerDown = null;
let followMode = false;

let zones = FALLBACK_ZONES;
let firstLoad = true;
let pollBusy = false;
let currentTargetKey = "";
let latestState = null;
let lastInteractionSeq = 0;
let interactionReady = false;
let speechTimer = null;
let moveToken = 0;
let pollTimer = null;
let stream = null;

async function loadZones() {
  try {
    const response = await fetch(`${WORLD_BASE}/assets/zones.json`, {
      cache: "no-store",
      mode: "cors",
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (data && typeof data === "object" && Object.keys(data).length) {
      zones = data;
    }
  } catch (error) {
    zones = FALLBACK_ZONES;
    console.warn("zones.json 读取失败，使用内置布局", error);
  }
}

function spotKey(pose, zone) {
  if (pose === "lie") return "sleep";
  if (pose === "eat") return "eat";
  if (pose === "walk") return "walk";
  if (pose === "sit") return "rest";
  if (zone === "street") return "walk";
  return "idle";
}

function resolveTarget(state) {
  const zoneKey = zones[state.zone] ? state.zone : "bedroom";
  const pose = VALID_POSES.has(state.pose) ? state.pose : "stand";
  const spots = (zones[zoneKey] && zones[zoneKey].spots) || {};
  const preferred = spots[spotKey(pose, zoneKey)];
  const fallback = spots.idle || Object.values(spots)[0] || [3, 0, 3, "stand"];
  return { zoneKey, pose, spot: preferred || fallback };
}

function nearestNode(x, z) {
  let best = "home";
  let bestDistance = Infinity;
  for (const [id, [nx, nz]] of Object.entries(NAV_NODES)) {
    const distance = (x - nx) ** 2 + (z - nz) ** 2;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = id;
    }
  }
  return best;
}

function findPath(start, end) {
  if (start === end) return [start];
  const queue = [[start]];
  const seen = new Set([start]);
  while (queue.length) {
    const path = queue.shift();
    const last = path[path.length - 1];
    for (const next of NAV_ADJ[last] || []) {
      if (seen.has(next)) continue;
      const nextPath = [...path, next];
      if (next === end) return nextPath;
      seen.add(next);
      queue.push(nextPath);
    }
  }
  return [start];
}

function routeTo(spot, zoneKey) {
  const start = nearestNode(avatar.position.x, avatar.position.z);
  const end = ZONE_ANCHOR[zoneKey] || nearestNode(spot[0], spot[2]);
  const path = findPath(start, end);
  const points = path.slice(1).map((id) => ({
    x: NAV_NODES[id][0],
    z: NAV_NODES[id][1],
  }));
  points.push({ x: spot[0], z: spot[2] });
  return points;
}

async function walkPath(points) {
  const token = ++moveToken;
  for (const point of points) {
    if (token !== moveToken) return;
    const distance = Math.hypot(point.x - avatar.position.x, point.z - avatar.position.z);
    if (distance < 0.05) continue;
    const ms = Math.max(300, Math.min(1800, distance * 240));
    await avatar.moveTo(point.x, point.z, ms);
  }
}

function applyDemo(state) {
  if (params.has("zone")) state.zone = params.get("zone");
  if (params.has("pose")) state.pose = params.get("pose");
  if (params.has("light")) state.hour_light = Number(params.get("light"));
  if (params.has("picked")) state.picked_up = params.get("picked") === "1";
  return state;
}

function showSpeech(text, ms = 6500) {
  if (!speech || !text) return;
  speech.textContent = text;
  speech.classList.remove("hidden");
  if (speechTimer) clearTimeout(speechTimer);
  speechTimer = setTimeout(() => speech.classList.add("hidden"), ms);
}

function updateSpeechPosition() {
  if (!speech || speech.classList.contains("hidden")) return;
  const point = new THREE.Vector3();
  avatar.getWorldPosition(point);
  point.y += 2.05;
  point.project(world.camera);
  if (point.z > 1) {
    speech.classList.add("hidden");
    return;
  }
  const x = (point.x * 0.5 + 0.5) * window.innerWidth;
  const y = (-point.y * 0.5 + 0.5) * window.innerHeight;
  speech.style.left = `${x}px`;
  speech.style.top = `${y}px`;
}

function handleInteraction(state) {
  const interaction = state.interaction;
  if (!interaction || !interaction.seq) return;
  const seq = Number(interaction.seq) || 0;
  if (!interactionReady) {
    interactionReady = true;
    lastInteractionSeq = seq;
    return;
  }
  if (seq <= lastInteractionSeq) return;
  lastInteractionSeq = seq;
  showSpeech(interaction.text);
  avatar.react(interaction.action);
  avatar.setExpression(interaction.expression || "neutral");
}

function applyState(rawState, immediate = false) {
  const state = applyDemo({ ...rawState });
  handleInteraction(state);
  avatar.setPickedUp(Boolean(state.picked_up));
  avatar.setExpression(state.expression || "neutral");

  const target = resolveTarget(state);
  const pose = state.picked_up ? "picked" : target.pose;
  const key = `${target.zoneKey}:${pose}:${target.spot.join(",")}`;

  if (state.picked_up) {
    moveToken += 1;
    avatar.setPose("picked");
    currentTargetKey = "";
  } else if (immediate) {
    moveToken += 1;
    avatar.position.set(target.spot[0], target.spot[1], target.spot[2]);
    avatar.setHeight(target.spot[1], 0, true);
    avatar.setPose(pose, { instant: true });
    currentTargetKey = key;
  } else if (key !== currentTargetKey) {
    avatar.setHeight(target.spot[1], 1200);
    avatar.setPose(pose);
    walkPath(routeTo(target.spot, target.zoneKey));
    currentTargetKey = key;
  } else {
    avatar.setPose(pose);
  }

  world.setHourLight(state.hour_light ?? 0.6);
  hud.update({
    ...state,
    zone: target.zoneKey,
    zoneLabel: (zones[target.zoneKey] && zones[target.zoneKey].label) || "",
    pose,
  });
  if (pickupButton) {
    pickupButton.textContent = state.picked_up ? "放下她" : "抱起她";
    pickupButton.dataset.interact = state.picked_up ? "putdown" : "pickup";
  }
  if (sleepButton) {
    sleepButton.textContent = state.awake === false ? "叫醒她" : "哄睡";
  }
}

function hideLoading() {
  const loading = document.getElementById("loading");
  if (loading) loading.classList.add("hidden");
}

function showBanner(show) {
  const banner = document.getElementById("offline-banner");
  if (banner) banner.classList.toggle("hidden", !show);
}

async function poll() {
  if (pollBusy) return;
  pollBusy = true;
  try {
    const response = await fetch(`${WORLD_BASE}/state`, {
      cache: "no-store",
      mode: "cors",
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    consumeState(await response.json());
  } catch (error) {
    hud.setOnline(false);
    showBanner(true);
    if (firstLoad) {
      latestState = { ...FALLBACK_STATE };
      applyState(latestState, true);
      firstLoad = false;
      hideLoading();
    }
  } finally {
    pollBusy = false;
  }
}

function consumeState(state) {
  latestState = state;
  applyState(state, firstLoad);
  firstLoad = false;
  hideLoading();
  showBanner(false);
  hud.setOnline(true);
}

function startPolling() {
  if (pollTimer) return;
  pollTimer = setInterval(poll, 3000);
  poll();
}

function stopPolling() {
  if (pollTimer) clearInterval(pollTimer);
  pollTimer = null;
}

function connectStream() {
  if (!window.EventSource) {
    startPolling();
    return;
  }
  try {
    stream = new EventSource(`${WORLD_BASE}/stream`);
    stream.onopen = () => {
      stopPolling();
      hud.setOnline(true);
      showBanner(false);
    };
    stream.onmessage = (event) => {
      try {
        consumeState(JSON.parse(event.data));
      } catch (error) {
        // 忽略坏帧，下一次状态会补上
      }
    };
    stream.onerror = () => {
      startPolling();
    };
  } catch (error) {
    startPolling();
  }
}

async function interact(action) {
  if (!action) return;
  try {
    const response = await fetch(`${WORLD_BASE}/interact`, {
      method: "POST",
      mode: "cors",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const payload = await response.json();
    if (!payload || !payload.ok) {
      showSpeech("现在动不了……");
      return;
    }
    latestState = payload.state;
    applyState(payload.state, false);
  } catch (error) {
    showSpeech("小世界没有回应。");
  }
}

async function command(payload) {
  try {
    const response = await fetch(`${WORLD_BASE}/command`, {
      method: "POST",
      mode: "cors",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const result = await response.json();
    if (!result || !result.ok) {
      showSpeech("现在去不了……");
      return;
    }
    latestState = result.state;
    applyState(result.state, false);
  } catch (error) {
    showSpeech("小世界没有回应。");
  }
}

async function runSceneAction(action) {
  if (!action) return;
  if (action.type === "toggle_sleep") {
    const asleep = latestState && latestState.awake === false;
    if (asleep) {
      showSpeech("唔……醒来了。");
      await command({ action: "wake" });
    } else {
      showSpeech("我去睡一会儿。");
      await command({ action: "sleep" });
    }
    return;
  }
  if (action.type === "command") {
    const payload = { ...action, ttl: action.ttl || 600 };
    delete payload.type;
    await command(payload);
  }
}

function zoomBy(delta) {
  world.camera.zoom = Math.max(14, Math.min(140, world.camera.zoom + delta));
  world.camera.updateProjectionMatrix();
}

function closeup() {
  followMode = true;
  world.camera.zoom = Math.max(world.camera.zoom, 100);
  world.camera.updateProjectionMatrix();
}

function overview() {
  followMode = false;
  world.controls.target.set(0, 0.5, 0);
  world.camera.zoom = 45;
  world.camera.updateProjectionMatrix();
}

function setupInteraction() {
  document.querySelectorAll("[data-interact]").forEach((button) => {
    button.addEventListener("click", () => interact(button.dataset.interact));
  });

  if (interactionToggle) {
    interactionToggle.addEventListener("click", () => {
      const panel = document.getElementById("interactions");
      if (!panel) return;
      panel.classList.toggle("open");
      interactionToggle.textContent = panel.classList.contains("open") ? "收起" : "互动";
    });
  }

  if (sleepButton) {
    sleepButton.addEventListener("click", () => {
      if (latestState && latestState.awake === false) {
        interact("wake");
      } else {
        command({ action: "sleep" });
      }
    });
  }

  document.querySelectorAll("[data-camera]").forEach((button) => {
    button.addEventListener("click", () => {
      const action = button.dataset.camera;
      if (action === "zoom-in") zoomBy(10);
      else if (action === "zoom-out") zoomBy(-10);
      else if (action === "closeup") closeup();
      else if (action === "overview") overview();
    });
  });

  const canvas = world.renderer.domElement;
  canvas.addEventListener("pointerdown", (event) => {
    pointerDown = { x: event.clientX, y: event.clientY };
  });
  canvas.addEventListener("pointerup", (event) => {
    if (!pointerDown) return;
    const moved = Math.hypot(event.clientX - pointerDown.x, event.clientY - pointerDown.y);
    pointerDown = null;
    if (moved > 6) return;
    pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(event.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointer, world.camera);
    const hits = raycaster.intersectObject(avatar, true);
    if (hits.length) {
      interact("pet");
      return;
    }
    const sceneHits = raycaster.intersectObjects(world.interactables || [], false);
    if (sceneHits.length) {
      runSceneAction(sceneHits[0].object.userData.herAction);
    }
  });
}

async function boot() {
  await loadZones();
  setupInteraction();
  await poll();
  connectStream();

  let last = performance.now();
  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (followMode) {
      const point = new THREE.Vector3();
      avatar.getWorldPosition(point);
      point.y += 0.9;
      world.controls.target.lerp(point, 1 - Math.exp(-4 * dt));
    }
    avatar.update(dt);
    world.update(dt);
    world.render();
    updateSpeechPosition();
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  window.herWorld = {
    world,
    avatar,
    hud,
    interact,
    get state() {
      return latestState;
    },
  };
}

boot();

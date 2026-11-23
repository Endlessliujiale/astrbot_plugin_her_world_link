const ZONE_NAMES = {
  bedroom: "卧室",
  living: "客厅",
  kitchen: "厨房",
  street: "街道",
  konbini: "便利店",
  kfc: "KFC",
  school: "学校",
  park: "公园",
  station: "车站",
  shrine: "神社",
};

const POSE_NAMES = {
  stand: "站着",
  lie: "躺着",
  sit: "坐着",
  eat: "吃饭",
  walk: "走着",
  picked: "被抱着",
};

export function createHUD() {
  const panel = document.createElement("aside");
  panel.className = "hud";
  panel.innerHTML = `
    <div class="hud-head">
      <span class="hud-dot"></span>
      <span class="hud-status">本地读取</span>
      <button type="button" class="hud-collapse" id="hud-collapse" title="收起">−</button>
    </div>
    <div class="hud-main">
      <span class="hud-label">此刻</span>
      <strong class="hud-value" id="hud-now">卧室 · 站着</strong>
    </div>
    <div class="hud-row">
      <span class="hud-label">情绪</span>
      <strong class="hud-value" id="hud-mood">平静</strong>
    </div>
    <div class="hud-row">
      <span class="hud-label">时间</span>
      <strong class="hud-value" id="hud-time">--:--</strong>
    </div>
    <div class="hud-doing" id="hud-doing">正在读取她的状态…</div>
    <div class="hud-affection">
      <span class="hud-label">好感</span>
      <div class="hud-bar"><i id="hud-bar"></i></div>
      <b id="hud-affection">0</b>
    </div>
  `;
  document.body.appendChild(panel);

  const refs = {
    dot: panel.querySelector(".hud-dot"),
    status: panel.querySelector(".hud-status"),
    now: panel.querySelector("#hud-now"),
    mood: panel.querySelector("#hud-mood"),
    time: panel.querySelector("#hud-time"),
    doing: panel.querySelector("#hud-doing"),
    bar: panel.querySelector("#hud-bar"),
    affection: panel.querySelector("#hud-affection"),
  };

  let state = {};

  const collapseButton = panel.querySelector("#hud-collapse");
  if (collapseButton) {
    collapseButton.addEventListener("click", () => {
      panel.classList.toggle("collapsed");
      collapseButton.textContent = panel.classList.contains("collapsed") ? "+" : "−";
    });
  }

  function poseName() {
    if (state.pose === "lie") return state.awake === false ? "睡着" : "躺着";
    return POSE_NAMES[state.pose] || "待着";
  }

  function update(next) {
    state = next || {};
    const zone = state.zoneLabel || ZONE_NAMES[state.zone] || "卧室";
    refs.now.textContent = `${zone} · ${poseName()}`;
    refs.mood.textContent = state.mood_label || state.mood || "平静";
    const doing = String(state.doing || "").trim();
    refs.doing.textContent = doing ? `在做：${doing}` : "在做：安静待着";
    const affection = Math.max(0, Math.min(100, Number(state.affection) || 0));
    refs.bar.style.width = `${affection}%`;
    refs.affection.textContent = String(Math.round(affection));
    tickClock();
  }

  function tickClock() {
    refs.time.textContent = new Date().toLocaleTimeString("zh-CN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  }

  function setOnline(online) {
    panel.classList.toggle("offline", !online);
    refs.status.textContent = online ? "本地读取" : "连接中断";
  }

  setInterval(tickClock, 1000);
  return { update, setOnline };
}

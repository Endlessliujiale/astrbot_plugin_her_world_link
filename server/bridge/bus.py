"""事件总线：收集适配器事件，聚合成前端需要的当前状态。"""

import logging
import threading
import time

logger = logging.getLogger("her-world.bus")

HISTORY_LIMIT = 500
SNAPSHOT_EVENT_LIMIT = 100

INTERACTIONS = {
    "pet": {"text": "喵……你摸到我的耳朵了。", "expression": "happy"},
    "tease": {"text": "别戳啦，会痒的。", "expression": "annoyed"},
    "pickup": {"text": "哇——先放我下来啦。", "expression": "surprised"},
    "putdown": {"text": "呼，落地了。", "expression": "neutral"},
    "feed": {"text": "谢谢，我开动了。", "expression": "happy"},
    "hug": {"text": "诶……抱紧一点也可以。", "expression": "shy"},
    "wake": {"text": "唔……我醒了。", "expression": "surprised"},
}


class EventBus:
    def __init__(self):
        self.adapters = []
        self.history = []
        self._lock = threading.RLock()
        self._override = None
        self._override_until = 0.0
        self._pickup_until = 0.0
        self._interaction = None
        self._interaction_seq = 0

    def register(self, adapter):
        self.adapters.append(adapter)
        return adapter

    def set_override(self, data, ttl_seconds=600):
        ttl = max(30.0, min(float(ttl_seconds or 600), 86400.0))
        with self._lock:
            self._override = dict(data or {})
            self._override_until = time.time() + ttl
        return self.active_override()

    def clear_override(self):
        with self._lock:
            self._override = None
            self._override_until = 0.0
            self._pickup_until = 0.0
            self._interaction = None

    def interact(self, action):
        action = str(action or "").strip().lower()
        if action not in INTERACTIONS:
            raise ValueError("action must be pet/tease/pickup/putdown/feed/hug/wake")
        now = time.time()
        with self._lock:
            if action == "wake":
                merged = dict(self._override or {})
                merged.update({"awake": True, "pose": "stand", "doing": "醒来了"})
                self._override = merged
                self._override_until = max(self._override_until, now + 1800)
            if action == "pickup":
                self._pickup_until = now + 120
                merged = dict(self._override or {})
                merged.update({"awake": True, "pose": "stand"})
                self._override = merged
                self._override_until = max(self._override_until, now + 1800)
            elif action == "putdown":
                self._pickup_until = 0.0
            self._interaction_seq += 1
            reaction = INTERACTIONS[action]
            self._interaction = {
                "seq": self._interaction_seq,
                "action": action,
                "text": reaction["text"],
                "expression": reaction["expression"],
                "ts": int(now * 1000),
            }
            self.history.append(
                {
                    "ts": int(now * 1000),
                    "source": "viewer",
                    "type": "interaction",
                    "actor": "user",
                    "payload": dict(self._interaction),
                }
            )
            if len(self.history) > HISTORY_LIMIT:
                del self.history[: len(self.history) - HISTORY_LIMIT]
        return self.snapshot()

    def active_interaction(self, window=900):
        with self._lock:
            if not self._interaction:
                return None
            age = time.time() - self._interaction["ts"] / 1000
            if age > window:
                return None
            result = dict(self._interaction)
            result["age"] = round(age, 1)
            return result

    def active_override(self):
        with self._lock:
            if not self._override:
                return {}
            if time.time() >= self._override_until:
                self._override = None
                self._override_until = 0.0
                return {}
            result = dict(self._override)
            result["until"] = int(self._override_until * 1000)
            return result

    def poll_all(self):
        collected = []
        with self._lock:
            adapters = list(self.adapters)
        for adapter in adapters:
            try:
                events = adapter.read() or []
            except Exception:
                logger.exception("适配器读取失败，已跳过：%s", adapter.name)
                continue
            for event in events:
                if isinstance(event, dict) and "payload" in event:
                    collected.append(event)
        if not collected:
            return []
        with self._lock:
            self.history.extend(collected)
            if len(self.history) > HISTORY_LIMIT:
                del self.history[: len(self.history) - HISTORY_LIMIT]
        return collected

    def events(self, limit=SNAPSHOT_EVENT_LIMIT):
        with self._lock:
            return [dict(item) for item in self.history[-limit:]]

    def snapshot(self):
        merged = {
            "awake": True,
            "zone": "",
            "doing": "",
            "outfit": "",
            "location": "",
            "emotion": "",
            "mood": "",
            "mood_label": "",
            "affection": 0.0,
            "libido": 0.0,
            "aggression": 0.0,
            "hour_light": self._hour_light(),
            "updated_at": int(time.time() * 1000),
        }
        with self._lock:
            history = list(self.history)
            picked_up = time.time() < self._pickup_until
            if self._override and time.time() < self._override_until:
                override = dict(self._override)
                until_ms = int(self._override_until * 1000)
            else:
                self._override = None
                self._override_until = 0.0
                override = {}
                until_ms = 0

        for event in history:
            payload = event.get("payload") or {}
            kind = event.get("type")
            if kind == "state":
                for key in (
                    "awake", "zone", "doing", "outfit", "location",
                    "emotion", "mood",
                ):
                    value = payload.get(key)
                    if value not in (None, ""):
                        merged[key] = value
            elif kind == "emotion":
                for key in ("affection", "libido", "aggression"):
                    if payload.get(key) is not None:
                        merged[key] = payload[key]
                if payload.get("label"):
                    merged["mood_label"] = payload["label"]

        if not merged["zone"]:
            merged["zone"] = self._zone_from_text(
                merged.get("location", ""), merged.get("doing", "")
            )
        if not merged["mood_label"]:
            merged["mood_label"] = merged.get("mood") or "平静"

        if override:
            for key in (
                "awake", "zone", "doing", "outfit", "location",
                "mood", "mood_label",
            ):
                value = override.get(key)
                if value not in (None, ""):
                    merged[key] = value
            merged["pose"] = override.get("pose") or self._pose_for(
                merged.get("awake", True), merged.get("zone", "bedroom")
            )
            merged["controlled"] = True
            merged["control_until"] = until_ms
        else:
            merged["pose"] = self._pose_for(
                merged.get("awake", True), merged.get("zone", "bedroom")
            )
            merged["controlled"] = False

        if picked_up:
            merged["picked_up"] = True
            merged["pose"] = "picked"
            merged["doing"] = "被你抱在怀里，双脚悬在半空"
        else:
            merged["picked_up"] = False

        interaction = self.active_interaction()
        merged["interaction"] = interaction
        merged["expression"] = (interaction or {}).get("expression") or "neutral"
        merged["hour_light"] = self._hour_light()
        merged["updated_at"] = int(time.time() * 1000)
        return merged

    @staticmethod
    def _pose_for(awake, zone):
        if awake is False:
            return "lie"
        if zone in ("kitchen", "kfc"):
            return "eat"
        if zone in ("street", "park"):
            return "walk"
        if zone == "school":
            return "sit"
        return "stand"

    @staticmethod
    def _zone_from_text(location, doing):
        text = f"{location}{doing}"
        if any(word in text for word in ("睡", "床", "被窝")):
            return "bedroom"
        if any(word in text for word in ("KFC", "kfc", "肯德基", "炸鸡")):
            return "kfc"
        if any(word in text for word in ("便利店", "便利屋", "罗森", "全家")):
            return "konbini"
        if any(word in text for word in ("学校", "教室", "上课", "校园")):
            return "school"
        if any(word in text for word in ("公园", "草地", "长椅")):
            return "park"
        if any(word in text for word in ("车站", "站台", "电车", "地铁")):
            return "station"
        if any(word in text for word in ("神社", "鸟居", "参拜")):
            return "shrine"
        if any(word in text for word in ("吃", "饭", "厨房")):
            return "kitchen"
        if any(word in text for word in ("沙发", "客厅", "电视")):
            return "living"
        if any(word in text for word in ("出门", "街", "逛")):
            return "street"
        return "bedroom"

    @staticmethod
    def _hour_light():
        hour = time.localtime().tm_hour
        if 0 <= hour <= 6:
            return 0.3
        if 7 <= hour <= 18:
            return 1.0
        return 0.6

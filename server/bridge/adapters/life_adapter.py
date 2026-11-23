"""动态生活状态适配器：把时间线翻译成区域、穿着和心情。"""

import time

from .base import Adapter

HOUR_TO_SEGMENT = {
    0: "凌晨", 1: "凌晨", 2: "凌晨", 3: "凌晨", 4: "凌晨", 5: "凌晨",
    6: "早上", 7: "早上", 8: "早上",
    9: "上午", 10: "上午", 11: "上午",
    12: "中午", 13: "中午",
    14: "下午", 15: "下午", 16: "下午",
    17: "傍晚", 18: "傍晚",
    19: "晚上", 20: "晚上", 21: "晚上", 22: "晚上",
    23: "深夜",
}

ZONE_RULES = (
    (("睡", "床", "被窝"), "bedroom"),
    (("KFC", "kfc", "肯德基", "炸鸡"), "kfc"),
    (("便利店", "便利屋", "罗森", "全家"), "konbini"),
    (("学校", "教室", "上课", "校园"), "school"),
    (("公园", "草地", "长椅"), "park"),
    (("车站", "站台", "电车", "地铁"), "station"),
    (("神社", "鸟居", "参拜"), "shrine"),
    (("吃", "饭", "厨房"), "kitchen"),
    (("沙发", "客厅", "电视"), "living"),
    (("出门", "街", "逛"), "street"),
)


class LifeAdapter(Adapter):
    name = "dynamic_life_state"
    interval = 3.0

    def read(self):
        data = self.load_json("astrbot_plugin_dynamic_life_state", "life_state.json")
        if not isinstance(data, dict):
            return []
        try:
            timeline = data.get("timeline") or []
            if not isinstance(timeline, list) or not timeline:
                return []
            now = time.localtime()
            label = HOUR_TO_SEGMENT.get(now.tm_hour, "深夜")
            segment = next(
                (item for item in timeline if item.get("time") == label),
                timeline[0],
            )
            doing = str(segment.get("schedule") or "")
            location = str(segment.get("location") or "")
            zone = self._zone(doing, location)
            return [
                {
                    "ts": int(time.time() * 1000),
                    "source": "dynamic_life_state",
                    "type": "state",
                    "actor": "her",
                    "payload": {
                        "zone": zone,
                        "doing": doing,
                        "outfit": str(segment.get("outfit") or ""),
                        "mood": str(segment.get("mood") or ""),
                        "location": location,
                        "time_label": label,
                    },
                }
            ]
        except Exception:
            return []

    @staticmethod
    def _zone(doing, location):
        text = f"{location}{doing}"
        for keywords, zone in ZONE_RULES:
            if any(word in text for word in keywords):
                return zone
        return "bedroom"

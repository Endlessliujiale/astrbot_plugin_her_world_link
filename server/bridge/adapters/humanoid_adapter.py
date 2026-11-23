"""humanoid_core 适配器：把身体、日程、情绪翻译成世界事件。"""

import time

from .base import Adapter


class HumanoidAdapter(Adapter):
    name = "humanoid_core"
    interval = 3.0

    def read(self):
        data = self.load_json("humanoid_core", "state.json")
        if not isinstance(data, dict):
            return []

        try:
            role = self._pick_role(data)
            if not role:
                return []
            now_ms = int(time.time() * 1000)
            events = []
            soma = (role.get("self") or {}).get("soma") or {}
            segment = self._current_segment(role)
            schedule_text = ""
            if segment:
                schedule_text = (
                    f"{segment.get('event') or ''}"
                    f"{segment.get('location') or ''}"
                    f"{segment.get('emotion') or ''}"
                )
            schedule_sleeping = any(
                word in schedule_text
                for word in ("睡", "床", "被窝", "小憩", "补觉", "困", "梦")
            )
            sleep_state = str(soma.get("sleep_state") or "").lower()
            is_sleep_state = sleep_state in ("asleep", "sleeping", "sleep")
            awake = not (
                is_sleep_state and (schedule_sleeping or not segment)
            )

            events.append(
                self._event(
                    now_ms,
                    "state",
                    {
                        "awake": awake,
                        "hunger": self._number(soma.get("hunger")),
                        "arousal": self._number(soma.get("arousal")),
                        "sleep_state": soma.get("sleep_state") or "",
                        "schedule_sleeping": schedule_sleeping,
                    },
                )
            )

            if segment:
                events.append(
                    self._event(
                        now_ms,
                        "state",
                        {
                            "doing": str(segment.get("event") or ""),
                            "location": str(segment.get("location") or ""),
                            "emotion": str(segment.get("emotion") or ""),
                        },
                    )
                )

            user = self._pick_user(role)
            if user:
                mood = user.get("mood") or {}
                affection = self._number(mood.get("affection"))
                libido = self._number(mood.get("libido"))
                aggression = self._number(mood.get("aggression"))
                events.append(
                    self._event(
                        now_ms,
                        "emotion",
                        {
                            "affection": affection,
                            "libido": libido,
                            "aggression": aggression,
                            "label": self._mood_label(
                                affection, libido, aggression
                            ),
                            "tag": str(user.get("mood_tag") or ""),
                            "uid": str(user.get("_uid") or ""),
                        },
                    )
                )
            return events
        except Exception:
            return []

    def _event(self, ts, kind, payload):
        return {
            "ts": ts,
            "source": "humanoid_core",
            "type": kind,
            "actor": "her",
            "payload": payload,
        }

    def _pick_role(self, data):
        roles = data.get("roles") or {}
        if not isinstance(roles, dict) or not roles:
            return None
        return max(
            roles.values(),
            key=lambda role: len((role or {}).get("users") or {}),
        )

    def _pick_user(self, role):
        users = role.get("users") or {}
        if not isinstance(users, dict) or not users:
            return None
        uid, user = max(
            users.items(),
            key=lambda item: self._number(
                (item[1] or {}).get("base_affection")
                or ((item[1] or {}).get("mood") or {}).get("affection")
            ),
        )
        result = dict(user or {})
        result["_uid"] = uid
        return result

    def _current_segment(self, role):
        schedule = (role.get("self") or {}).get("daily_schedule") or []
        if not isinstance(schedule, list):
            return None
        now = time.localtime()
        minute = now.tm_hour * 60 + now.tm_min
        for segment in schedule:
            start = self._minutes(segment.get("start"))
            end = self._minutes(segment.get("end"))
            if start is None or end is None:
                continue
            if start <= end:
                if start <= minute < end:
                    return segment
            elif minute >= start or minute < end:
                return segment
        return None

    @staticmethod
    def _minutes(value):
        try:
            hour, minute = str(value).strip().split(":")[:2]
            return int(hour) * 60 + int(minute)
        except (TypeError, ValueError):
            return None

    @staticmethod
    def _number(value):
        try:
            return round(float(value), 2)
        except (TypeError, ValueError):
            return 0.0

    @staticmethod
    def _mood_label(affection, libido, aggression):
        if aggression >= 60:
            return "炸毛"
        if affection >= 90:
            return "黏人"
        if affection >= 75:
            return "亲昵"
        if libido >= 65:
            return "躁动"
        if affection >= 50:
            return "温和"
        return "平静"

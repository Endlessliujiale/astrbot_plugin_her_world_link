"""朝雾町的常驻世界状态。

浏览器页面只是「镜头」；她在没有打开页面时也应该有位置、时间、天气和眼前景象，
所以サーバー自己维护一份轻量世界，页面打开时再用页面上报的更细感知覆盖它。
"""

import hashlib
import json
import math
import os
import random
import threading
import time
from datetime import datetime
from pathlib import Path

PLACES = {
    "street": (
        "朝雾町的主街",
        "路两边的店铺亮着暖灯，樱花从头顶慢慢落下来。",
        "本と珈琲",
        ["自动贩卖机", "路灯", "樱花树", "电话亭"],
    ),
    "konbini": (
        "潮风便利店",
        "冷柜低低地响，货架上摆满零食和饮料，收银台那边亮着暖灯。",
        "冷藏柜",
        ["收银台", "热食柜", "杂志架"],
    ),
    "cafe": (
        "喫茶 あかり",
        "空气里有咖啡豆的香味，窗边的座位能看见河和樱花。",
        "吧台",
        ["蛋糕柜", "窗边座位", "咖啡机"],
    ),
    "bookstore": (
        "本と珈琲",
        "高高低低的书架围出一小块安静的地方，纸页的味道很新。",
        "书架",
        ["阅读桌", "新刊堆", "收银台"],
    ),
    "bakery": (
        "パン工房 こむぎ",
        "烤箱还热着，刚出炉的面包摆在柜台上，冒着一点白气。",
        "展示柜",
        ["烤箱", "面包架", "收银台"],
    ),
    "flower": (
        "花の店 ふう",
        "水桶里插满了花，颜色挤在一起，像一小片夏天。",
        "花桶",
        ["工作台", "花束冷藏柜", "缎带"],
    ),
    "pharmacy": (
        "みなと薬局",
        "白色的药架排得很整齐，空气里有淡淡的消毒水味。",
        "药架",
        ["处方窗口", "收银台", "候诊椅"],
    ),
    "ramen": (
        "らーめん 灯",
        "吧台后面冒着热气，汤锅咕嘟咕嘟地响，暖帘轻轻晃。",
        "吧台",
        ["汤锅", "食券机", "啤酒柜"],
    ),
    "post": (
        "朝雾邮便局",
        "柜台后面堆着包裹，墙上贴满了邮票和通知。",
        "柜台",
        ["邮票柜", "包裹", "服务铃"],
    ),
    "clinic": (
        "朝雾诊疗所",
        "候诊椅空着，诊查床边的帘子被风轻轻吹动。",
        "候诊椅",
        ["诊查床", "药柜", "诊查灯"],
    ),
    "school": (
        "朝雾町立小学 教室",
        "黑板上的字还没擦，窗外的樱枝伸进来，落在课桌上。",
        "课桌",
        ["黑板", "讲台", "储物柜"],
    ),
    "station": (
        "朝雾站 候车室",
        "候车室很安静，时刻表亮着，远处偶尔有电车经过的声音。",
        "长椅",
        ["自动改札", "时刻表", "储物柜"],
    ),
    "apartment": (
        "她的房间",
        "床铺软软的，桌灯亮着，空气里有晒过太阳的味道。",
        "床",
        ["书桌", "衣柜", "猫窝"],
    ),
    "library": (
        "朝雾图书馆",
        "书架一直排到墙边，绿色台灯下摊着几本没合上的书。",
        "阅读桌",
        ["书架", "地球仪", "还书车"],
    ),
    "park": (
        "朝雾公园",
        "秋千在风里轻轻晃，草地上的鸽子在啄食。",
        "秋千",
        ["滑梯", "沙坑", "长椅", "樱花树"],
    ),
    "shrine": (
        "神社前的参道",
        "鸟居是朱红色的，手水舍的水很凉，绘马架在风里轻轻响。",
        "鸟居",
        ["手水舍", "绘马架", "御神签"],
    ),
}

ALIASES = {
    "bedroom": "apartment",
    "living": "apartment",
    "kitchen": "apartment",
    "kfc": "ramen",
}

OUTSIDE = {"street", "park", "shrine"}
SHOP_NAMES = {key: value[0] for key, value in PLACES.items()}
LOCATION_ZONES = {value[0]: key for key, value in PLACES.items()}

FAMILY = ["春野", "夏目", "秋山", "冬木", "朝霧", "海原", "小町", "白石", "森川", "高瀬"]
GIVEN = ["葵", "澪", "陽菜", "結衣", "湊", "蓮", "楓", "千夏", "悠", "慎", "紬", "朔", "灯", "凪", "遥", "光"]

_LIFE_STATE_ENV = os.environ.get("HER_WORLD_LIFE_STATE", "").strip()
LIFE_STATE_PATH = Path(_LIFE_STATE_ENV).expanduser() if _LIFE_STATE_ENV else None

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

FOODS = {
    "onigiri": {"name": "饭团", "price": 140, "satiety": 18, "energy": 0},
    "bento": {"name": "便当", "price": 480, "satiety": 38, "energy": 4},
    "bread": {"name": "面包", "price": 220, "satiety": 20, "energy": 0},
    "ramen": {"name": "拉面", "price": 680, "satiety": 42, "energy": 6},
    "cake": {"name": "小蛋糕", "price": 420, "satiety": 16, "energy": 2},
    "icecream": {"name": "冰淇淋", "price": 180, "satiety": 8, "energy": 0},
    "coffee": {"name": "咖啡", "price": 320, "satiety": 4, "energy": 10},
    "cup_noodle": {"name": "杯面", "price": 0, "satiety": 12, "energy": 0},
}

WEATHER_LABELS = {
    "clear": ("晴", "☀"),
    "cloudy": ("多云", "☁"),
    "rain": ("小雨", "🌧"),
    "heavy_rain": ("大雨", "⛈"),
    "fog": ("薄雾", "🌫"),
}

ECONOMY_PATH = Path(__file__).resolve().parent / "world" / "save" / "town_state.json"
PAGE_VERSION = 5

LIFE_LOCATION_RULES = (
    (("便利店", "便利屋", "罗森", "全家"), "konbini"),
    (("公园",), "park"),
    (("神社",), "shrine"),
    (("车站", "站台"), "station"),
    (("学校", "教室"), "school"),
    (("图书馆",), "library"),
    (("咖啡", "喫茶"), "cafe"),
    (("面包", "パン"), "bakery"),
    (("花店", "花屋"), "flower"),
    (("药局", "药店", "药房"), "pharmacy"),
    (("拉面", "らーめん", "麺"), "ramen"),
    (("邮局", "郵便"), "post"),
    (("诊所", "診療"), "clinic"),
    (("家", "公寓", "房间", "卧室"), "apartment"),
)


def phase_name(hour):
    if hour < 5:
        return "深夜"
    if hour < 7:
        return "清晨"
    if hour < 11:
        return "上午"
    if hour < 14:
        return "正午"
    if hour < 17:
        return "午后"
    if hour < 19:
        return "黄昏"
    if hour < 22:
        return "入夜"
    return "深夜"


def hour_text(hour):
    h = int(hour) % 24
    m = int((hour - int(hour)) * 60)
    return f"{h:02d}:{m:02d}"


def _hash_roll(seed):
    digest = hashlib.md5(seed.encode("utf-8")).hexdigest()
    return int(digest[:8], 16) / 0xFFFFFFFF


def weather_at(day, hour):
    """按天数和三小时时段生成稳定的天气，重启后仍是同一场雨。"""
    day = int(day)
    hour = float(hour) % 24
    block = int(hour // 3)
    roll = _hash_roll(f"weather:{day}:{block}")
    if roll < 0.30:
        kind = "clear"
    elif roll < 0.56:
        kind = "cloudy"
    elif roll < 0.74:
        kind = "rain"
    elif roll < 0.84:
        kind = "heavy_rain"
    else:
        kind = "fog"
    if 2 <= hour < 6 and kind == "clear" and _hash_roll(f"night:{day}:{block}") < 0.4:
        kind = "cloudy"

    season = math.sin((day - 80) / 365.0 * math.pi * 2)
    base = 17.5 + season * 6.5 + _hash_roll(f"temp:{day}") * 3 - 1.5
    block_shift = (_hash_roll(f"tblock:{day}:{block}") - 0.5) * 2.4
    if kind in ("rain", "heavy_rain"):
        temp = base + block_shift - 2.2
        wind = 2.2 + _hash_roll(f"wind:{day}:{block}") * 3.4
    elif kind == "fog":
        temp = base + block_shift - 1.4
        wind = 0.4 + _hash_roll(f"wind:{day}:{block}") * 1.2
    elif kind == "cloudy":
        temp = base + block_shift - 0.6
        wind = 1.2 + _hash_roll(f"wind:{day}:{block}") * 2.2
    else:
        temp = base + block_shift + 0.6
        wind = 0.6 + _hash_roll(f"wind:{day}:{block}") * 2.0

    label, icon = WEATHER_LABELS[kind]
    return {
        "kind": kind,
        "label": label,
        "icon": icon,
        "temp": round(temp, 1),
        "wind": round(wind, 1),
        "wet": kind in ("rain", "heavy_rain"),
        "block": block,
        "day": day,
    }


def mood_for(zone, energy, affection, inside):
    if zone == "apartment" and inside:
        return "窝在房间里"
    if energy < 24:
        return "有点困了"
    if affection > 85:
        return "想黏着你"
    if inside:
        return "慢慢逛着"
    if zone == "park":
        return "在看樱花"
    if zone == "shrine":
        return "在参拜"
    if zone == "station":
        return "在等电车"
    if zone == "street":
        return "慢吞吞地走着"
    return "在发呆"


class TownSim:
    def __init__(self):
        self.lock = threading.RLock()
        clock = datetime.now()
        self.hour = clock.hour + clock.minute / 60 + clock.second / 3600
        self.day = clock.timetuple().tm_yday
        self.zone = "street"
        self.inside = None
        self.pose = "walk"
        self.doing = "在街上慢慢走"
        self.affection = 62.0
        self.energy = 80.0
        self.updated = time.time()
        self.page_at = 0.0
        self.page_payload = {}
        self.travel = None
        self.sleep_after = 0.0
        self.seq = 0
        self.last_hour = self.hour
        self.manual_until = 0.0
        self.auto_move = None
        self.auto_slot = None
        self.life_path = LIFE_STATE_PATH
        self.life_mtime = 0.0
        self.life_checked = 0.0
        self.life_segment = {}
        self.outfit = ""
        self.mood = ""
        self.sleeping = False
        self.money = 3200
        self.satiety = 74.0
        self.inventory = {"onigiri": 1, "cup_noodle": 2}
        self.transactions = []
        self.working = False
        self.furniture = ""
        self.work_start = 0.0
        self.work_until = 0.0
        self.work_wage = 650
        self.work_cool_until = 0.0
        self.eat_until = 0.0
        self.boot_until = time.time() + 6.0
        self._last_state_save = 0.0
        self._load_economy()
        self.people = self._make_people(4)

    @staticmethod
    def _make_people(count):
        names = set()
        result = []
        while len(result) < count:
            name = f"{random.choice(FAMILY)} {random.choice(GIVEN)}"
            if name in names:
                continue
            names.add(name)
            result.append(name)
        return result

    def _load_economy(self):
        try:
            data = json.loads(ECONOMY_PATH.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            return
        if not isinstance(data, dict):
            return
        try:
            self.money = max(0, int(data.get("money", self.money)))
            self.satiety = max(0.0, min(100.0, float(data.get("satiety", self.satiety))))
        except (TypeError, ValueError):
            pass
        inventory = data.get("inventory")
        if isinstance(inventory, dict):
            self.inventory = {
                str(key): max(0, int(value))
                for key, value in inventory.items()
                if key in FOODS and isinstance(value, (int, float))
            }
        transactions = data.get("transactions")
        if isinstance(transactions, list):
            cleaned = []
            for item in transactions[-30:]:
                if not isinstance(item, dict):
                    continue
                if cleaned:
                    last = cleaned[-1]
                    if (
                        item.get("kind") in ("feed", "eat")
                        and last.get("kind") == item.get("kind")
                        and last.get("name") == item.get("name")
                        and abs(
                            int(item.get("ts") or 0)
                            - int(last.get("ts") or 0)
                        )
                        < 30
                    ):
                        continue
                cleaned.append(item)
            self.transactions = cleaned

        # 恢复她上次停下来的样子，插件重载后不用重新排一遍生活
        zone = data.get("zone")
        if zone in PLACES:
            self.zone = zone
        inside = data.get("inside")
        if isinstance(inside, str) and inside in PLACES:
            self.inside = inside
        elif inside is None:
            self.inside = None
        pose = data.get("pose")
        if pose in ("stand", "sit", "lie", "eat", "walk"):
            self.pose = pose
        for key in ("doing", "outfit", "mood"):
            value = data.get(key)
            if isinstance(value, str):
                setattr(self, key, value)
        furniture = data.get("furniture")
        if isinstance(furniture, str):
            self.furniture = furniture
        self.sleeping = bool(data.get("sleeping", self.sleeping))
        try:
            self.affection = max(
                0.0, min(100.0, float(data.get("affection", self.affection)))
            )
            self.energy = max(0.0, min(100.0, float(data.get("energy", self.energy))))
        except (TypeError, ValueError):
            pass
        auto_slot = data.get("auto_slot")
        if isinstance(auto_slot, list) and len(auto_slot) == 2:
            self.auto_slot = (str(auto_slot[0]), str(auto_slot[1]))
        if self.pose == "walk" and not self.working:
            self.pose = "stand"
            self.auto_slot = None

        now = time.time()
        try:
            manual_until = float(data.get("manual_until") or 0)
            if manual_until > now:
                self.manual_until = manual_until
            eat_until = float(data.get("eat_until") or 0)
            if eat_until > now:
                self.eat_until = eat_until
            work_cool_until = float(data.get("work_cool_until") or 0)
            if work_cool_until > now:
                self.work_cool_until = work_cool_until
        except (TypeError, ValueError):
            pass

        if data.get("working"):
            try:
                work_until = float(data.get("work_until") or 0)
                wage = max(0, int(data.get("work_wage") or 650))
            except (TypeError, ValueError):
                work_until, wage = 0.0, 650
            if work_until > now:
                self.working = True
                self.work_until = work_until
                self.work_wage = wage
                self.zone = "konbini"
                self.inside = "konbini"
                self.pose = "stand"
                self.sleeping = False
                self.auto_slot = None
                self.doing = "在潮风便利店打工"
            else:
                # 停机期间班已经上完，补发工资
                self.money += wage
                self.work_cool_until = now + 1800
                self._add_transaction(
                    "work", "便利店打工", wage, "打工结束，补发了工资"
                )

    def _save_economy(self):
        try:
            ECONOMY_PATH.parent.mkdir(parents=True, exist_ok=True)
            ECONOMY_PATH.write_text(
                json.dumps(
                    {
                        "money": self.money,
                        "satiety": round(self.satiety, 1),
                        "inventory": self.inventory,
                        "transactions": self.transactions[-30:],
                        "zone": self.zone,
                        "inside": self.inside,
                        "pose": self.pose,
                        "doing": self.doing,
                        "outfit": self.outfit,
                        "mood": self.mood,
                        "furniture": self.furniture,
                        "sleeping": self.sleeping,
                        "affection": round(self.affection, 1),
                        "energy": round(self.energy, 1),
                        "auto_slot": list(self.auto_slot) if self.auto_slot else None,
                        "manual_until": self.manual_until,
                        "eat_until": self.eat_until,
                        "working": self.working,
                        "work_until": self.work_until,
                        "work_wage": self.work_wage,
                        "work_cool_until": self.work_cool_until,
                        "saved_at": int(time.time()),
                    },
                    ensure_ascii=False,
                ),
                encoding="utf-8",
            )
        except OSError:
            pass

    def _add_transaction(self, kind, name, amount, note=""):
        now = int(time.time())
        if kind in ("feed", "eat") and self.transactions:
            last = self.transactions[-1]
            if (
                last.get("kind") == kind
                and last.get("name") == name
                and now - int(last.get("ts") or 0) < 30
            ):
                return
        self.transactions.append(
            {
                "ts": now,
                "day": self.day,
                "time": hour_text(self.hour),
                "kind": kind,
                "name": name,
                "amount": int(amount),
                "note": note,
            }
        )
        self.transactions = self.transactions[-30:]

    def _sync_clock(self):
        now = time.time()
        dt = max(0.0, now - self.updated)
        self.updated = now
        clock = datetime.now()
        self.hour = clock.hour + clock.minute / 60 + clock.second / 3600
        self.day = clock.timetuple().tm_yday
        self.last_hour = self.hour
        if dt:
            self.energy = max(0.0, self.energy - dt * 0.012)
            self.satiety = max(0.0, self.satiety - dt * 0.008)
        return now

    def _consume(self, food, source="auto"):
        item = FOODS[food]
        if self.inventory.get(food, 0) > 0:
            self.inventory[food] -= 1
        self.satiety = min(100.0, self.satiety + item["satiety"])
        self.energy = min(100.0, self.energy + item.get("energy", 0))
        self._add_transaction(
            "eat", item["name"], 0, "自己吃掉了" if source == "auto" else "吃掉了"
        )
        self.eat_until = time.time() + 50
        self.auto_slot = None
        self.pose = "eat"
        self.sleeping = False
        self.doing = f"在吃{item['name']}"
        self._save_economy()
        self._send_auto("pose", self.zone, "eat", self.doing, False)

    def _auto_eat(self, now):
        food = next(
            (
                key
                for key in ("bento", "onigiri", "bread", "ramen", "cake", "cup_noodle")
                if self.inventory.get(key, 0) > 0
            ),
            "",
        )
        if not food:
            if self.money >= FOODS["onigiri"]["price"]:
                food = "onigiri"
                self.money -= FOODS[food]["price"]
                self._add_transaction(
                    "buy", FOODS[food]["name"], -FOODS[food]["price"], "饿了，在便利店买了饭团"
                )
            else:
                food = "cup_noodle"
                self.inventory["cup_noodle"] = self.inventory.get("cup_noodle", 0) + 1
        self._consume(food)

    def _economy_tick(self, now):
        if now < self.boot_until:
            return
        if self.working:
            if now >= self.work_until:
                self._finish_work(now)
            return
        if now < self.manual_until or self.travel or self.sleep_after or self.sleeping:
            return
        if self.satiety < 34:
            self._auto_eat(now)
            return
        if (
            self.money < 400
            and 9 <= self.hour < 18
            and self.energy > 25
            and self.satiety > 20
            and now >= self.work_cool_until
        ):
            self.start_work(10, auto=True)

    def start_work(self, minutes=10, auto=False):
        with self.lock:
            now = self._sync_clock()
            if self.working:
                return {"ok": False, "msg": "已经在打工了", "economy": self.economy_payload()}
            try:
                minutes = float(minutes or 10)
            except (TypeError, ValueError):
                minutes = 10.0
            minutes = max(1.0, min(30.0, minutes))
            self.working = True
            self.work_start = now
            self.work_until = now + minutes * 60
            self.work_wage = int(round(650 * minutes / 10))
            self.auto_slot = None
            self.eat_until = 0.0
            self.sleeping = False
            self.pose = "stand"
            self.zone = "konbini"
            self.inside = "konbini"
            self.doing = "在潮风便利店打工"
            self._save_economy()
            self._send_auto("go", "konbini", "stand", self.doing, False, working=True)
            return {
                "ok": True,
                "msg": f"去便利店打工 {int(minutes)} 分钟，工资 ¥{self.work_wage}",
                "economy": self.economy_payload(),
            }

    def _finish_work(self, now):
        self.working = False
        wage = int(self.work_wage)
        self.money += wage
        self.energy = max(0.0, self.energy - 15)
        self.affection = min(100.0, self.affection + 1)
        self.work_cool_until = now + 1800
        self._add_transaction("work", "便利店打工", wage, "打工结束，领到了工资")
        self.doing = "刚下班，在便利店门口伸懒腰"
        self.pose = "stand"
        self.auto_slot = None
        self._save_economy()
        self._send_auto("pose", "konbini", "stand", self.doing, False, working=False)

    def buy_food(self, food, qty=1):
        with self.lock:
            key = str(food or "").strip().lower()
            if key not in FOODS:
                raise ValueError("没有这种食物")
            try:
                qty = int(qty)
            except (TypeError, ValueError):
                qty = 1
            qty = max(1, min(10, qty))
            title = FOODS[key]["name"]
            self._sync_clock()
            cost = FOODS[key]["price"] * qty
            if cost > self.money:
                return {
                    "ok": False,
                    "msg": f"钱不够，{title}×{qty}要 ¥{cost}",
                    "economy": self.economy_payload(),
                }
            self.money -= cost
            self.inventory[key] = self.inventory.get(key, 0) + qty
            self._add_transaction("buy", title, -cost, f"买了{qty}个{title}")
            self._save_economy()
            return {
                "ok": True,
                "msg": f"买了{title}×{qty}，花了 ¥{cost}",
                "economy": self.economy_payload(),
            }

    def feed_food(self, food="", source="user"):
        with self.lock:
            self._sync_clock()
            key = str(food or "").strip().lower()
            if key not in FOODS:
                key = next(
                    (
                        item
                        for item in ("onigiri", "bento", "bread", "ramen", "cake", "cup_noodle")
                        if self.inventory.get(item, 0) > 0
                    ),
                    "onigiri",
                )
            item = FOODS[key]
            if self.inventory.get(key, 0) > 0:
                self.inventory[key] = max(0, self.inventory[key] - 1)
                note = f"{'你喂她' if source == 'user' else '她'}吃了{item['name']}"
            elif source == "user":
                note = f"你请她吃了{item['name']}"
            else:
                note = f"她自己弄到了{item['name']}，吃掉了"
            self.satiety = min(100.0, self.satiety + item["satiety"])
            self.energy = min(100.0, self.energy + item.get("energy", 0))
            self.affection = min(
                100.0, self.affection + (2 if source == "user" else 0.5)
            )
            self.eat_until = time.time() + 50
            self.auto_slot = None
            self.travel = None
            self.pose = "eat"
            self.sleeping = False
            self.doing = f"在吃{item['name']}"
            self._add_transaction(
                "feed" if source == "user" else "eat", item["name"], 0, note
            )
            self._save_economy()
            self._send_auto("pose", self.zone, "eat", self.doing, False)
            return {
                "ok": True,
                "msg": f"{note}，饱食度 {round(self.satiety)}",
                "economy": self.economy_payload(),
            }

    def economy_payload(self):
        with self.lock:
            now = time.time()
            inventory = [
                {"key": key, "name": FOODS[key]["name"], "count": count}
                for key, count in self.inventory.items()
                if key in FOODS and count > 0
            ]
            foods = [
                {
                    "key": key,
                    "name": item["name"],
                    "price": item["price"],
                    "satiety": item["satiety"],
                    "energy": item.get("energy", 0),
                }
                for key, item in FOODS.items()
            ]
            today_earned = sum(
                item["amount"]
                for item in self.transactions
                if item.get("day") == self.day and int(item.get("amount") or 0) > 0
            )
            today_spent = -sum(
                item["amount"]
                for item in self.transactions
                if item.get("day") == self.day and int(item.get("amount") or 0) < 0
            )
            return {
                "ok": True,
                "money": int(self.money),
                "satiety": round(self.satiety),
                "energy": round(self.energy),
                "working": self.working,
                "work_remaining": max(0, int(self.work_until - now)) if self.working else 0,
                "inventory": inventory,
                "foods": foods,
                "transactions": list(reversed(self.transactions[-10:])),
                "today": {"earned": today_earned, "spent": today_spent},
                "weather": weather_at(self.day, self.hour),
            }

    def weather_payload(self):
        with self.lock:
            info = weather_at(self.day, self.hour)
            info["hourText"] = hour_text(self.hour)
            info["ok"] = True
            return info

    def _resolve(self, zone):
        zone = str(zone or "").strip().lower()
        zone = ALIASES.get(zone, zone)
        return zone if zone in PLACES else "street"

    def _tick(self):
        now = self._sync_clock()
        if self.travel and now >= self.travel["finish"]:
            zone = self.travel["zone"]
            self.zone = zone
            self.inside = None if zone in OUTSIDE else zone
            self.pose = self.travel.get("pose", "stand")
            self.sleeping = bool(self.travel.get("sleeping", False))
            self.doing = self.travel.get("doing") or f"在{PLACES[zone][0]}里"
            self.travel = None
        if self.sleep_after and now >= self.sleep_after:
            self.sleep_after = 0.0
            self.zone = "apartment"
            self.inside = "apartment"
            self.pose = "lie"
            self.doing = "在房间的床上睡着了"
            self.energy = 100.0
        if self.eat_until and now >= self.eat_until:
            self.eat_until = 0.0
            self.auto_slot = None
        self._economy_tick(now)
        self._auto_schedule(now)
        if now - self._last_state_save >= 5:
            self._last_state_save = now
            self._save_economy()

    def _read_life_segment(self, now):
        """读动态生活插件的当日时间线，20 秒最多看一次文件。"""
        if self.life_path is None:
            return {}
        if now - self.life_checked < 20 and self.life_segment:
            return self.life_segment
        self.life_checked = now
        try:
            mtime = self.life_path.stat().st_mtime
        except OSError:
            self.life_segment = {}
            return {}
        if self.life_segment and mtime == self.life_mtime:
            return self.life_segment
        try:
            data = json.loads(self.life_path.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            self.life_segment = {}
            return {}
        timeline = data.get("timeline") or []
        if not isinstance(timeline, list) or not timeline:
            self.life_segment = {}
            return {}
        label = HOUR_TO_SEGMENT.get(int(self.hour), "深夜")
        segment = next(
            (
                item
                for item in timeline
                if isinstance(item, dict) and item.get("time") == label
            ),
            None,
        )
        if not isinstance(segment, dict):
            segment = timeline[0] if isinstance(timeline[0], dict) else {}
        self.life_mtime = mtime
        self.life_segment = dict(segment)
        self.life_segment["time_label"] = label
        self.life_segment["date"] = data.get("date", "")
        self.life_segment["style_summary"] = data.get("style_summary", "")
        return self.life_segment

    @staticmethod
    def _life_pose(segment):
        location = str(segment.get("location") or "")
        schedule = str(segment.get("schedule") or "")
        text = f"{location}{schedule}"
        zone = ""
        for words, candidate in LIFE_LOCATION_RULES:
            if any(word in location for word in words):
                zone = candidate
                break
        if not zone:
            for words, candidate in LIFE_LOCATION_RULES:
                if any(word in text for word in words):
                    zone = candidate
                    break
        if not zone:
            zone = "apartment"

        sleeping = (
            zone == "apartment"
            and any(
                word in schedule
                for word in ("熟睡", "被窝", "钻进被窝", "睡着了", "睡下")
            )
            and "睡醒" not in schedule
        )
        if sleeping:
            return zone, "lie", True

        strong_eat = any(
            word in schedule
            for word in (
                "煮了",
                "当午饭",
                "当晚饭",
                "吃午饭",
                "吃晚饭",
                "吃早餐",
                "吃点心",
                "零食",
                "汤面",
            )
        )
        weak_eat = any(
            word in schedule for word in ("吃饭", "早饭", "晚饭")
        ) and not any(
            word in schedule
            for word in ("问他", "查岗", "念叨他", "叮嘱他", "有没有好好吃")
        )
        her_eat = strong_eat or weak_eat
        if zone in ("ramen", "cafe", "bakery") and "吃" in text:
            her_eat = True
        if her_eat:
            pose = "eat"
        elif zone in ("street", "park", "konbini", "shrine", "station"):
            pose = "walk"
        elif zone in (
            "library",
            "bookstore",
            "cafe",
            "post",
            "clinic",
            "school",
            "bakery",
            "ramen",
        ):
            pose = "sit"
        elif zone == "apartment" and any(
            word in text
            for word in ("看书", "翻书", "追番", "沙发", "聊天", "休息", "看视频")
        ):
            pose = "sit"
        else:
            pose = "stand"
        return zone, pose, False

    def _life_slot(self, now):
        segment = self._read_life_segment(now)
        if not segment:
            return None
        zone, pose, sleeping = self._life_pose(segment)
        doing = str(segment.get("schedule") or "").strip()
        outfit = str(segment.get("outfit") or "").strip()
        mood = str(segment.get("mood") or "").strip()
        key = (segment.get("time_label"), doing[:60])
        return zone, pose, doing, sleeping, outfit, mood, key

    def _slot_for_hour(self, hour):
        if 6.5 <= hour < 9:
            return ("cafe", "sit", "在咖啡店吃早餐")
        if 9 <= hour < 12:
            return ("street", "walk", "在街上慢慢散步")
        if 12 <= hour < 13.5:
            return ("ramen", "eat", "在拉面店吃午饭")
        if 13.5 <= hour < 17:
            return ("library", "sit", "在图书馆看书")
        if 17 <= hour < 19:
            return ("shrine", "walk", "在神社参拜")
        if 19 <= hour < 21.5:
            return ("konbini", "walk", "在便利店挑晚饭")
        if 21.5 <= hour < 23:
            return ("apartment", "sit", "在房间里休息")
        return ("apartment", "lie", "在房间的床上睡着了")

    def _send_auto(self, action, zone, pose, doing, sleeping, outfit="", mood="", working=None):
        if not callable(self.auto_move):
            return
        payload = {
            "action": action,
            "zone": zone,
            "pose": pose,
            "doing": doing,
            "sleeping": sleeping,
            "outfit": outfit,
            "mood": mood,
        }
        if working is not None:
            payload["working"] = bool(working)
        try:
            self.auto_move(payload)
        except Exception:
            pass

    def _auto_schedule(self, now):
        """不靠对话，按现实时间自己过日子；优先跟动态生活插件的时间线。"""
        if now < self.boot_until:
            return
        if (
            now < self.manual_until
            or self.travel
            or self.sleep_after
            or self.working
            or now < self.eat_until
        ):
            return

        life = self._life_slot(now)
        if life:
            zone, pose, doing, sleeping, outfit, mood, key = life
            self.outfit = outfit or self.outfit
            self.mood = mood or self.mood
            if key == self.auto_slot and not self.travel:
                return
            if self.zone == zone and not self.travel:
                self.auto_slot = key
                self.furniture = ""
                self.pose = pose
                self.sleeping = sleeping
                self.doing = doing or self.doing
                self._send_auto(
                    "pose", zone, pose, doing, sleeping, outfit, mood
                )
                return
            self.auto_slot = key
            self.furniture = ""
            self.sleeping = False
            self.travel = {
                "zone": zone,
                "finish": now + (2.0 if zone in OUTSIDE else 8.0),
                "pose": pose,
                "doing": doing,
                "sleeping": sleeping,
            }
            self.pose = "walk"
            self.doing = f"正要去{PLACES[zone][0]}"
            self._send_auto("go", zone, pose, doing, sleeping, outfit, mood)
            return

        zone, pose, doing = self._slot_for_hour(self.hour)
        sleeping = pose == "lie"
        key = (zone, pose)
        if key == self.auto_slot:
            return
        self.auto_slot = key
        self.furniture = ""
        if self.zone == zone and not self.travel:
            self.pose = pose
            self.sleeping = sleeping
            self.doing = doing
            self._send_auto("pose", zone, pose, doing, sleeping)
            return
        self.sleeping = False
        self.travel = {
            "zone": zone,
            "finish": now + (2.0 if zone in OUTSIDE else 8.0),
            "pose": pose,
            "doing": doing,
            "sleeping": sleeping,
        }
        self.pose = "walk"
        self.doing = f"正要去{PLACES[zone][0]}"
        self._send_auto("go", zone, pose, doing, sleeping)

    def page_report(self, payload):
        if not isinstance(payload, dict):
            return
        if payload.get("debug"):
            # 调试页面只负责截图，不把临时坐标写进常驻世界
            return
        if payload.get("page_version") != PAGE_VERSION:
            # 旧页面不再有权限改写常驻世界，刷新后才会重新接入
            return
        with self.lock:
            now = time.time()
            self.page_at = now
            self.page_payload = dict(payload)
            try:
                if payload.get("hour") is not None:
                    self.hour = float(payload["hour"]) % 24
                    self.last_hour = self.hour
            except (TypeError, ValueError):
                pass
            inside = payload.get("inside")
            location = str(payload.get("location") or "")
            if inside in PLACES:
                self.zone = inside
                self.inside = None if inside in OUTSIDE else inside
            elif inside in (None, ""):
                self.inside = None
                self.zone = LOCATION_ZONES.get(location, "street")
                if self.zone == "street":
                    for name, key in LOCATION_ZONES.items():
                        if name and name in location:
                            self.zone = key
                            break
            feeling = payload.get("feeling") or {}
            try:
                if feeling.get("affection") is not None:
                    self.affection = float(feeling["affection"])
                if feeling.get("energy") is not None:
                    self.energy = float(feeling["energy"])
            except (TypeError, ValueError):
                pass
            manual = time.time() < self.manual_until
            if payload.get("location") and not self.life_segment:
                self.doing = str(payload["location"])
            if payload.get("doing") and (manual or not self.life_segment):
                self.doing = str(payload["doing"])
            if payload.get("outfit") and (manual or not self.life_segment):
                self.outfit = str(payload["outfit"])
            if payload.get("sleeping") is not None and (
                manual or not self.life_segment
            ):
                self.sleeping = bool(payload["sleeping"])
            if payload.get("mood_text") and (manual or not self.life_segment):
                self.mood = str(payload["mood_text"])
            if payload.get("pose") and (manual or not self.life_segment):
                pose = str(payload["pose"])
                if pose in ("stand", "sit", "lie", "eat", "walk"):
                    self.pose = pose
            if not self.working and "furniture" in payload:
                self.furniture = str(payload.get("furniture") or "")
                if self.furniture:
                    self.manual_until = time.time() + 900
                    self.auto_slot = None
                    if payload.get("pose") in ("stand", "sit", "lie", "eat", "walk"):
                        self.pose = payload["pose"]
                    if payload.get("doing"):
                        self.doing = str(payload["doing"])
                    self.sleeping = bool(payload.get("sleeping"))
            if self.working:
                # 打工时以收银台为准，页面还没走回来也不要让她“躺回床上”
                self.zone = "konbini"
                self.inside = "konbini"
                self.pose = "stand"
                self.doing = "在潮风便利店打工"
                self.sleeping = False

    def command(self, action, zone="", pose="", doing="", sleeping=None, furniture=""):
        with self.lock:
            self._tick()
            if action in ("go", "pose", "sleep", "wake", "furniture"):
                self.manual_until = time.time() + 900
                self.working = False
                self.eat_until = 0.0
            if action in ("go", "pose", "sleep", "wake"):
                self.furniture = ""
            if action == "go":
                target = self._resolve(zone)
                self.travel = {
                    "zone": target,
                    "finish": time.time() + (1.2 if target == self.zone else 6.0),
                    "pose": pose or "walk",
                    "doing": doing or f"去{PLACES[target][0]}",
                }
                self.pose = "walk"
                self.sleeping = False
                self.doing = doing or f"正在去{PLACES[target][0]}的路上"
                self.sleep_after = 0.0
            elif action == "sleep":
                self.sleeping = True
                self.travel = {
                    "zone": "apartment",
                    "finish": time.time() + 4.0,
                    "pose": "stand",
                    "doing": "回公寓睡觉",
                }
                self.sleep_after = time.time() + 6.0
                self.doing = "回公寓睡觉"
            elif action == "wake":
                self.pose = "stand"
                self.inside = "apartment"
                self.zone = "apartment"
                self.sleeping = False
                self.doing = "在房间里醒来"
                self.sleep_after = 0.0
            elif action == "pose":
                if pose in ("stand", "sit", "lie", "eat"):
                    self.pose = pose
                self.sleeping = False
                if doing:
                    self.doing = doing
            elif action == "furniture":
                if furniture:
                    self.furniture = furniture
                if pose in ("stand", "sit", "lie", "eat"):
                    self.pose = pose
                self.sleeping = bool(sleeping)
                if doing:
                    self.doing = doing
                self.travel = None
                self.auto_slot = None
            elif action == "clear":
                self.pose = "stand"
                self.sleeping = False
                self.travel = None
                self.sleep_after = 0.0
                self.furniture = ""
            elif action == "release":
                self.pose = "stand"
                self.sleeping = False
                self.travel = None
                self.sleep_after = 0.0
                self.eat_until = 0.0
                self.manual_until = 0.0
                self.auto_slot = None
                self.furniture = ""
                self.doing = "起来活动一下"
            self._save_economy()

    def interact(self, action):
        with self.lock:
            self._tick()
            gains = {
                "pet": (4, 2),
                "feed": (3, 16),
                "hug": (6, 0),
                "tease": (0, 0),
                "wake": (0, 0),
                "pickup": (0, 0),
                "putdown": (0, 0),
            }
            affection, energy = gains.get(str(action or ""), (0, 0))
            self.affection = max(0.0, min(100.0, self.affection + affection))
            self.energy = max(0.0, min(100.0, self.energy + energy))
            if action == "feed":
                self.satiety = min(100.0, self.satiety + 2)
                self.eat_until = time.time() + 40
                self.auto_slot = None
                self.doing = "在吃点东西"
                self._save_economy()
            elif action == "pet":
                self.doing = "被摸了摸头"

    def perceive(self):
        with self.lock:
            self._tick()
            now = time.time()
            if self.page_payload and now - self.page_at < 30:
                data = dict(self.page_payload)
                if self.life_segment and now >= self.manual_until:
                    page_sleeping = bool(self.page_payload.get("sleeping"))
                    page_doing = str(self.page_payload.get("doing") or "")
                    data["doing"] = self.doing
                    data["outfit"] = self.outfit
                    data["sleeping"] = self.sleeping
                    data["mood_text"] = self.mood
                    data["pose"] = self.pose
                    feeling = dict(data.get("feeling") or {})
                    feeling["mood"] = (
                        "睡着了" if self.sleeping else (self.mood or "平静")
                    )
                    data["feeling"] = feeling
                    if page_sleeping != self.sleeping or (
                        self.doing and page_doing and page_doing != self.doing
                    ):
                        location = data.get("location") or "她的房间"
                        phase = data.get("phase") or ""
                        if self.sleeping:
                            data["text"] = (
                                f"{phase}的{location}，她正蜷在被窝里睡着，呼吸很轻。"
                            )
                        else:
                            data["text"] = (
                                f"{phase}的{location}，她此刻："
                                f"{self.doing[:100].rstrip('。')}。"
                            )
                        if self.outfit:
                            data["text"] += f"她穿着{self.outfit}。"
                info = weather_at(self.day, self.hour)
                night = self.hour >= 18.4 or self.hour < 5.5
                data["weather"] = (
                    f"{info['label']} {info['temp']}°C"
                    + (" · 夜" if night else "")
                )
                data["weather_kind"] = info["kind"]
                data["weather_temp"] = info["temp"]
                data["weather_wind"] = info["wind"]
                data["weather_info"] = info
                data["economy"] = {
                    "money": int(self.money),
                    "satiety": round(self.satiety),
                    "working": self.working,
                    "inventory": {
                        key: count for key, count in self.inventory.items() if count > 0
                    },
                }
                data["sleeping"] = self.sleeping
                data["furniture"] = self.furniture
                data["working"] = self.working
                data["ok"] = True
                data["source"] = "page"
                data["age_seconds"] = round(now - self.page_at, 1)
                return data

            self.seq += 1
            zone = self._resolve(self.zone)
            place = PLACES[zone]
            phase = phase_name(self.hour)
            clock = hour_text(self.hour)
            night = self.hour >= 18.4 or self.hour < 5.5
            weather_info = weather_at(self.day, self.hour)
            weather = (
                f"{weather_info['label']} {weather_info['temp']}°C"
                + (" · 夜" if night else "")
            )
            mood = "睡着了" if self.sleeping else mood_for(
                zone, self.energy, self.affection, self.inside
            )
            inside = zone if zone not in OUTSIDE else None

            if self.travel:
                target = self.travel["zone"]
                location = f"去{PLACES[target][0]}的路上"
                front = {"label": PLACES[target][0], "distance": 6.0}
                nearby = [
                    {"label": "樱花树", "kind": "sakura", "distance": 3.2},
                    {"label": "路灯", "kind": "lamp", "distance": 4.1},
                ]
                text = (
                    f"{phase}，{location}。{place[1]}"
                    f"她正朝着{PLACES[target][0]}走"
                )
            else:
                location = place[0]
                front = None if inside else {"label": place[2], "distance": 2.4}
                nearby = [] if inside else [
                    {"label": label, "kind": "prop", "distance": round(2.0 + i * 1.3, 1)}
                    for i, label in enumerate(place[3])
                ]
                text = f"{phase}的{location}，{place[1]}"
                if front:
                    text += f"正前方是{front['label']}（大约{front['distance']}米）"
                if nearby:
                    text += "，身边有" + "、".join(item["label"] for item in nearby)
                text = text.rstrip("。") + "。"
                if self.inside:
                    text += f"她此刻在{location}，{mood}"
                else:
                    text += f"她现在{mood}"

            people = []
            if not inside:
                picks = random.sample(self.people, k=min(2, len(self.people)))
                people = [
                    {"name": name, "distance": round(3.5 + i * 2.2, 1)}
                    for i, name in enumerate(picks)
                ]
                if people:
                    text += "，附近的人：" + "、".join(
                        f"{item['name']}（{item['distance']}米）" for item in people
                    )
            text += f"。心情指数{round(self.affection)}，体力{round(self.energy)}。"
            text += (
                f"现在外面{weather_info['label']}，气温{weather_info['temp']}℃，"
                f"风{weather_info['wind']}米每秒。"
            )
            if self.sleeping:
                text += "她正蜷在被窝里睡着，呼吸很轻。"
            elif self.doing and self.life_segment:
                text += f"她此刻：{self.doing[:100]}。"
            if self.outfit and len(text) < 190:
                text += f"她穿着{self.outfit}。"
            if weather_info["wet"] and not self.inside:
                text += "她撑着一把透明的小伞。"
            if night and not self.sleeping:
                text += "街灯已经亮起来了。"

            return {
                "ts": int(now),
                "seq": self.seq,
                "mode": "interior" if inside else "third-person",
                "inside": inside,
                "location": location,
                "phase": phase,
                "hour": round(self.hour, 2),
                "hourText": clock,
                "weather": weather,
                "weather_kind": weather_info["kind"],
                "weather_temp": weather_info["temp"],
                "weather_wind": weather_info["wind"],
                "weather_info": weather_info,
                "facing": "前方",
                "front": front,
                "nearby": nearby,
                "people": people,
                "doing": self.doing,
                "outfit": self.outfit,
                "sleeping": self.sleeping,
                "working": self.working,
                "furniture": self.furniture,
                "mood_text": self.mood,
                "pose": self.pose,
                "economy": {
                    "money": int(self.money),
                    "satiety": round(self.satiety),
                    "working": self.working,
                    "inventory": {
                        key: count for key, count in self.inventory.items() if count > 0
                    },
                },
                "feeling": {
                    "mood": mood,
                    "affection": round(self.affection),
                    "energy": round(self.energy),
                },
                "text": text,
                "source": "sim",
                "simulated": True,
                "age_seconds": 0,
                "ok": True,
            }

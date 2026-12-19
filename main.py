# -*- coding: utf-8 -*-
"""小世界连接器 — 让她知道自己在哪，也能自己走过去。

数据流：
    她的大脑 ← 世界状态注入（/state）
    小世界   ← 动作指令（/command）
    第二天的记忆 ← 最近 36 小时活动 + livingmemory

只读取小世界服务，不修改 humanoid_core / dynamic_life_state 的任何文件。
"""

import asyncio
import json
import logging
import os
import re
import socket
import subprocess
import sys
import time
from datetime import datetime, timedelta
from pathlib import Path
from urllib.parse import urlparse

import astrbot.api.message_components as Comp
from astrbot.api.event import filter, AstrMessageEvent, MessageChain
from astrbot.api.provider import ProviderRequest
from astrbot.api.star import Context, Star, StarTools, register

from .world_client import WorldClient, WorldUnavailable

logger = logging.getLogger("astrbot_plugin_her_world_link")

PLUGIN_NAME = "astrbot_plugin_her_world_link"
PLUGIN_VERSION = "1.6.0"
WORLD_MARKER = "[HER-WORLD]"

ZONE_NAMES = {
    "bedroom": "卧室",
    "living": "客厅",
    "kitchen": "厨房",
    "street": "街道",
    "konbini": "便利店",
    "kfc": "KFC",
    "school": "学校",
    "park": "公园",
    "station": "车站",
    "shrine": "神社",
    "cafe": "咖啡店",
    "bookstore": "书店",
    "bakery": "面包店",
    "flower": "花店",
    "pharmacy": "药局",
    "ramen": "拉面店",
    "post": "邮局",
    "clinic": "诊所",
    "library": "图书馆",
    "apartment": "公寓",
}

ZONE_KEYWORDS = {
    "bedroom": ("卧室", "房间", "床", "睡觉"),
    "living": ("客厅", "沙发", "电视"),
    "kitchen": ("厨房", "吃饭", "饭桌", "餐桌", "做饭"),
    "street": ("街道", "街上", "出门", "外面", "逛街"),
    "konbini": ("便利店", "便利屋", "罗森", "全家"),
    "kfc": ("kfc", "肯德基", "炸鸡"),
    "school": ("学校", "教室", "上课", "校园"),
    "park": ("公园", "草地", "长椅"),
    "station": ("车站", "站台", "电车", "地铁"),
    "shrine": ("神社", "鸟居", "参拜"),
    "cafe": ("咖啡店", "咖啡馆", "喫茶", "咖啡"),
    "bookstore": ("书店", "书屋", "本屋", "买书"),
    "bakery": ("面包店", "面包房", "烘焙", "买面包"),
    "flower": ("花店", "花屋", "买花"),
    "pharmacy": ("药局", "药店", "药房", "买药"),
    "ramen": ("拉面店", "拉面", "拉麺", "面馆", "吃面"),
    "post": ("邮局", "郵便", "寄信", "寄包裹"),
    "clinic": ("诊所", "医院", "看病", "诊疗所"),
    "library": ("图书馆", "图书室", "借书"),
    "apartment": ("公寓", "她的房间", "回房间", "回家"),
}

INTERACTION_WORDS = {
    "pet": "摸了摸你的头",
    "tease": "戳了戳你的脸",
    "pickup": "把你抱了起来",
    "putdown": "把你放了下来",
    "feed": "喂你吃了点东西",
    "hug": "抱了抱你",
    "wake": "把还在睡的你叫醒了",
}

INTERACTION_MEMORY = {
    "pet": "在{user}面前被摸了摸头。",
    "tease": "被{user}戳了戳脸。",
    "pickup": "被{user}抱了起来。",
    "putdown": "被{user}放了下来。",
    "feed": "被{user}喂了点东西。",
    "hug": "被{user}抱了抱。",
    "wake": "被{user}叫醒了。",
}

PROACTIVE_REACTIONS = {
    "pet": "喵……你摸到我的耳朵了。",
    "tease": "别戳啦，会痒的。",
    "pickup": "哇——先放我下来啦。",
    "putdown": "呼，落地了。",
    "feed": "谢谢，我开动了。",
    "hug": "诶……抱紧一点也可以。",
    "wake": "唔……我醒了。",
}


POSE_NAMES = {
    "stand": "站着",
    "lie": "躺着",
    "sit": "坐着",
    "eat": "吃饭",
    "walk": "走着",
    "picked": "被抱着",
}

POSE_KEYWORDS = {
    "stand": ("站", "站起"),
    "lie": ("躺", "睡"),
    "sit": ("坐",),
    "eat": ("吃", "饭"),
    "walk": ("走", "逛"),
}

SAFE_REPLACEMENTS = (
    ("函数", "判断"),
    ("评分", "判断"),
    ("打分", "判断"),
    ("算法", "做法"),
    ("插件", "设置"),
    ("程序", "我"),
)

FOOD_NAMES = {
    "onigiri": "饭团",
    "bento": "便当",
    "bread": "面包",
    "ramen": "拉面",
    "cake": "小蛋糕",
    "icecream": "冰淇淋",
    "coffee": "咖啡",
    "cup_noodle": "杯面",
}

FOOD_KEYWORDS = {
    "onigiri": ("饭团", "飯糰", "おにぎり", "饭糰"),
    "bento": ("便当", "便當", "盒饭", "弁当"),
    "bread": ("面包", "麵包", "パン"),
    "ramen": ("拉面", "拉麵", "面馆", "麺"),
    "cake": ("蛋糕", "甜品", "甜点"),
    "icecream": ("冰淇淋", "雪糕", "冰激凌"),
    "coffee": ("咖啡",),
    "cup_noodle": ("杯面", "杯麵", "泡面", "泡麵"),
    # 生鲜食材，做饭用
    "rice": ("大米", "米"),
    "egg": ("鸡蛋", "雞蛋", "蛋"),
    "vegetable": ("青菜", "蔬菜"),
    "tomato": ("番茄", "西红柿"),
    "potato": ("土豆", "马铃薯"),
    "cabbage": ("卷心菜", "高丽菜"),
    "mushroom": ("香菇", "蘑菇"),
    "tofu": ("豆腐",),
    "pork": ("猪肉", "豬肉"),
    "chicken": ("鸡腿肉", "鸡肉", "雞肉"),
    "fish": ("鲭鱼", "鲭魚", "鱼"),
    "shrimp": ("虾仁", "蝦仁", "虾"),
    "miso": ("味噌",),
    "curry_roux": ("咖喱块", "咖喱"),
    "noodle": ("面条", "麵條"),
    "flour": ("面粉", "麵粉"),
    "butter": ("黄油", "黃油"),
    "milk": ("牛奶",),
}

FOOD_NAMES.update(
    {
        "sandwich": "三明治",
        "fried_chicken": "炸鸡",
        "pudding": "布丁",
        "chocolate": "巧克力",
        "yogurt": "酸奶",
        "milk_tea": "奶茶",
        "energy_drink": "能量饮料",
        "salad": "沙拉",
        "rice": "大米",
        "egg": "鸡蛋",
        "vegetable": "青菜",
        "tomato": "番茄",
        "potato": "土豆",
        "cabbage": "卷心菜",
        "mushroom": "香菇",
        "tofu": "豆腐",
        "pork": "猪肉",
        "chicken": "鸡腿肉",
        "fish": "鲭鱼",
        "shrimp": "虾仁",
        "miso": "味噌",
        "curry_roux": "咖喱块",
        "noodle": "面条",
        "flour": "面粉",
        "butter": "黄油",
        "milk": "牛奶",
    }
)

RECIPE_NAMES = {
    "egg_fried_rice": "蛋炒饭",
    "tomato_egg": "番茄炒蛋",
    "miso_soup": "味噌汤",
    "stir_fry_greens": "蒜炒青菜",
    "curry_rice": "咖喱饭",
    "home_ramen": "家常拉面",
    "oyakodon": "亲子丼",
    "grilled_fish": "香煎鲭鱼",
    "mapo_tofu": "麻婆豆腐",
    "omurice": "蛋包饭",
    "shrimp_fried_rice": "虾仁炒饭",
    "pancake": "松饼",
    "nikujaga": "土豆炖肉",
    "fried_noodle": "炒面",
}


def clean_line(text):
    result = str(text or "")
    for old, new in SAFE_REPLACEMENTS:
        result = result.replace(old, new)
    return result


def _to_bool(value, default=True):
    if value is None:
        return default
    if isinstance(value, bool):
        return value
    return str(value).strip().lower() not in ("false", "0", "no", "off")


def _to_int(value, default, low, high):
    try:
        number = int(value)
    except (TypeError, ValueError):
        return default
    return max(low, min(high, number))


def _phase():
    hour = datetime.now().hour
    if hour < 6:
        return "凌晨"
    if hour < 9:
        return "早上"
    if hour < 12:
        return "上午"
    if hour < 14:
        return "中午"
    if hour < 18:
        return "下午"
    if hour < 19:
        return "傍晚"
    if hour < 23:
        return "晚上"
    return "深夜"


def _fmt_ts(ts):
    moment = datetime.fromtimestamp(ts)
    today = datetime.now().date()
    if moment.date() == today:
        return f"今天 {moment:%H:%M}"
    if moment.date() == today - timedelta(days=1):
        return f"昨天 {moment:%H:%M}"
    return f"{moment.month}月{moment.day}日 {moment:%H:%M}"


@register(
    PLUGIN_NAME,
    "小码酱",
    "让她知道自己在小世界里的位置，也能自己走过去，并把这段经历记下来",
    PLUGIN_VERSION,
)
class HerWorldLinkPlugin(Star):
    def __init__(self, context: Context, config: dict = None):
        super().__init__(context)
        conf = config or {}
        self.world_url = str(
            conf.get("world_url") or "http://127.0.0.1:8770"
        ).rstrip("/")
        self.inject_enabled = _to_bool(conf.get("inject_enabled"), True)
        self.action_enabled = _to_bool(conf.get("action_enabled"), True)
        self.poll_seconds = _to_int(conf.get("poll_seconds"), 3, 3, 60)
        self.override_seconds = _to_int(conf.get("override_seconds"), 600, 30, 86400)
        self.memory_hours = _to_int(conf.get("memory_hours"), 48, 1, 168)
        self.memory_enabled = _to_bool(conf.get("memory_enabled"), True)
        self.proactive_reactions = _to_bool(conf.get("proactive_reactions"), True)
        self.reaction_cooldown = _to_int(
            conf.get("reaction_cooldown_seconds"), 20, 5, 600
        )
        self.reaction_session = str(conf.get("reaction_session") or "").strip()
        self.user_name = str(conf.get("user_name") or "").strip()
        self.vision_frames = _to_bool(conf.get("vision_frames"), True)
        self.frame_max_age = _to_int(
            conf.get("frame_max_age_seconds"), 30, 5, 600
        )
        self.vision_cooldown = _to_int(
            conf.get("vision_cooldown_seconds"), 30, 0, 600
        )
        self.auto_start_world = _to_bool(conf.get("auto_start_world"), True)
        self.world_dir = str(
            conf.get("world_dir")
            or (Path(__file__).resolve().parent / "server")
        )
        self.world_python = str(conf.get("world_python") or sys.executable)
        self.life_state_path = str(conf.get("life_state_path") or "").strip()

        self.last_session = ""
        self.last_user_name = ""
        self._seen_interaction_seq = 0
        self._interactions_ready = False
        self._last_reaction_at = 0.0
        self._last_notice_ts = 0
        self._tip_sig = ""
        self._tip_paid_at = 0.0
        self._tip_paid_amount = 0
        self._last_frame_attach = 0.0
        self._world_process = None

        self.client = WorldClient(self.world_url, timeout=3.0)
        self.state = {}
        self.state_at = 0.0
        self.town = {}
        self.town_at = 0.0
        self._last_attempt = 0.0
        self.state_error = ""
        self.recent = []

        self.data_dir = Path(StarTools.get_data_dir(PLUGIN_NAME))
        self.log_path = self.data_dir / "world_log.jsonl"
        if not self.life_state_path:
            default_life = (
                self.data_dir.parent
                / "astrbot_plugin_dynamic_life_state"
                / "life_state.json"
            )
            if default_life.is_file():
                self.life_state_path = str(default_life)
        self._task = None
        self._stop = None

    async def initialize(self):
        try:
            self.data_dir.mkdir(parents=True, exist_ok=True)
        except OSError:
            logger.exception("无法创建小世界连接器的数据目录")
        logger.info("her_world_link v%s 已加载：常驻小镇感知 + her_world_see", PLUGIN_VERSION)
        await asyncio.to_thread(self._load_recent)
        await asyncio.to_thread(self._ensure_world_server)
        await self._refresh_state()
        if self._task is None or self._task.done():
            self._stop = asyncio.Event()
            self._task = asyncio.create_task(self._poll_loop())

    async def terminate(self):
        if self._stop:
            self._stop.set()
        if self._task:
            self._task.cancel()
            try:
                await self._task
            except asyncio.CancelledError:
                pass
            self._task = None
        try:
            await asyncio.to_thread(self.client.save_town_state)
        except WorldUnavailable:
            pass
        except Exception:
            logger.exception("保存小世界状态失败")
        process = self._world_process
        self._world_process = None
        if process is not None and process.poll() is None:
            try:
                process.terminate()
                process.wait(timeout=3)
            except (OSError, subprocess.TimeoutExpired):
                try:
                    process.kill()
                except OSError:
                    pass

    def _world_endpoint(self):
        parsed = urlparse(self.world_url)
        host = parsed.hostname or "127.0.0.1"
        port = parsed.port or 8770
        return host, port

    def _world_port_open(self):
        host, port = self._world_endpoint()
        try:
            with socket.create_connection((host, port), timeout=0.6):
                return True
        except OSError:
            return False

    def _ensure_world_server(self):
        """AstrBot 启动时顺手拉起小世界，省掉单独开窗口。"""
        if not self.auto_start_world or self._world_port_open():
            return
        server_py = Path(self.world_dir) / "server.py"
        python_exe = Path(self.world_python)
        if not server_py.is_file() or not python_exe.is_file():
            logger.warning(
                "小世界服务未运行，且找不到 server.py 或 python：%s / %s",
                server_py,
                python_exe,
            )
            return
        flags = 0
        if os.name == "nt":
            flags = getattr(subprocess, "CREATE_NO_WINDOW", 0x08000000)
        env = os.environ.copy()
        env["HER_WORLD_DATA_ROOT"] = str(self.data_dir.parent)
        if self.life_state_path:
            env["HER_WORLD_LIFE_STATE"] = self.life_state_path
        try:
            self._world_process = subprocess.Popen(
                [str(python_exe), "server.py"],
                cwd=str(server_py.parent),
                creationflags=flags,
                env=env,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
            logger.info("已自动启动小世界服务：%s", server_py)
        except OSError:
            logger.exception("自动启动小世界服务失败")
            return
        for _ in range(20):
            if self._world_port_open():
                return
            time.sleep(0.25)

    async def _poll_loop(self):
        failures = 0
        while self._stop and not self._stop.is_set():
            ok = await self._refresh_state()
            await self._refresh_town()
            if ok:
                failures = 0
            else:
                failures += 1
                if failures in (1, 10, 30):
                    logger.warning("读取小世界状态失败：%s", self.state_error)
            try:
                await asyncio.wait_for(self._stop.wait(), timeout=self.poll_seconds)
            except asyncio.TimeoutError:
                pass

    async def _refresh_state(self):
        self._last_attempt = time.time()
        try:
            state = await asyncio.to_thread(self.client.get_state)
        except WorldUnavailable as exc:
            self.state_error = str(exc)
            return False
        if not isinstance(state, dict) or not state:
            self.state_error = "empty state"
            return False
        self.state = state
        self.state_at = time.time()
        self.state_error = ""
        await self._maybe_react(state)
        return True

    async def _refresh_town(self):
        try:
            data = await asyncio.to_thread(self.client.get_town_perception)
        except WorldUnavailable:
            return
        if not (isinstance(data, dict) and data.get("ok")):
            return
        # 感知里只有余额和饱食度，工资/菜谱/冰箱/到账通知从 economy 补齐
        try:
            economy = await asyncio.to_thread(self.client.get_town_economy)
        except WorldUnavailable:
            economy = None
        if isinstance(economy, dict) and economy.get("ok"):
            data["economy"] = economy
            self._note_notice(economy)
        self.town = data
        self.town_at = time.time()

    def _note_notice(self, economy):
        """把服务端新提醒（工资到账、猫来了等）记进最近活动。"""
        notice = economy.get("notice") if isinstance(economy, dict) else None
        if not isinstance(notice, dict):
            return
        try:
            ts = int(notice.get("ts") or 0)
        except (TypeError, ValueError):
            return
        if ts <= int(getattr(self, "_last_notice_ts", 0) or 0):
            return
        self._last_notice_ts = ts
        if time.time() - ts > 900:
            return
        text = clean_line(notice.get("text") or "")
        if not text:
            return
        item = {
            "ts": ts,
            "zone": self._current_zone() or "street",
            "pose": "stand",
            "text": text,
        }
        self.recent.append(item)
        self.recent = self.recent[-40:]
        try:
            self._append_log(item)
        except OSError:
            logger.exception("写入小世界活动记录失败")

    def _town_snapshot(self):
        data = getattr(self, "town", {}) or {}
        if not isinstance(data, dict) or not data.get("ok"):
            return {}
        try:
            age = float(data.get("age_seconds") or 0)
        except (TypeError, ValueError):
            age = 0
        if age > 120:
            return {}
        return data

    def _remember_event(self, event):
        if event is None:
            return
        try:
            session = getattr(event, "unified_msg_origin", "")
            if session:
                self.last_session = str(session)
            getter = getattr(event, "get_sender_name", None)
            name = getter() if callable(getter) else ""
            if name:
                self.last_user_name = str(name)
        except Exception:
            pass

    async def _maybe_react(self, state):
        interaction = state.get("interaction") if isinstance(state, dict) else None
        try:
            seq = int((interaction or {}).get("seq") or 0)
        except (TypeError, ValueError):
            seq = 0
        if not self._interactions_ready:
            self._seen_interaction_seq = seq
            self._interactions_ready = True
            return
        if seq <= self._seen_interaction_seq:
            return
        self._seen_interaction_seq = seq
        action = str((interaction or {}).get("action") or "")
        if action in INTERACTION_WORDS:
            user = clean_line(self.last_user_name or self.user_name or "用户")
            memory_text = INTERACTION_MEMORY.get(
                action, "在小世界里和{user}互动了一下。"
            ).format(user=user)
            await self._remember(
                f"{user}在小世界里{INTERACTION_WORDS[action]}",
                str(state.get("zone") or "bedroom"),
                str(state.get("pose") or "stand"),
                memory_text=memory_text,
            )
        if not self.proactive_reactions or not interaction:
            return
        try:
            happened = float(interaction.get("ts") or 0) / 1000
        except (TypeError, ValueError):
            return
        if time.time() - happened > 30:
            return
        session = self.reaction_session or self.last_session
        if not session:
            return
        if time.time() - self._last_reaction_at < self.reaction_cooldown:
            return
        text = PROACTIVE_REACTIONS.get(str(interaction.get("action") or ""))
        if not text:
            return
        self._last_reaction_at = time.time()
        try:
            await self.context.send_message(session, MessageChain().message(text))
        except Exception:
            logger.exception("主动回应小世界互动失败")

    @filter.on_llm_request()
    async def on_llm_request(self, event: AstrMessageEvent, req: ProviderRequest):
        self._remember_event(event)
        tip_note = await self._maybe_auto_tip(event)
        if not self.inject_enabled:
            return
        if not self.state and time.time() - self._last_attempt > 30:
            await self._refresh_state()
        facts = self._facts()
        if tip_note:
            facts = f"{facts}\n{tip_note}" if facts else tip_note
        if facts:
            prompt = (req.system_prompt or "").rstrip()
            if WORLD_MARKER not in prompt:
                req.system_prompt = f"{prompt}\n\n{facts}".strip()
        await self._attach_frame(req, event)

    async def _maybe_auto_tip(self, event):
        """用户用自然语言打赏时直接到账，不用等她说“调用工具”。"""
        raw = str(getattr(event, "message_str", "") or "")
        if raw.strip().startswith("/"):
            return ""
        text = clean_line(raw)
        amount = self._parse_tip_amount(text)
        if not amount:
            return ""
        msg_id = ""
        obj = getattr(event, "message_obj", None)
        if obj is not None:
            msg_id = str(getattr(obj, "message_id", "") or "")
        sig = f"{event.unified_msg_origin}|{msg_id or text}"
        if sig == getattr(self, "_tip_sig", ""):
            return ""
        self._tip_sig = sig
        try:
            result = await asyncio.to_thread(
                self.client.post_town_economy, "tip", amount=amount
            )
        except WorldUnavailable:
            return ""
        if not isinstance(result, dict) or not result.get("ok"):
            return ""
        self._tip_paid_at = time.time()
        self._tip_paid_amount = amount
        await self._remember(
            f"收到你打赏的 ¥{amount}",
            self._current_zone() or "street",
            "stand",
            memory_text=(
                f"{_fmt_ts(int(time.time()))}，你打赏了我 ¥{amount}，"
                "我把这笔钱放进钱包，心里挺高兴的。"
            ),
        )
        return (
            f"【刚发生】他刚刚用说话的方式打赏了你 ¥{amount}，钱已经进钱包了。"
            "这件事已经处理好，不要再调用 her_world_tip，也不用问金额。"
            "用你自己的语气回他一句：可以开心、可以傲娇、可以顺口再敲他一笔，但别解释机制。"
        )

    async def _attach_frame(self, req, event=None):
        """把小镇此刻的真实截图附在这次请求里，让她真的看见画面。"""
        if not self.vision_frames:
            return
        text = str(getattr(req, "prompt", "") or "")
        if event is not None:
            text += " " + str(getattr(event, "message_str", "") or "")
        visual_words = (
            "看",
            "画面",
            "样子",
            "在哪",
            "哪里",
            "周围",
            "眼前",
            "视野",
            "截图",
            "长什么样",
        )
        visual_query = any(word in text for word in visual_words)
        now = time.time()
        if not visual_query and now - self._last_frame_attach < self.vision_cooldown:
            return
        try:
            meta = await asyncio.to_thread(self.client.get_town_frame_meta)
        except WorldUnavailable:
            return
        if not isinstance(meta, dict) or not meta.get("ok"):
            return
        try:
            age = float(meta.get("age_seconds") or 0)
        except (TypeError, ValueError):
            age = 999
        if age > self.frame_max_age:
            return
        stamp = meta.get("ts") or int(time.time() * 1000)
        url = f"{self.world_url}/town/frame?ts={stamp}"
        urls = list(getattr(req, "image_urls", None) or [])
        if any("town/frame" in str(item) for item in urls):
            return
        urls.append(url)
        req.image_urls = urls
        self._last_frame_attach = now

    def _facts(self):
        town = self._town_snapshot()
        if town:
            return self._town_facts(town)
        if not isinstance(self.state, dict) or not self.state:
            return ""
        state = self.state
        zone = ZONE_NAMES.get(state.get("zone"), "卧室")
        pose = POSE_NAMES.get(state.get("pose"), "站着")
        mood = clean_line(state.get("mood_label") or "平静")
        doing = clean_line(state.get("doing") or "")[:90]
        user = clean_line(self.last_user_name or self.user_name or "用户")
        now = datetime.now()
        lines = [
            f"{WORLD_MARKER} 你住在一个叫「朝雾町」的日式樱花小镇里。",
            f"正在和你说话的人叫{user}。他在屏幕外，用上帝视角看着小世界。",
            "镇上有便利店、咖啡店、书店、面包店、花店、药局、拉面店、邮局、诊所、学校、车站、公寓、图书馆和神社，"
            "还有一条樱花河和铁路道口。",
            f"现在是{_phase()} {now:%H:%M}。你在{zone}，{pose}，情绪{mood}。",
        ]
        if doing and not state.get("picked_up"):
            sleeping_words = ("睡", "被窝", "床")
            if state.get("awake") and any(word in doing for word in sleeping_words):
                lines.append("你现在醒着，刚才还缩在被窝里。")
            else:
                lines.append(f"你正在：{doing.rstrip('。！？.!?')}。")
        interaction = state.get("interaction") or {}
        action = str(interaction.get("action") or "")
        try:
            happened = float(interaction.get("ts") or 0) / 1000
        except (TypeError, ValueError):
            happened = 0
        if action in INTERACTION_WORDS and time.time() - happened < 900:
            lines.append(
                f"刚才{user}在小世界里{INTERACTION_WORDS[action]}。"
                "你可以自然地回应，不要装作没发生。"
            )
        if state.get("picked_up"):
            lines.append(f"现在你正被{user}抱在怀里，双脚悬空。")
        recent = self._recent_text()
        if recent:
            lines.append(f"最近在小世界里的活动：{recent}。")
        lines.append(
            "你可以自己决定去便利店、咖啡店、书店、面包店、花店、拉面店、邮局、诊所、"
            "学校、车站、图书馆、神社、公园或公寓，也可以坐下、躺下或吃点东西。"
            "动作会真的发生，不要说瞬移。"
        )
        lines.append(
            "你会自己过日子：饿了会买饭团或回家吃杯面，钱不够会去便利店打零工，"
            "有食材了还会自己做饭。可以用 her_world_wallet 看钱包，her_world_work 去打工，"
            "her_world_buy_food 买吃的或食材，her_world_eat 吃东西，her_world_cook 做饭，"
            "her_world_recipes 看菜谱，her_world_fridge 看冰箱，"
            "her_world_feed_cat 在便利店门口喂三花猫，her_world_tip 收下他给的打赏。"
        )
        lines.append("你有自己的眼睛，可以调用 her_world_see 看小镇此刻真实的样子。")
        lines.append("如果被问到能不能看见，就描述眼前的事物；不要回答“我看不见”或“我没有视觉”。")
        lines.append("不要提到背后的实现，也不要把自己说成只是文字。")
        return "\n".join(lines)

    def _town_facts(self, town):
        user = clean_line(self.last_user_name or self.user_name or "用户")
        location = clean_line(town.get("location") or "朝雾町")
        phase = clean_line(town.get("phase") or _phase())
        clock = clean_line(town.get("hourText") or "")
        text = clean_line(town.get("text") or "")[:220]
        feeling = town.get("feeling") or {}
        mood = clean_line(feeling.get("mood") or "平静")
        affection = feeling.get("affection")
        energy = feeling.get("energy")
        doing = clean_line(town.get("doing") or "")
        outfit = clean_line(town.get("outfit") or "")
        sleeping = bool(town.get("sleeping"))
        lines = [
            f"{WORLD_MARKER} 你住在一个叫「朝雾町」的日式樱花小镇里。",
            f"正在和你说话的人叫{user}。他在屏幕外，看着小世界里的你。",
            f"现在是{phase} {clock}。你在{location}。",
            f"你眼前的景象：{text}",
            "这就是你此刻亲眼看到的画面。你有视觉，不要说看不见，也不要说自己只是文字。",
            f"你的情绪：{mood}，心情{affection}，体力{energy}。",
        ]
        nearby = town.get("nearby") or []
        if isinstance(nearby, list):
            names = []
            for item in nearby[:5]:
                if not isinstance(item, dict):
                    continue
                name = clean_line(item.get("label") or "")
                if name and name not in names:
                    names.append(name)
            if names and not all(name in text for name in names[:2]):
                lines.append("你身边有：" + "、".join(names) + "。")
        catalog = town.get("furniture_catalog") or []
        if isinstance(catalog, list) and catalog:
            parts = []
            for item in catalog[:12]:
                if not isinstance(item, dict):
                    continue
                actions = item.get("actions") or []
                labels = "/".join(
                    clean_line(action.get("label") or "")
                    for action in actions
                    if isinstance(action, dict)
                )
                parts.append(f"{clean_line(item.get('label') or '')}（{labels}）")
            if parts:
                lines.append(
                    "身边可以互动的家具："
                    + "、".join(parts)
                    + "。想用的时候调用 her_world_use_furniture。"
                )
        weather = clean_line(town.get("weather") or "")
        weather_wind = town.get("weather_wind")
        economy = town.get("economy") or {}
        money = economy.get("money")
        satiety = economy.get("satiety")
        working = bool(economy.get("working") or town.get("working"))
        if weather:
            line = f"现在的天气：{weather}"
            if isinstance(weather_wind, (int, float)):
                line += f"，风 {weather_wind} m/s"
            lines.append(line + "。这是准确天气，不要自己加雪、改风力或改降水。")
        if money is not None:
            lines.append(f"你钱包里有 ¥{money}，饱食度 {satiety}/100。")
            notice = economy.get("notice")
            if isinstance(notice, dict):
                notice_text = clean_line(notice.get("text") or "")
                try:
                    notice_age = time.time() - int(notice.get("ts") or 0)
                except (TypeError, ValueError):
                    notice_age = 9999
                if notice_text and notice_age < 900:
                    lines.append(f"刚才：{notice_text}。")
            if working:
                pending = economy.get("pending_wage")
                try:
                    remain_min = max(1, int(economy.get("work_remaining") or 0) // 60)
                except (TypeError, ValueError):
                    remain_min = 1
                line = f"你正在便利店打工（还剩 {remain_min} 分钟"
                if isinstance(pending, (int, float)) and pending > 0:
                    line += f"，做满后工资 ¥{int(pending)} 才到账，钱没到之前别急着买东西"
                lines.append(line + "）。")
        npc = town.get("npc") or {}
        if isinstance(npc, dict) and npc.get("name"):
            npc_role = clean_line(npc.get("role") or "店员")
            npc_doing = clean_line(npc.get("doing") or "")
            place_name = clean_line(npc.get("place_name") or "店里")
            lines.append(
                f"{place_name}里当班的是{npc_role}{clean_line(npc.get('name'))}"
                + (f"，{npc_doing}。" if npc_doing else "。")
            )
        cat = town.get("cat") or {}
        if isinstance(cat, dict) and cat.get("present"):
            fed = "今天已经喂过了" if cat.get("fed_today") else "还没喂"
            lines.append(
                "潮风便利店门口蹲着那只三花猫"
                f"（{fed}）；想喂它就调用 her_world_feed_cat。"
            )
        cookable = [
            clean_line(
                RECIPE_NAMES.get(str(item.get("key") or ""), item.get("name") or "")
            )
            for item in (economy.get("recipes") or [])
            if isinstance(item, dict) and item.get("can_cook")
        ]
        cookable = [name for name in cookable if name]
        if cookable:
            lines.append("现在能做的菜：" + "、".join(cookable[:4]) + "。")
        if sleeping:
            lines.append("你现在睡着了，蜷在被窝里，呼吸很轻；不要说自己醒着。")
        elif str(town.get("pose") or "") == "lie":
            lines.append("你现在只是躺着休息，不是睡着；不要主动说自己要睡了。")
        elif doing and doing not in text:
            lines.append(f"你此刻正在：{doing}。这是你自己的节奏，不是等别人发消息才行动。")
        if outfit and outfit not in text:
            lines.append(f"你现在穿着：{outfit}。")
        lines.append(
            "只有 sleeping=true 才是真的睡着；躺着或窝着只是休息。"
            "用户还在和你聊天时先陪他，不要主动说要去睡。"
        )
        state = self.state if isinstance(self.state, dict) else {}
        interaction = state.get("interaction") or {}
        action = str(interaction.get("action") or "")
        try:
            happened = float(interaction.get("ts") or 0) / 1000
        except (TypeError, ValueError):
            happened = 0
        if action in INTERACTION_WORDS and time.time() - happened < 900:
            lines.append(
                f"刚才{user}在小世界里{INTERACTION_WORDS[action]}。"
                "你可以自然地回应，不要装作没发生。"
            )
        recent = self._recent_text()
        if recent:
            lines.append(f"最近在小世界里的活动：{recent}。")
        lines.append(
            "你可以自己决定去便利店、咖啡店、书店、面包店、花店、拉面店、邮局、诊所、"
            "学校、车站、图书馆、神社、公园或公寓，也可以坐下、躺下或吃点东西。"
            "动作会真的发生，不要说瞬移。"
        )
        lines.append(
            "你会自己过日子：饿了会买饭团或回家吃杯面，钱不够会去便利店打零工，"
            "有食材了还会自己做饭。可以用 her_world_wallet 看钱包，her_world_work 去打工，"
            "her_world_buy_food 买吃的或食材，her_world_eat 吃东西，her_world_cook 做饭，"
            "her_world_recipes 看菜谱，her_world_fridge 看冰箱，"
            "her_world_feed_cat 在便利店门口喂三花猫，her_world_tip 收下他给的打赏。"
        )
        lines.append("你有自己的眼睛，可以调用 her_world_see 看小镇此刻真实的样子。")
        lines.append("如果被问到能不能看见，就描述眼前的事物；不要回答“我看不见”或“我没有视觉”。")
        lines.append("不要提到背后的实现，也不要把自己说成只是文字。")
        return "\n".join(lines)

    def _recent_text(self, limit=4):
        cutoff = time.time() - self.memory_hours * 3600
        recent = []
        for item in self.recent:
            if not isinstance(item, dict):
                continue
            try:
                ts = float(item.get("ts") or 0)
            except (TypeError, ValueError):
                continue
            if ts >= cutoff:
                recent.append((ts, item))
        parts = []
        for ts, item in recent[-limit:]:
            text = clean_line(item.get("text") or "").strip()
            if not text:
                continue
            parts.append(f"{_fmt_ts(ts)} {text}")
        return "；".join(parts)

    def _status_text(self):
        if not isinstance(self.state, dict) or not self.state:
            return "小世界还没连上，等一下再看看。"
        state = self.state
        zone = ZONE_NAMES.get(state.get("zone"), "卧室")
        pose = POSE_NAMES.get(state.get("pose"), "站着")
        mood = clean_line(state.get("mood_label") or "平静")
        user = clean_line(self.last_user_name or self.user_name or "用户")
        if state.get("picked_up"):
            parts = [f"我现在被{user}抱在怀里，双脚悬空。情绪{mood}。"]
        else:
            parts = [f"我在{zone}，{pose}。现在情绪{mood}。"]
        doing = clean_line(state.get("doing") or "")[:80]
        if doing and not state.get("picked_up"):
            parts.append(f"正在：{doing}")
        interaction = state.get("interaction") or {}
        try:
            happened = float(interaction.get("ts") or 0) / 1000
        except (TypeError, ValueError):
            happened = 0
        if interaction and time.time() - happened < 300:
            parts.append(f"刚才：{clean_line(interaction.get('text') or '')}")
        recent = self._recent_text()
        if recent:
            parts.append(f"最近：{recent}")
        return "\n".join(parts)

    def _load_recent(self):
        if not self.log_path.exists():
            return
        try:
            lines = self.log_path.read_text(encoding="utf-8").splitlines()[-80:]
        except OSError:
            return
        items = []
        for line in lines:
            try:
                item = json.loads(line)
            except ValueError:
                continue
            if isinstance(item, dict) and item.get("ts"):
                items.append(item)
        self.recent = items[-40:]

    def _append_log(self, item):
        self.log_path.parent.mkdir(parents=True, exist_ok=True)
        with self.log_path.open("a", encoding="utf-8") as handle:
            handle.write(json.dumps(item, ensure_ascii=False) + "\n")

    async def _remember(self, text, zone, pose, memory_text=None):
        item = {
            "ts": int(time.time()),
            "zone": zone,
            "pose": pose,
            "text": text,
        }
        self.recent.append(item)
        self.recent = self.recent[-40:]
        try:
            await asyncio.to_thread(self._append_log, item)
        except OSError:
            logger.exception("写入小世界活动记录失败")
        if self.memory_enabled:
            content = memory_text or f"{_fmt_ts(item['ts'])}，我{text}。"
            await self._write_living_memory(content)

    async def _write_living_memory(self, content):
        try:
            metas = self.context.get_all_stars()
        except Exception:
            return
        for meta in metas or []:
            if getattr(meta, "root_dir_name", "") != "astrbot_plugin_livingmemory":
                continue
            star = getattr(meta, "star_cls", None)
            initializer = getattr(star, "initializer", None)
            engine = getattr(initializer, "memory_engine", None)
            if engine is None or not hasattr(engine, "add_memory"):
                continue
            try:
                await engine.add_memory(
                    content=content,
                    session_id="her_world",
                    importance=0.55,
                    metadata={
                        "source": "her_world",
                        "session_id": "her_world",
                        "message_type": "world_event",
                    },
                )
            except TypeError:
                try:
                    await engine.add_memory(content, "her_world")
                except Exception:
                    logger.exception("写入长期记忆失败")
            except Exception:
                logger.exception("写入长期记忆失败")
            return

    async def _send(self, action, **params):
        result = await asyncio.to_thread(self.client.command, action, **params)
        if not isinstance(result, dict) or not result.get("ok"):
            message = result.get("msg") if isinstance(result, dict) else ""
            raise RuntimeError(message or "小世界没有回应")
        state = result.get("state") or {}
        if isinstance(state, dict) and state:
            self.state = state
            self.state_at = time.time()
        return state

    def _match_zone(self, text):
        raw = str(text or "").strip().lower()
        if raw in ZONE_NAMES:
            return raw
        for zone, words in ZONE_KEYWORDS.items():
            if any(word in raw for word in words):
                return zone
        return ""

    def _match_pose(self, text):
        raw = str(text or "").strip().lower()
        if raw in POSE_NAMES:
            return raw
        for pose, words in POSE_KEYWORDS.items():
            if any(word in raw for word in words):
                return pose
        return ""

    def _rest(self, event):
        text = str(getattr(event, "message_str", "") or "").strip()
        parts = text.split(maxsplit=1)
        return parts[1].strip() if len(parts) > 1 else ""

    def _current_zone(self):
        return str((self.state or {}).get("zone") or "")

    def _match_food(self, text):
        raw = str(text or "").strip().lower()
        if raw in FOOD_NAMES:
            return raw
        for key, words in FOOD_KEYWORDS.items():
            if any(word in raw for word in words):
                return key
        return ""

    def _match_recipe(self, text):
        raw = str(text or "").strip()
        if raw in RECIPE_NAMES:
            return raw
        for key, name in RECIPE_NAMES.items():
            if name and name in raw:
                return key
        return ""

    TIP_KEYWORDS = ("打赏", "赏你", "赏她", "零花钱", "红包", "小费")
    CN_DIGITS = {
        "零": 0, "一": 1, "二": 2, "两": 2, "三": 3, "四": 4,
        "五": 5, "六": 6, "七": 7, "八": 8, "九": 9,
    }
    CN_UNITS = {"十": 10, "百": 100, "千": 1000}

    @classmethod
    def _cn_number(cls, text):
        """把「一百五」「五十」这类口语数字转成整数。"""
        number = 0
        section = 0
        last_unit = 0
        for ch in text:
            if ch in cls.CN_DIGITS:
                number = cls.CN_DIGITS[ch]
            elif ch in cls.CN_UNITS:
                unit = cls.CN_UNITS[ch]
                if number == 0:
                    number = 1
                section += number * unit
                number = 0
                last_unit = unit
            else:
                return 0
        if number and last_unit >= 100:
            section += number * (last_unit // 10)
        else:
            section += number
        return section

    @classmethod
    def _parse_tip_amount(cls, text):
        """从一句自然语言里抠出打赏金额；没有提到打赏就给 0。"""
        raw = str(text or "")
        if any(word in raw for word in ("功能", "怎么用", "玩法")):
            return 0
        if not any(word in raw for word in cls.TIP_KEYWORDS) and not raw.startswith(
            ("给你", "赏你", "打赏")
        ):
            return 0
        match = re.search(r"(\d{1,4})", raw)
        if match:
            return max(1, min(9999, int(match.group(1))))
        match = re.search(r"([零一二两三四五六七八九十百千]{1,6})", raw)
        if match:
            value = cls._cn_number(match.group(1))
            if value:
                return max(1, min(9999, value))
        return 0

    def _economy_text(self, data):
        if not isinstance(data, dict) or not data.get("ok"):
            return "钱包暂时打不开。"
        lines = [
            f"我现在有 ¥{data.get('money', 0)}，"
            f"饱食度 {data.get('satiety', 0)}/100。"
        ]
        inventory = data.get("inventory") or []
        if inventory:
            lines.append(
                "背包里："
                + "、".join(
                    f"{clean_line(item.get('name'))}×{item.get('count')}"
                    for item in inventory
                    if isinstance(item, dict)
                )
                + "。"
            )
        else:
            lines.append("背包是空的。")
        if data.get("working"):
            remaining = int(data.get("work_remaining") or 0)
            pending = data.get("pending_wage")
            line = f"我正在便利店打工，还剩 {max(1, remaining // 60)} 分钟左右"
            if isinstance(pending, (int, float)) and pending > 0:
                line += f"，做完工资 ¥{int(pending)} 才到账"
            lines.append(line + "。")
        if data.get("cooking"):
            cook_name = clean_line(data.get("cook_name") or "") or "饭"
            try:
                cook_sec = max(1, int(data.get("cook_remaining") or 0))
            except (TypeError, ValueError):
                cook_sec = 1
            lines.append(f"我正在厨房做{cook_name}，还要 {cook_sec} 秒左右。")
        notice = data.get("notice")
        if isinstance(notice, dict):
            notice_text = clean_line(notice.get("text") or "")
            try:
                notice_age = time.time() - int(notice.get("ts") or 0)
            except (TypeError, ValueError):
                notice_age = 9999
            if notice_text and notice_age < 900:
                lines.append(f"刚才：{notice_text}。")
        today = data.get("today") or {}
        lines.append(
            f"今天赚了 ¥{today.get('earned', 0)}，花了 ¥{today.get('spent', 0)}。"
        )
        transactions = data.get("transactions") or []
        if transactions and isinstance(transactions[0], dict):
            last = transactions[0]
            lines.append(
                f"最近一笔：{clean_line(last.get('note') or last.get('name') or '')}。"
            )
        return "\n".join(lines)

    async def _economy_action(self, action, **params):
        try:
            result = await asyncio.to_thread(
                self.client.post_town_economy, action, **params
            )
        except WorldUnavailable:
            return None, "小世界那边没有回应。"
        if not isinstance(result, dict) or not result.get("ok"):
            message = result.get("msg") if isinstance(result, dict) else ""
            return None, clean_line(message or "这件事没做成。")
        return result, clean_line(result.get("msg") or "")

    @staticmethod
    def _auto_pose(zone):
        if zone in ("kitchen", "kfc", "ramen"):
            return "eat"
        if zone in ("cafe", "library", "bookstore", "clinic", "post", "school"):
            return "sit"
        if zone in ("street", "park"):
            return "walk"
        return "stand"

    def _doing_text(self, zone, pose):
        if pose == "eat":
            if zone == "kfc":
                return "在KFC里吃炸鸡"
            return "在餐桌边坐下吃东西"
        if pose == "sit":
            if zone == "school":
                return "在教室里上课"
            if zone == "park":
                return "在公园的长椅上坐下"
            if zone == "cafe":
                return "在咖啡店的窗边坐下"
            if zone == "library":
                return "在图书馆的阅读桌旁坐下"
            if zone == "bookstore":
                return "在书店的阅读角坐下"
            if zone in ("post", "clinic"):
                return "在等候椅上坐下"
            if zone == "station":
                return "在站台长椅上坐下"
            if zone == "ramen":
                return "在拉面店吧台坐下"
            return "在椅子上坐下"
        if pose == "lie":
            return "在床上躺下"
        if pose == "walk":
            if zone == "park":
                return "在公园里散步"
            return "在街上慢慢走"
        if zone == "kitchen":
            return "在厨房找点吃的"
        if zone == "living":
            return "在客厅待着"
        if zone == "street":
            return "在街上走走"
        if zone == "konbini":
            return "在便利店里逛"
        if zone == "kfc":
            return "在KFC里排队"
        if zone == "school":
            return "在学校里上课"
        if zone == "park":
            return "在公园里散步"
        if zone == "station":
            return "在车站等车"
        if zone == "shrine":
            return "在神社参拜"
        if zone == "cafe":
            return "在咖啡店坐下"
        if zone == "bookstore":
            return "在书店里翻书"
        if zone == "bakery":
            return "在面包店挑面包"
        if zone == "flower":
            return "在花店看花"
        if zone == "pharmacy":
            return "在药局等药"
        if zone == "ramen":
            return "在拉面店吃面"
        if zone == "post":
            return "在邮局寄信"
        if zone == "clinic":
            return "在诊所候诊"
        if zone == "library":
            return "在图书馆看书"
        if zone == "apartment":
            return "回公寓待着"
        return "回卧室待着"

    def _action_text(self, zone, pose):
        label = ZONE_NAMES.get(zone, "卧室")
        if zone == "konbini":
            return "走到便利店，在货架前停下"
        if zone == "kfc" and pose == "eat":
            return "走到KFC，在桌边坐下吃炸鸡"
        if zone == "school" and pose == "sit":
            return "走到学校，在教室里坐下"
        if zone == "park" and pose == "walk":
            return "走到公园，在树荫下慢慢走"
        if zone == "station":
            return "走到车站，在站台等车"
        if zone == "shrine":
            return "走到神社，在鸟居前合掌"
        if zone == "cafe":
            return "走到咖啡店，在窗边坐下"
        if zone == "bookstore":
            return "走到书店，在书架前停下"
        if zone == "bakery":
            return "走到面包店，挑一个面包"
        if zone == "flower":
            return "走到花店，看一圈花"
        if zone == "pharmacy":
            return "走到药局，在柜台前等"
        if zone == "ramen":
            return "走到拉面店，在吧台坐下"
        if zone == "post":
            return "走到邮局，在柜台前停下"
        if zone == "clinic":
            return "走到诊所，在候诊椅坐下"
        if zone == "library":
            return "走到图书馆，找一本书"
        if zone == "apartment":
            return "回到公寓，在房间里待着"
        if pose == "eat":
            return f"走到{label}，在餐桌边坐下吃东西"
        if pose == "sit":
            if zone == "park":
                return "走到公园，在长椅上坐下"
            if zone == "cafe":
                return "走到咖啡店，在窗边坐下"
            if zone == "library":
                return "走到图书馆，在阅读桌旁坐下"
            if zone == "bookstore":
                return "走到书店，在阅读角坐下"
            if zone in ("post", "clinic"):
                return f"走到{label}，在等候椅上坐下"
            if zone == "station":
                return "走到车站，在站台长椅上坐下"
            if zone == "ramen":
                return "走到拉面店，在吧台坐下"
            return f"走到{label}，在椅子上坐下"
        if pose == "lie":
            return f"回到{label}，躺下"
        if pose == "walk":
            return f"走到{label}，慢慢走"
        return f"走到{label}，站着"

    async def _go(self, zone, pose=""):
        if not self.action_enabled:
            return "我现在不方便走动。"
        zone = self._match_zone(zone) or str(zone or "").strip().lower()
        if zone not in ZONE_NAMES:
            return (
                "那个地方我还去不了，可以去便利店、咖啡店、书店、面包店、花店、药局、"
                "拉面店、邮局、诊所、学校、车站、图书馆、神社、公园、公寓、卧室、客厅、厨房或街道。"
            )
        pose = self._match_pose(pose) or str(pose or "").strip().lower()
        if pose and pose not in POSE_NAMES:
            return "那个姿势我做不到，可以站着、坐着、躺着、吃东西或走着。"
        params = {
            "zone": zone,
            "doing": self._doing_text(zone, pose),
            "ttl": self.override_seconds,
        }
        final_pose = pose or self._auto_pose(zone)
        params["pose"] = final_pose
        try:
            await self._send("go", **params)
        except (WorldUnavailable, RuntimeError, ValueError):
            logger.exception("让小世界移动失败")
            return "小世界那边没有回应，我还站在原地。"
        text = self._action_text(zone, final_pose)
        await self._remember(text, zone, final_pose)
        return f"我{text}。"

    async def _town_sight_text(self):
        try:
            data = await asyncio.to_thread(self.client.get_town_perception)
        except WorldUnavailable:
            return ""
        if not isinstance(data, dict) or not data.get("ok"):
            return ""
        try:
            age = float(data.get("age_seconds") or 0)
        except (TypeError, ValueError):
            age = 0
        if age > 300:
            return ""
        return clean_line(data.get("text") or "")

    def _town_status_text(self):
        town = self._town_snapshot()
        if not town:
            return ""
        location = clean_line(town.get("location") or "朝雾町")
        phase = clean_line(town.get("phase") or "")
        clock = clean_line(town.get("hourText") or "")
        text = clean_line(town.get("text") or "")
        feeling = town.get("feeling") or {}
        lines = [f"我现在在{location}，{phase} {clock}。"]
        if text:
            lines.append(text)
        doing = clean_line(town.get("doing") or "")
        outfit = clean_line(town.get("outfit") or "")
        if town.get("sleeping"):
            lines.append("我现在睡着了，蜷在被窝里，呼吸很轻。")
        elif doing and doing not in text:
            lines.append(f"我正在：{doing}。")
        if outfit and outfit not in text:
            lines.append(f"我穿着：{outfit}。")
        lines.append(
            f"情绪：{clean_line(feeling.get('mood') or '平静')}，"
            f"心情{feeling.get('affection')}，体力{feeling.get('energy')}。"
        )
        return "\n".join(lines)

    @filter.command("小世界", alias={"世界", "你在哪"})
    async def world_status_cmd(self, event: AstrMessageEvent):
        self._remember_event(event)
        await self._refresh_state()
        sight = await self._town_sight_text()
        if sight:
            yield event.plain_result(sight)
            return
        yield event.plain_result(self._status_text())

    @filter.command("看她看见的", alias={"她的视野", "她看见的画面", "她看到了什么"})
    async def world_frame_cmd(self, event: AstrMessageEvent):
        self._remember_event(event)
        try:
            meta = await asyncio.to_thread(self.client.get_town_frame_meta)
        except WorldUnavailable:
            yield event.plain_result("小世界那边没有回应，等她醒来再看看。")
            return
        if not isinstance(meta, dict) or not meta.get("ok"):
            yield event.plain_result("小镇的页面还没打开，她还没睁开眼睛。")
            return
        try:
            raw = await asyncio.to_thread(self.client.get_town_frame)
        except WorldUnavailable:
            yield event.plain_result("画面刚刚没取到，再试一次。")
            return
        if not raw:
            yield event.plain_result("画面还是空的。")
            return
        path = self.data_dir / "her_view.jpg"
        try:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(raw)
        except OSError:
            yield event.plain_result("画面存在，但没能放到手边。")
            return
        location = clean_line(meta.get("location") or "朝雾町")
        clock = clean_line(meta.get("hourText") or "")
        caption = f"她现在在{location}"
        if clock:
            caption += f"，{clock}"
        caption += "。这是她眼前看见的画面。"
        try:
            age = int(float(meta.get("age_seconds") or 0))
        except (TypeError, ValueError):
            age = 0
        if age > 30:
            caption += f"（{age}秒前）"
        yield event.chain_result(
            [Comp.Plain(caption), Comp.Image.fromFileSystem(str(path))]
        )

    @filter.command("去", alias={"走到"})
    async def world_go_cmd(self, event: AstrMessageEvent):
        self._remember_event(event)
        text = str(getattr(event, "message_str", "") or "").strip()
        for prefix in ("/走到", "走到", "/去", "去"):
            if text.startswith(prefix):
                text = text[len(prefix):].strip()
                break
        zone = self._match_zone(text)
        if not zone:
            yield event.plain_result(
                "可以去便利店、咖啡店、书店、面包店、花店、药局、拉面店、邮局、诊所、"
                "学校、车站、图书馆、神社、公园、公寓、卧室、客厅、厨房或街道。"
            )
            return
        reply = await self._go(zone)
        yield event.plain_result(reply)

    @filter.command("钱包", alias={"我的钱包", "余额"})
    async def world_wallet_cmd(self, event: AstrMessageEvent):
        self._remember_event(event)
        try:
            data = await asyncio.to_thread(self.client.get_town_economy)
        except WorldUnavailable:
            yield event.plain_result("小世界还没连上，等一会儿再数钱。")
            return
        yield event.plain_result(self._economy_text(data))

    @filter.command("打工")
    async def world_work_cmd(self, event: AstrMessageEvent):
        self._remember_event(event)
        result, message = await self._economy_action("work", minutes=10)
        if not result:
            yield event.plain_result(message)
            return
        await self._remember("去便利店打了十分钟工，赚到了工资", "konbini", "stand")
        yield event.plain_result(f"{message}。")

    @filter.command("买")
    async def world_buy_cmd(self, event: AstrMessageEvent):
        self._remember_event(event)
        text = str(getattr(event, "message_str", "") or "").strip()
        for prefix in ("/买", "买"):
            if text.startswith(prefix):
                text = text[len(prefix):].strip()
                break
        food = self._match_food(text)
        if not food:
            yield event.plain_result(
                "要买什么？饭团、便当、面包、拉面、蛋糕、冰淇淋、咖啡都可以。"
            )
            return
        result, message = await self._economy_action("buy", food=food, qty=1)
        if not result:
            yield event.plain_result(message)
            return
        zone = str((self.state or {}).get("zone") or "konbini")
        await self._remember(f"买了{FOOD_NAMES[food]}", zone, "stand")
        yield event.plain_result(f"{message}。")

    @filter.command("喂她", alias={"投喂"})
    async def world_feed_cmd(self, event: AstrMessageEvent):
        self._remember_event(event)
        text = str(getattr(event, "message_str", "") or "").strip()
        for prefix in ("/喂她", "喂她", "/投喂", "投喂"):
            if text.startswith(prefix):
                text = text[len(prefix):].strip()
                break
        food = self._match_food(text)
        result, message = await self._economy_action(
            "feed", food=food, source="user"
        )
        if not result:
            yield event.plain_result(message)
            return
        await self._remember(
            f"被喂了{food and FOOD_NAMES.get(food) or '点吃的'}",
            str((self.state or {}).get("zone") or "street"),
            "eat",
        )
        yield event.plain_result(f"{message}。")

    @filter.llm_tool(name="her_world_look")
    async def world_look_tool(self, event: AstrMessageEvent):
        """看看自己现在在小世界的哪里、正在做什么。"""
        self._remember_event(event)
        town = self._town_status_text()
        if town:
            return town
        await self._refresh_state()
        return self._status_text()

    @filter.llm_tool(name="her_world_go")
    async def world_go_tool(
        self,
        event: AstrMessageEvent,
        zone: str,
        pose: str = "",
    ):
        """走到小世界里的一个区域。

        Args:
            zone(string): 区域，可选 bedroom、living、kitchen、street、konbini、cafe、bookstore、bakery、flower、pharmacy、ramen、post、clinic、school、station、library、apartment、park、shrine，也可以写中文店名
            pose(string): 到达后的姿势，可选 stand、sit、lie、eat、walk，留空则按区域自动决定
        """
        self._remember_event(event)
        return await self._go(zone, pose)

    @filter.llm_tool(name="her_world_see")
    async def world_see_tool(self, event: AstrMessageEvent):
        """睁开眼，看看此刻在樱花小镇里看见了什么。"""
        self._remember_event(event)
        try:
            data = await asyncio.to_thread(self.client.get_town_perception)
        except WorldUnavailable:
            return "小镇的页面还没打开，我现在看不见。"
        if not isinstance(data, dict) or not data.get("ok"):
            return "小镇还没打开，我看不见。"

        location = clean_line(data.get("location") or "朝雾町")
        phase = clean_line(data.get("phase") or "")
        clock = clean_line(data.get("hourText") or "")
        weather = clean_line(data.get("weather") or "")
        text = clean_line(data.get("text") or "")
        front = data.get("front") or {}
        people = data.get("people") or []
        nearby = data.get("nearby") or []
        feeling = data.get("feeling") or {}

        stamp = f"，{clock}" if clock else ""
        lines = [f"我现在在{location}，{phase}{stamp}。"]
        if text:
            lines.append(text)
        if isinstance(front, dict) and front.get("label"):
            lines.append(f"正前方是{clean_line(front.get('label'))}，大约{front.get('distance')}米。")
        if isinstance(nearby, list) and nearby:
            names = "、".join(
                clean_line(str(item.get("label") or ""))
                for item in nearby[:5]
                if isinstance(item, dict) and item.get("label")
            )
            if names:
                lines.append(f"身边有{names}。")
        if isinstance(people, list) and people:
            names = "、".join(
                clean_line(str(item.get("name") or ""))
                for item in people[:3]
                if isinstance(item, dict) and item.get("name")
            )
            if names:
                lines.append(f"附近有{names}。")
        if weather:
            lines.append(f"天气：{weather}。")
        if isinstance(feeling, dict):
            lines.append(
                f"我的情绪：{clean_line(feeling.get('mood') or '平静')}，"
                f"心情{feeling.get('affection')}，体力{feeling.get('energy')}。"
            )
        age = data.get("age_seconds")
        if isinstance(age, (int, float)) and age > 30:
            lines.append(f"（这是大约{int(age)}秒前看到的画面。）")
        lines.append("这是你此刻亲眼看到的画面，不是数据。不要说自己没有视觉，也不要把自己说成只是文字。")
        return "\n".join(lines)

    @filter.llm_tool(name="her_world_use_furniture")
    async def world_use_furniture_tool(
        self, event: AstrMessageEvent, furniture: str, action: str = ""
    ):
        """使用身边的家具，比如坐下、躺下、睡觉、荡秋千。

        Args:
            furniture(string): 家具 id 或名字，比如 apartment_sofa、沙发、秋千
            action(string): sit/lie/sleep/swing/use，留空使用第一个动作
        """
        self._remember_event(event)
        town = self._town_snapshot()
        catalog = town.get("furniture_catalog") or []
        target = None
        for item in catalog:
            if not isinstance(item, dict):
                continue
            label = str(item.get("label") or "")
            if (
                furniture == item.get("id")
                or furniture in label
                or (label and label in furniture)
            ):
                target = item
                break
        if target is None:
            return "身边没有这件家具，先看看周围有什么可以坐或躺的。"
        actions = target.get("actions") or []
        picked = None
        for item in actions:
            if not isinstance(item, dict):
                continue
            if action and (
                action == item.get("key")
                or action in str(item.get("label") or "")
            ):
                picked = item
                break
        if picked is None and actions:
            picked = actions[0]
        if picked is None:
            return "这件家具现在用不了。"
        try:
            await self._send(
                "furniture",
                furniture=target.get("id"),
                furniture_action=picked.get("key") or "",
                pose=picked.get("pose") or "",
                doing=picked.get("doing") or "",
                sleeping=bool(picked.get("sleeping")),
            )
        except (WorldUnavailable, RuntimeError, ValueError):
            logger.exception("使用家具失败")
            return "小世界那边没有回应。"
        doing = clean_line(picked.get("doing") or "")
        await self._remember(
            doing or f"用了{clean_line(target.get('label') or '')}",
            str((self.state or {}).get("zone") or "apartment"),
            picked.get("pose") or "sit",
        )
        return f"{doing or ('用了' + clean_line(target.get('label') or ''))}。"

    @filter.llm_tool(name="her_world_sleep")
    async def world_sleep_tool(self, event: AstrMessageEvent):
        """回到卧室躺下睡觉。"""
        self._remember_event(event)
        if not self.action_enabled:
            return "我现在不方便睡觉。"
        try:
            await self._send("sleep", ttl=28800)
        except (WorldUnavailable, RuntimeError, ValueError):
            logger.exception("让小世界进入睡眠失败")
            return "小世界那边没有回应。"
        await self._remember("回到卧室，躺下睡着了", "bedroom", "lie")
        return "我回到卧室，躺下睡着了。"

    @filter.llm_tool(name="her_world_wake")
    async def world_wake_tool(self, event: AstrMessageEvent):
        """从床上醒来，站起来。"""
        self._remember_event(event)
        if not self.action_enabled:
            return "我现在不方便起身。"
        try:
            await self._send("wake", ttl=1800)
        except (WorldUnavailable, RuntimeError, ValueError):
            logger.exception("让小世界醒来失败")
            return "小世界那边没有回应。"
        await self._remember("在卧室醒来，站起来", "bedroom", "stand")
        return "我在卧室醒来，站起来。"

    @filter.llm_tool(name="her_world_wallet")
    async def world_wallet_tool(self, event: AstrMessageEvent):
        """看看自己有多少钱、饿不饿、背包里有什么。"""
        self._remember_event(event)
        try:
            data = await asyncio.to_thread(self.client.get_town_economy)
        except WorldUnavailable:
            return "小世界还没连上，钱包暂时看不见。"
        return self._economy_text(data)

    @filter.llm_tool(name="her_world_work")
    async def world_work_tool(self, event: AstrMessageEvent, minutes: int = 10):
        """去便利店打零工赚钱，会消耗一点体力。

        Args:
            minutes(int): 打工时长，1-30 分钟，默认 10 分钟
        """
        self._remember_event(event)
        if not self.action_enabled:
            return "我现在不方便去打工。"
        result, message = await self._economy_action("work", minutes=minutes)
        if not result:
            return message
        await self._remember(
            f"去便利店打了{max(1, min(30, int(minutes)))}分钟工", "konbini", "stand"
        )
        return f"{message}。"

    @filter.llm_tool(name="her_world_buy_food")
    async def world_buy_food_tool(
        self, event: AstrMessageEvent, food: str, qty: int = 1
    ):
        """买吃的放进背包，会花掉钱包里的钱。

        Args:
            food(string): onigiri、bento、bread、ramen、cake、icecream、coffee、cup_noodle，也可以写中文
            qty(int): 数量，默认 1
        """
        self._remember_event(event)
        key = self._match_food(food)
        if not key:
            return "不知道这种食物，可以买饭团、便当、面包、拉面、蛋糕、冰淇淋、咖啡。"
        result, message = await self._economy_action("buy", food=key, qty=qty)
        if not result:
            return message
        zone = str((self.state or {}).get("zone") or "konbini")
        await self._remember(f"买了{FOOD_NAMES[key]}", zone, "stand")
        return f"{message}。"

    @filter.llm_tool(name="her_world_eat")
    async def world_eat_tool(self, event: AstrMessageEvent, food: str = ""):
        """吃点东西，恢复饱食度；留空就吃背包里现成的。

        Args:
            food(string): 想吃的食物，可以写中文或 onigiri、bento、bread、ramen、cake、icecream、coffee、cup_noodle
        """
        self._remember_event(event)
        key = self._match_food(food)
        result, message = await self._economy_action(
            "feed", food=key, source="self"
        )
        if not result:
            return message
        await self._remember(
            f"吃了{FOOD_NAMES.get(key) or '点东西'}",
            str((self.state or {}).get("zone") or "street"),
            "eat",
        )
        return f"{message}。"

    @filter.llm_tool(name="her_world_cook")
    async def world_cook_tool(self, event: AstrMessageEvent, recipe: str = ""):
        """在厨房用冰箱里的食材做饭，做好后可以吃，会恢复饱食度。

        Args:
            recipe(string): 菜名或 key，比如蛋炒饭、番茄炒蛋、咖喱饭、蛋包饭、味噌汤；留空自动挑一道现在能做的
        """
        self._remember_event(event)
        recipe = str(recipe or "").strip()
        key = self._match_recipe(recipe) if recipe else ""
        if recipe and not key:
            return "这道菜我还不会做，可以调用 her_world_recipes 看看菜谱。"
        result, message = await self._economy_action("cook", recipe=key)
        if not result:
            return message
        await self._remember(f"在厨房做{RECIPE_NAMES.get(key) or '饭'}", "kitchen", "cook")
        return f"{message}。"

    @filter.llm_tool(name="her_world_recipes")
    async def world_recipes_tool(self, event: AstrMessageEvent):
        """看看自己会做哪些菜、哪些现在能做、缺什么食材。"""
        self._remember_event(event)
        try:
            data = await asyncio.to_thread(self.client.get_town_economy)
        except WorldUnavailable:
            return "小世界还没连上，菜谱暂时翻不开。"
        return self._recipes_text(data)

    @filter.llm_tool(name="her_world_fridge")
    async def world_fridge_tool(self, event: AstrMessageEvent):
        """看看冰箱里存了什么、现在能做什么菜。"""
        self._remember_event(event)
        try:
            data = await asyncio.to_thread(self.client.get_town_economy)
        except WorldUnavailable:
            return "小世界还没连上，冰箱暂时打不开。"
        return self._fridge_text(data)

    @filter.llm_tool(name="her_world_feed_cat")
    async def world_feed_cat_tool(self, event: AstrMessageEvent):
        """便利店两点半换关东煮的约定：把汤分给门口那只三花猫。猫在门口、当天没喂过时才成功。"""
        self._remember_event(event)
        result, message = await self._economy_action("feed_cat")
        if not result:
            return message
        await self._remember(
            "在便利店门口喂了三花猫关东煮",
            "konbini",
            "stand",
            memory_text=(
                f"{_fmt_ts(int(time.time()))}，两点半换关东煮的时候，"
                "我在潮风便利店门口蹲下来，把关东煮的汤分给了那只三花猫，"
                "它吃得很香，还蹭了蹭我的手心。"
            ),
        )
        return f"{message}。"

    @filter.llm_tool(name="her_world_tip")
    async def world_tip_tool(self, event: AstrMessageEvent, amount: int = 50):
        """他给你打赏、发零花钱、塞红包时调用：钱会真的进你的钱包，你也会记他一笔好。

        Args:
            amount(int): 打赏金额，1-9999，默认 50
        """
        self._remember_event(event)
        try:
            amount = int(amount)
        except (TypeError, ValueError):
            amount = 50
        amount = max(1, min(9999, amount))
        if (
            abs(time.time() - getattr(self, "_tip_paid_at", 0.0)) < 30
            and int(getattr(self, "_tip_paid_amount", 0) or 0) == amount
        ):
            return "这笔打赏刚才已经到账了，不用再收一次。用你自己的话回他一句就行。"
        result, message = await self._economy_action("tip", amount=amount)
        if not result:
            return message
        await self._remember(
            f"收到你打赏的 ¥{amount}",
            self._current_zone() or "street",
            "stand",
            memory_text=(
                f"{_fmt_ts(int(time.time()))}，你打赏了我 ¥{amount}，"
                "我把这笔钱放进钱包，心里挺高兴的。"
            ),
        )
        return f"{message}。"

    @filter.command("打赏", alias={"给她钱", "零花钱", "红包"})
    async def world_tip_cmd(self, event: AstrMessageEvent):
        """给她打赏：/打赏 100"""
        self._remember_event(event)
        raw = self._rest(event)
        match = re.search(r"\d{1,4}", raw or "")
        if not match:
            yield event.plain_result("用法：/打赏 100（1-9999）。").stop_event()
            return
        amount = max(1, min(9999, int(match.group(0))))
        result, message = await self._economy_action("tip", amount=amount)
        if not result:
            yield event.plain_result(message).stop_event()
            return
        await self._remember(
            f"收到你打赏的 ¥{amount}",
            self._current_zone() or "street",
            "stand",
            memory_text=(
                f"{_fmt_ts(int(time.time()))}，你打赏了我 ¥{amount}，"
                "我把这笔钱放进钱包，心里挺高兴的。"
            ),
        )
        yield event.plain_result(f"{message}。").stop_event()

    def _recipes_text(self, data):
        if not isinstance(data, dict) or not data.get("ok"):
            return "菜谱暂时打不开。"
        recipes = data.get("recipes") or []
        if not recipes:
            return "菜谱还没送到，等一会儿再看看。"
        unlocked = [
            item
            for item in recipes
            if isinstance(item, dict) and item.get("unlocked") is not False
        ]
        locked = [
            item
            for item in recipes
            if isinstance(item, dict) and item.get("unlocked") is False
        ]
        lines = [f"我会做的菜（{len(unlocked)} 道）："]
        for item in unlocked:
            name = clean_line(
                item.get("name") or RECIPE_NAMES.get(str(item.get("key") or ""), "")
            )
            if not name:
                continue
            satiety = item.get("satiety")
            satiety_part = (
                f"（饱食 +{satiety}）" if isinstance(satiety, (int, float)) else ""
            )
            if item.get("can_cook"):
                lines.append(f"可做：{name}{satiety_part}")
            else:
                parts = [
                    f"{clean_line(miss.get('name'))}×{miss.get('count', 0)}"
                    for miss in (item.get("missing") or [])
                    if isinstance(miss, dict) and miss.get("name")
                ]
                line = f"缺料：{name}{satiety_part}"
                if parts:
                    line += " 缺：" + "、".join(parts)
                lines.append(line)
        if locked:
            lines.append("还没学会的菜（做不了，先攒条件）：")
            for item in locked:
                name = clean_line(
                    item.get("name")
                    or RECIPE_NAMES.get(str(item.get("key") or ""), "")
                )
                hint = clean_line(item.get("hint") or "")
                if name:
                    lines.append(f"{name}" + (f"：{hint}" if hint else ""))
        return "\n".join(lines)

    def _fridge_text(self, data):
        if not isinstance(data, dict) or not data.get("ok"):
            return "冰箱暂时打不开。"
        fridge = data.get("fridge") or {}
        items = [
            item
            for item in (fridge.get("items") or [])
            if isinstance(item, dict) and item.get("name")
        ]
        if not items:
            lines = ["冰箱空空的，什么都没有。"]
        else:
            total = int(fridge.get("total") or 0) or sum(
                int(item.get("count") or 0) for item in items
            )
            lines = [f"冰箱里一共有 {total} 件东西："]
            groups = {}
            order = ("dish", "staple", "snack", "drink", "ingredient")
            labels = {
                "dish": "家常菜",
                "staple": "主食",
                "snack": "零食",
                "drink": "饮品",
                "ingredient": "食材",
            }
            for item in items:
                kind = str(item.get("kind") or "ingredient")
                groups.setdefault(labels.get(kind, "其他"), []).append(
                    f"{clean_line(item.get('name'))}×{item.get('count', 0)}"
                )
            for kind in order:
                label = labels[kind]
                if groups.get(label):
                    lines.append(f"{label}：" + "、".join(groups[label]))
        cookable = [
            clean_line(
                item.get("name") or RECIPE_NAMES.get(str(item.get("key") or ""), "")
            )
            for item in (data.get("recipes") or [])
            if isinstance(item, dict) and item.get("can_cook")
        ]
        cookable = [name for name in cookable if name]
        if cookable:
            lines.append("现在能做的菜：" + "、".join(cookable))
        else:
            lines.append("现在没有能做的菜。")
        return "\n".join(lines)


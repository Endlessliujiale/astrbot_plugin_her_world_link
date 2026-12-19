"""her-world 本地服务：只读聚合 AstrBot 数据，提供 3D 世界和状态接口。"""

import base64
import json
import mimetypes
import os
import posixpath
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlparse

from bridge.adapters import get_all_adapters
from bridge.bus import EventBus
from town_sim import TownSim

HOST = "127.0.0.1"
PORT = int(os.environ.get("HER_WORLD_PORT", "8770"))
POLL_SECONDS = 3.0
ROOT = Path(__file__).resolve().parent
WORLD_ROOT = ROOT / "world"

ZONES = {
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
POSES = {"stand", "lie", "sit", "eat", "walk"}

bus = EventBus()
for adapter in get_all_adapters():
    bus.register(adapter)

_stop_event = threading.Event()
town_sim = TownSim()
_town_command_lock = threading.Lock()
_town_command = {}
FRAME_DIR = WORLD_ROOT / "frames"
FRAME_IMAGE = FRAME_DIR / "latest.jpg"
FRAME_META = FRAME_DIR / "latest.json"
_frame_lock = threading.Lock()


def set_town_perception(payload):
    town_sim.page_report(payload)


def get_town_perception():
    return town_sim.perceive()


def set_town_command(command):
    with _town_command_lock:
        _town_command.clear()
        _town_command.update(command)
        _town_command["ts"] = int(time.time() * 1000)


town_sim.auto_move = set_town_command


def get_town_command():
    with _town_command_lock:
        if not _town_command:
            return None
        data = dict(_town_command)
    try:
        age = time.time() - float(data.get("ts") or 0) / 1000
    except (TypeError, ValueError):
        age = 999
    if age > 120:
        return None
    return data


def save_town_frame(payload):
    image = str(payload.get("image") or "")
    if not image.startswith("data:image/"):
        raise ValueError("invalid image")
    header, _, encoded = image.partition(",")
    if ";base64" not in header or not encoded:
        raise ValueError("invalid image")
    try:
        raw = base64.b64decode(encoded, validate=True)
    except (ValueError, TypeError) as exc:
        raise ValueError("invalid image") from exc
    if not raw or len(raw) > 4_000_000:
        raise ValueError("image too large")
    meta = {
        "ts": int(time.time() * 1000),
        "hour": payload.get("hour"),
        "hourText": str(payload.get("hourText") or ""),
        "phase": str(payload.get("phase") or ""),
        "location": str(payload.get("location") or ""),
        "inside": payload.get("inside"),
        "mode": str(payload.get("mode") or ""),
        "width": payload.get("width"),
        "height": payload.get("height"),
        "bytes": len(raw),
    }
    FRAME_DIR.mkdir(parents=True, exist_ok=True)
    with _frame_lock:
        FRAME_IMAGE.write_bytes(raw)
        FRAME_META.write_text(
            json.dumps(meta, ensure_ascii=False), encoding="utf-8"
        )
    return meta


def get_town_frame_meta():
    if not FRAME_IMAGE.is_file():
        return {"ok": False, "msg": "还没有画面"}
    with _frame_lock:
        try:
            meta = json.loads(FRAME_META.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            meta = {}
    try:
        age = max(0, int(time.time() - float(meta.get("ts") or 0) / 1000))
    except (TypeError, ValueError):
        age = 0
    data = {"ok": True, "age_seconds": age, "bytes": FRAME_IMAGE.stat().st_size}
    data.update(meta)
    return data


def poll_loop():
    while not _stop_event.wait(POLL_SECONDS):
        try:
            bus.poll_all()
        except Exception as exc:  # 后台线程不能因为单个数据源退出
            print(f"[poll] {exc}")


def json_bytes(data):
    return json.dumps(data, ensure_ascii=False).encode("utf-8")


def apply_command(payload):
    action = str(payload.get("action") or "").strip().lower()
    ttl = payload.get("ttl") or payload.get("ttl_seconds") or 600

    if action == "go":
        zone = str(payload.get("zone") or "").strip().lower()
        if zone not in ZONES:
            raise ValueError("invalid zone")
        pose = str(payload.get("pose") or "").strip().lower()
        if pose and pose not in POSES:
            raise ValueError("invalid pose")
        data = {
            "awake": True,
            "zone": zone,
            "doing": str(payload.get("doing") or f"在{ZONES[zone]}里待着"),
        }
        if pose:
            data["pose"] = pose
        bus.set_override(data, ttl)
    elif action == "pose":
        pose = str(payload.get("pose") or "").strip().lower()
        if pose not in POSES:
            raise ValueError("pose must be stand/lie/sit/eat/walk")
        data = {"pose": pose}
        zone = str(payload.get("zone") or "").strip().lower()
        if zone:
            if zone not in ZONES:
                raise ValueError("invalid zone")
            data["zone"] = zone
        if payload.get("doing"):
            data["doing"] = str(payload["doing"])
        bus.set_override(data, ttl)
    elif action == "sleep":
        bus.set_override(
            {
                "awake": False,
                "zone": "bedroom",
                "pose": "lie",
                "doing": "在床上睡着了",
            },
            payload.get("ttl") or 28800,
        )
    elif action == "wake":
        bus.set_override(
            {
                "awake": True,
                "zone": "bedroom",
                "pose": "stand",
                "doing": "醒来了",
            },
            payload.get("ttl") or 1800,
        )
    elif action == "clear":
        bus.clear_override()
    elif action == "release":
        command = {"action": "pose", "pose": "stand", "doing": "起来活动一下"}
        set_town_command(command)
        town_sim.command("release")
        return bus.snapshot()
    elif action == "furniture":
        furniture = str(payload.get("furniture") or "").strip()
        if not furniture:
            raise ValueError("unknown furniture")
        pose = str(payload.get("pose") or "").strip().lower()
        if pose and pose not in POSES:
            raise ValueError("invalid pose")
        command = {
            "action": "furniture",
            "furniture": furniture,
            "furnitureAction": str(payload.get("furniture_action") or ""),
            "doing": str(payload.get("doing") or ""),
            "pose": pose,
            "sleeping": bool(payload.get("sleeping")),
        }
        set_town_command(command)
        town_sim.command(
            "furniture",
            pose=pose,
            doing=command["doing"],
            sleeping=command["sleeping"],
            furniture=furniture,
        )
        return bus.snapshot()
    else:
        raise ValueError("unknown action")

    command = {"action": action}
    zone = str(payload.get("zone") or "").strip().lower()
    pose = str(payload.get("pose") or "").strip().lower()
    if zone:
        command["zone"] = zone
    if pose:
        command["pose"] = pose
    if payload.get("doing"):
        command["doing"] = str(payload["doing"])
    if action == "sleep":
        command.update({"zone": "bedroom", "pose": "lie"})
    elif action == "wake":
        command.update({"zone": "bedroom", "pose": "stand"})
    set_town_command(command)
    town_sim.command(
        action,
        command.get("zone", ""),
        command.get("pose", ""),
        command.get("doing", ""),
    )
    return bus.snapshot()


class Handler(BaseHTTPRequestHandler):
    server_version = "HerWorld/1.0"

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_GET(self):
        path = unquote(urlparse(self.path).path)
        if path == "/state":
            self._json(bus.snapshot())
            return
        if path == "/events":
            self._json(bus.events(100))
            return
        if path == "/stream":
            self._stream()
            return
        if path == "/town/perception":
            self._json(get_town_perception())
            return
        if path == "/town/weather":
            self._json(town_sim.weather_payload())
            return
        if path == "/town/economy":
            self._json(town_sim.economy_payload())
            return
        if path == "/town/command":
            self._json({"ok": True, "command": get_town_command()})
            return
        if path == "/town/frame":
            self._file(FRAME_IMAGE)
            return
        if path == "/town/frame/meta":
            self._json(get_town_frame_meta())
            return
        if path in ("/", "/index.html", "/town"):
            self._file(WORLD_ROOT / "town.html")
            return
        if path == "/diorama":
            self._file(WORLD_ROOT / "diorama.html")
            return
        if path == "/play":
            self._file(WORLD_ROOT / "index.html")
            return
        if path == "/favicon.ico":
            self.send_response(204)
            self.end_headers()
            return
        if path.startswith("/js/"):
            self._file(self._safe(WORLD_ROOT / "js", path[len("/js/"):]))
            return
        if path.startswith("/assets/"):
            self._file(self._safe(WORLD_ROOT / "assets", path[len("/assets/"):]))
            return
        self._json({"ok": False, "msg": "not found"}, status=404)

    def do_POST(self):
        path = unquote(urlparse(self.path).path)
        if path == "/command":
            self._command()
            return
        if path == "/interact":
            self._interact()
            return
        if path == "/town/perception":
            self._town_perception()
            return
        if path == "/town/economy":
            self._town_economy()
            return
        if path == "/town/save":
            self._town_save()
            return
        if path == "/town/frame":
            self._town_frame()
            return
        length = int(self.headers.get("Content-Length") or 0)
        if length:
            try:
                self.rfile.read(length)
            except OSError:
                pass
        self._json({"ok": False, "msg": "not found"}, status=404)

    def _read_body(self):
        length = int(self.headers.get("Content-Length") or 0)
        raw = self.rfile.read(length) if length else b""
        payload = json.loads(raw.decode("utf-8")) if raw else {}
        if not isinstance(payload, dict):
            raise ValueError("invalid json")
        return payload

    def _command(self):
        try:
            payload = self._read_body()
        except (ValueError, UnicodeDecodeError, OSError):
            self._json({"ok": False, "msg": "invalid json"}, status=400)
            return
        try:
            state = apply_command(payload)
        except ValueError as exc:
            self._json({"ok": False, "msg": str(exc)}, status=400)
            return
        self._json({"ok": True, "state": state})

    def _interact(self):
        try:
            payload = self._read_body()
        except (ValueError, UnicodeDecodeError, OSError):
            self._json({"ok": False, "msg": "invalid json"}, status=400)
            return
        try:
            state = bus.interact(payload.get("action"))
            town_sim.interact(payload.get("action"))
        except (ValueError, UnicodeDecodeError, OSError) as exc:
            self._json({"ok": False, "msg": str(exc)}, status=400)
            return
        self._json({"ok": True, "state": state})

    def _town_perception(self):
        try:
            payload = self._read_body()
        except (ValueError, UnicodeDecodeError, OSError):
            self._json({"ok": False, "msg": "invalid json"}, status=400)
            return
        set_town_perception(payload)
        self._json({"ok": True})

    def _town_frame(self):
        try:
            payload = self._read_body()
        except (ValueError, UnicodeDecodeError, OSError):
            self._json({"ok": False, "msg": "invalid json"}, status=400)
            return
        try:
            meta = save_town_frame(payload)
        except ValueError as exc:
            self._json({"ok": False, "msg": str(exc)}, status=400)
            return
        self._json({"ok": True, "meta": meta})

    def _town_economy(self):
        try:
            payload = self._read_body()
        except (ValueError, UnicodeDecodeError, OSError):
            self._json({"ok": False, "msg": "invalid json"}, status=400)
            return
        action = str(payload.get("action") or "").strip().lower()
        try:
            if action == "work":
                result = town_sim.start_work(payload.get("minutes") or 10)
            elif action == "buy":
                result = town_sim.buy_food(payload.get("food"), payload.get("qty") or 1)
            elif action == "feed":
                result = town_sim.feed_food(
                    payload.get("food") or "",
                    source=str(payload.get("source") or "user"),
                )
            elif action == "cook":
                result = town_sim.cook(
                    payload.get("recipe") or "",
                    source=str(payload.get("source") or "user"),
                )
            elif action == "feed_cat":
                result = town_sim.feed_cat()
            elif action == "tip":
                result = town_sim.tip(payload.get("amount") or 0)
            else:
                raise ValueError("unknown action")
        except (ValueError, TypeError) as exc:
            self._json({"ok": False, "msg": str(exc)}, status=400)
            return
        self._json(result)

    def _town_save(self):
        with town_sim.lock:
            town_sim._save_economy()
        self._json({"ok": True, "msg": "saved"})

    def _safe(self, base, relative):
        base = base.resolve()
        target = (base / posixpath.normpath(relative)).resolve()
        try:
            target.relative_to(base)
        except ValueError:
            return None
        return target

    def _stream(self):
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Connection", "keep-alive")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        last = None
        idle = 0
        try:
            while True:
                state = bus.snapshot()
                interaction = state.get("interaction") or {}
                signature = (
                    state.get("zone"),
                    state.get("pose"),
                    state.get("doing"),
                    state.get("picked_up"),
                    state.get("expression"),
                    interaction.get("seq"),
                    state.get("mood_label"),
                    state.get("hour_light"),
                    state.get("controlled"),
                )
                if signature != last:
                    last = signature
                    self.wfile.write(b"data: " + json_bytes(state) + b"\n\n")
                    self.wfile.flush()
                    idle = 0
                else:
                    idle += 1
                    if idle >= 15:
                        self.wfile.write(b": ping\n\n")
                        self.wfile.flush()
                        idle = 0
                time.sleep(1.0)
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError, OSError):
            pass
        finally:
            self.close_connection = True

    def _file(self, target):
        if target is None or not target.is_file():
            self._json({"ok": False, "msg": "not found"}, status=404)
            return
        content_type = mimetypes.guess_type(str(target))[0] or "application/octet-stream"
        if target.suffix == ".js":
            content_type = "text/javascript"
        if content_type.startswith("text/") or content_type in (
            "application/javascript",
            "application/json",
        ):
            content_type += "; charset=utf-8"
        try:
            payload = target.read_bytes()
        except OSError:
            self._json({"ok": False, "msg": "read error"}, status=500)
            return
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(payload)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        try:
            self.wfile.write(payload)
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            pass

    def _json(self, data, status=200):
        payload = json_bytes(data)
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(payload)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        try:
            self.wfile.write(payload)
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            pass

    def log_message(self, fmt, *args):
        # 只保留错误，避免每 3 秒的轮询刷屏
        if args and str(args[0]).startswith(("4", "5")):
            print(f"[http] {self.address_string()} {fmt % args}")


class TownServer(ThreadingHTTPServer):
    daemon_threads = True

    def handle_error(self, request, client_address):
        exc = sys.exc_info()[1]
        if isinstance(exc, (ConnectionResetError, ConnectionAbortedError, BrokenPipeError)):
            return
        super().handle_error(request, client_address)


def main():
    bus.poll_all()
    thread = threading.Thread(target=poll_loop, name="her-world-poll", daemon=True)
    thread.start()
    server = TownServer((HOST, PORT), Handler)
    print("her-world")
    print(f"http://{HOST}:{PORT}/")
    print("data: C:\\Users\\zero\\.astrbot\\data\\plugin_data (read-only)")
    try:
        server.serve_forever(poll_interval=0.5)
    except KeyboardInterrupt:
        pass
    finally:
        _stop_event.set()
        server.server_close()
        print("\nstopped")


if __name__ == "__main__":
    main()

"""适配器基类：所有数据源都继承 Adapter，实现 read()。"""

import json
import os
from pathlib import Path

DATA_ROOT = os.environ.get("HER_WORLD_DATA_ROOT") or str(
    Path.home() / ".astrbot" / "data" / "plugin_data"
)


class Adapter:
    name = "base"
    interval = 3.0
    enabled = True

    def read(self):
        """返回 WorldEvent 列表。读不到返回 []，绝不抛异常。"""
        return []

    def path(self, *parts):
        return os.path.join(DATA_ROOT, *parts)

    def load_json(self, *parts):
        path = self.path(*parts)
        if not os.path.exists(path):
            return None
        try:
            with open(path, encoding="utf-8-sig") as handle:
                return json.load(handle)
        except Exception:
            return None

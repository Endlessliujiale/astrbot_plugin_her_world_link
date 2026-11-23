"""适配器自动发现。单个适配器导入失败只记录，不影响整体。"""

import importlib
import logging
import os
import pkgutil

from .base import Adapter

logger = logging.getLogger("her-world.adapters")


def get_all_adapters():
    package_name = __name__
    package_dir = os.path.dirname(__file__)
    modules = sorted(pkgutil.iter_modules([package_dir]), key=lambda item: item.name)
    for module_info in modules:
        if module_info.name == "base" or module_info.name.startswith("_"):
            continue
        try:
            importlib.import_module(f"{package_name}.{module_info.name}")
        except Exception:
            logger.exception("适配器导入失败，已跳过：%s", module_info.name)

    adapters = []
    for cls in Adapter.__subclasses__():
        try:
            adapter = cls()
            if getattr(adapter, "enabled", True):
                adapters.append(adapter)
        except Exception:
            logger.exception("适配器实例化失败，已跳过：%s", cls.__name__)
    return adapters

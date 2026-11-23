"""小世界 HTTP 客户端，只用标准库。"""

import json
import urllib.error
import urllib.request


class WorldUnavailable(Exception):
    pass


class WorldClient:
    def __init__(self, base_url, timeout=3.0):
        self.base_url = str(base_url).rstrip("/")
        self.timeout = timeout

    def _request(self, method, path, payload=None):
        data = None
        headers = {"Accept": "application/json"}
        if payload is not None:
            data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
            headers["Content-Type"] = "application/json; charset=utf-8"
        request = urllib.request.Request(
            f"{self.base_url}{path}",
            data=data,
            headers=headers,
            method=method,
        )
        try:
            with urllib.request.urlopen(request, timeout=self.timeout) as response:
                body = response.read().decode("utf-8")
                return json.loads(body) if body else {}
        except (urllib.error.URLError, TimeoutError, OSError, ValueError) as exc:
            raise WorldUnavailable(str(exc)) from exc

    def get_state(self):
        return self._request("GET", "/state")

    def get_events(self):
        return self._request("GET", "/events")

    def get_town_perception(self):
        return self._request("GET", "/town/perception")

    def get_town_weather(self):
        return self._request("GET", "/town/weather")

    def get_town_economy(self):
        return self._request("GET", "/town/economy")

    def post_town_economy(self, action, **params):
        payload = {"action": action}
        payload.update(params)
        return self._request("POST", "/town/economy", payload)

    def save_town_state(self):
        return self._request("POST", "/town/save", {})

    def get_town_frame_meta(self):
        return self._request("GET", "/town/frame/meta")

    def get_town_frame(self):
        request = urllib.request.Request(
            f"{self.base_url}/town/frame",
            headers={"Accept": "image/jpeg"},
            method="GET",
        )
        try:
            with urllib.request.urlopen(request, timeout=self.timeout) as response:
                return response.read()
        except (urllib.error.URLError, TimeoutError, OSError) as exc:
            raise WorldUnavailable(str(exc)) from exc

    def command(self, action, **params):
        payload = {"action": action}
        payload.update(params)
        return self._request("POST", "/command", payload)

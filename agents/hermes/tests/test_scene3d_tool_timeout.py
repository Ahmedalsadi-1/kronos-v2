from __future__ import annotations

import importlib.util
import io
import os
from pathlib import Path
import unittest
from unittest.mock import patch


class Scene3dTransportTest(unittest.TestCase):
    def test_scene_download_has_a_separate_transport_budget(self):
        plugin_path = Path(__file__).parents[1] / "plugins" / "kronterm-tools" / "__init__.py"
        spec = importlib.util.spec_from_file_location("scene3d_timeout_plugin", plugin_path)
        plugin = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(plugin)
        budgets = []

        def request(_request, timeout):
            budgets.append(timeout)
            return io.BytesIO(b"{}")

        with patch.dict(os.environ, {
            "HERMES_KRONTERM_NATIVE_TOOL_URL": "http://127.0.0.1:9119/native",
            "KRONTERM_NATIVE_TOOL_TOKEN": "test-token",
        }), patch.object(plugin, "_open_request", request):
            for name in ("scene3d_tripo_generate", "scene3d_tripo_task", "scene3d_tripo_import"):
                plugin._bridge_request({"method": "call", "name": name, "arguments": {}})
        self.assertEqual(budgets, [45, 45, 135])


if __name__ == "__main__":
    unittest.main()

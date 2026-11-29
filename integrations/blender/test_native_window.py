# Copyright 2026, KronOS.
# SPDX-License-Identifier: Apache-2.0

import ast
from pathlib import Path
from types import SimpleNamespace
import unittest
from unittest.mock import Mock


def blender_window(pointer, width=1000, height=700):
    return SimpleNamespace(as_pointer=lambda: pointer, width=width, height=height)


def load_native_window(windows):
    source = Path(__file__).with_name("native_window.py")
    tree = ast.parse(source.read_text(), filename=str(source))
    tree.body = [node for node in tree.body if not (
        isinstance(node, ast.Import) and any(alias.name in {"bpy", "sys"} for alias in node.names)
    ) and not (
        isinstance(node, ast.If) and isinstance(node.test, ast.Compare)
        and isinstance(node.test.left, ast.Attribute)
        and isinstance(node.test.left.value, ast.Name)
        and node.test.left.value.id == "sys" and node.test.left.attr == "platform"
    )]
    namespace = {
        "__name__": "native_window_under_test",
        "__file__": str(source),
        "bpy": SimpleNamespace(context=SimpleNamespace(window_manager=SimpleNamespace(windows=windows))),
        "sys": SimpleNamespace(platform="darwin"),
        "Objc": SimpleNamespace(objc_getClass=Mock(return_value=11)),
    }
    exec(compile(tree, str(source), "exec"), namespace)
    return namespace


class NativeMessages:
    def __init__(self, namespace, specs):
        self.namespace = namespace
        self.specs = specs
        self.resized = []
        self.moved = []
        self.origins = {spec["id"]: (80, 60) for spec in specs}
        self.policy = 0
        self.levels = {spec["id"]: 0 for spec in specs}
        self.collections = {spec["id"]: 0 for spec in specs}
        self.message = Mock(side_effect=self.dispatch)

    def dispatch(self, target, selector, result=None, arguments=(), values=()):
        if (target, selector) == (11, "sharedApplication"):
            return 12
        if (target, selector) == (12, "windows"):
            return 13
        if (target, selector) == (12, "activationPolicy"):
            return self.policy
        if (target, selector) == (12, "setActivationPolicy:"):
            self.policy = values[0]
            return True
        if (target, selector) == (13, "count"):
            return len(self.specs)
        if (target, selector) == (13, "objectAtIndex:"):
            return 1000 + self.specs[values[0]]["id"]
        spec = next((item for item in self.specs if target in {1000 + item["id"], 100000 + item["id"]}), None)
        if spec is None:
            raise AssertionError(f"Unexpected native target {target} / {selector}")
        if selector == "windowNumber":
            return spec["id"]
        if selector == "styleMask":
            return spec.get("style", 1)
        if selector == "contentView":
            return 100000 + spec["id"]
        if selector == "collectionBehavior":
            return self.collections.get(spec["id"],0)
        if selector == "setCollectionBehavior:":
            self.collections[spec["id"]] = values[0]
            return None
        if selector == "level":
            return self.levels.get(spec["id"],0)
        if selector == "setLevel:":
            self.levels[spec["id"]] = values[0]
            return None
        if selector == "setFrameOrigin:":
            origin = (values[0].x, values[0].y)
            self.origins[spec["id"]] = origin
            self.moved.append((target, *origin))
            return None
        if selector == "frame":
            rect = self.namespace["Rect"]()
            rect.origin.x, rect.origin.y = self.origins.get(spec["id"], (80, 60))
            return rect
        if selector == "bounds":
            rect = self.namespace["Rect"]()
            rect.size.width = spec.get("width", 500)
            rect.size.height = spec.get("height", 350)
            return rect
        if selector == "backingScaleFactor":
            return spec.get("scale", 2)
        if selector == "setContentSize:":
            self.resized.append((target, values[0].width, values[0].height))
            return None
        raise AssertionError(f"Unexpected native selector {selector}")


class NativeWindowTests(unittest.TestCase):
    def setup_native(self, windows, specs):
        self.namespace = load_native_window(windows)
        self.messages = NativeMessages(self.namespace, specs)
        self.namespace["message"] = self.messages.message
        self.namespace["desktop_window_level"] = lambda: -2147483623
        return self.namespace

    def test_singleton_addition_pairs_exactly_one_blender_and_native_window(self):
        window = blender_window(101)
        native = self.setup_native([window], [{"id": 7}])
        native["sync"]()
        self.assertEqual(native["Bindings"], {"101": 7})
        self.assertEqual(native["window_id"](window), 7)
        self.assertEqual(native["Native"][7], (1007, 1000, 700, 2))

    def test_same_size_windows_remain_unbound_when_identity_is_ambiguous(self):
        native = self.setup_native([blender_window(101), blender_window(202)], [{"id": 7}, {"id": 8}])
        native["sync"]()
        self.assertEqual(native["Bindings"], {})
        self.assertEqual(set(native["Native"]), {7, 8})
        native["sync"]()
        self.assertEqual(native["Bindings"], {})
        self.assertEqual(self.messages.resized, [])

    def test_unique_observed_framebuffer_sizes_match_at_backing_scale(self):
        native = self.setup_native(
            [blender_window(101, 1200, 900), blender_window(202, 800, 600)],
            [{"id": 7, "width": 400, "height": 300}, {"id": 8, "width": 600, "height": 450}],
        )
        native["sync"]()
        self.assertEqual(native["Bindings"], {"101": 8, "202": 7})

    def test_stale_bindings_and_native_records_are_removed(self):
        native = self.setup_native([blender_window(101)], [])
        native["Bindings"].update({"101": 7, "removed-window": 8})
        native["Native"][7] = (1007, 1000, 700, 2)
        native["sync"]()
        self.assertEqual(native["Bindings"], {})
        self.assertEqual(native["Native"], {})

    def test_existing_binding_disambiguates_a_later_same_size_addition(self):
        native = self.setup_native([blender_window(101), blender_window(202)], [{"id": 7}, {"id": 8}])
        native["Bindings"]["101"] = 8
        native["sync"]()
        self.assertEqual(native["Bindings"], {"101": 8, "202": 7})

    def test_non_document_native_windows_are_not_candidates(self):
        native = self.setup_native([blender_window(101)], [{"id": 7, "style": 0}, {"id": 8}])
        native["sync"]()
        self.assertEqual(native["Bindings"], {"101": 8})
        self.assertNotIn(7, native["Native"])

    def test_resize_rejects_invalid_sizes_before_native_calls(self):
        window = blender_window(101)
        native = self.setup_native([window], [{"id": 7}])
        for width, height in ((True, 600), (800, False), (319, 600), (800, 239), (7681, 600),
                              (800, 4321), (800.0, 600), ("800", 600), (800, None)):
            with self.subTest(width=width, height=height), self.assertRaises(ValueError):
                native["resize"](window, width, height)
        self.messages.message.assert_not_called()

    def test_resize_uses_only_the_registered_native_window_and_divides_by_scale(self):
        window = blender_window(101)
        native = self.setup_native([window, blender_window(202)], [{"id": 7}, {"id": 8}])
        native["Bindings"].update({"101": 8, "202": 7})
        result = native["resize"](window, 1600, 1000)
        self.assertEqual(result, {"resized": True, "width": 1600, "height": 1000})
        self.assertEqual(self.messages.resized, [(1008, 800, 500)])

    def test_resize_refuses_ambiguous_identity(self):
        window = blender_window(101)
        native = self.setup_native([window, blender_window(202)], [{"id": 7}, {"id": 8}])
        with self.assertRaisesRegex(RuntimeError, "ambiguous"):
            native["resize"](window, 1600, 1000)
        self.assertEqual(self.messages.resized, [])

    def test_embedded_mode_moves_only_owned_windows_and_restores_origins_and_policy(self):
        native = self.setup_native([blender_window(101)], [{"id":7}])
        result = native["set_embedded"](True)
        self.assertEqual(native["Bindings"],{"101":7})
        self.assertEqual(result,{"enabled":True,"windows":1})
        self.assertEqual(self.messages.moved,[(1007,-32000,-32000)])
        self.assertEqual(self.messages.policy,1)
        self.assertEqual(self.messages.levels[7],-2147483624)
        self.assertEqual(self.messages.collections[7],(1<<3)|(1<<6))
        native["sync"]()
        self.assertEqual(native["OriginalOrigins"],{7:(80,60)})
        self.assertEqual(len(self.messages.moved),1)
        native["set_embedded"](False)
        self.assertEqual(self.messages.moved[-1],(1007,80,60))
        self.assertEqual(self.messages.policy,0)
        self.assertEqual(self.messages.levels[7],0)
        self.assertEqual(self.messages.collections[7],0)
        self.assertEqual(native["OriginalOrigins"],{})
        self.assertEqual(native["OriginalLevels"],{})

    def test_new_managed_windows_are_embedded_after_binding_without_losing_original_geometry(self):
        native=self.setup_native([blender_window(101)],[{"id":7}])
        native["set_embedded"](True)
        native["bpy"].context.window_manager.windows.append(blender_window(202))
        self.messages.specs.append({"id":8})
        native["sync"]()
        self.assertEqual(native["Bindings"],{"101":7,"202":8})
        self.assertEqual(self.messages.moved,[(1007,-32000,-32000),(1008,-32000,-32000)])
        self.assertEqual(native["OriginalOrigins"],{7:(80,60),8:(80,60)})
        native["set_embedded"](False)
        self.assertEqual(self.messages.origins,{7:(80,60),8:(80,60)})

    def test_embedded_mode_rejects_nonboolean_without_native_side_effects(self):
        native=self.setup_native([blender_window(101)],[{"id":7}])
        with self.assertRaises(ValueError):
            native["set_embedded"](1)
        self.messages.message.assert_not_called()

    def test_non_macos_mapping_and_resize_never_invoke_appkit(self):
        window = blender_window(101)
        native = self.setup_native([window], [{"id": 7}])
        native["sys"].platform = "linux"
        native["sync"]()
        self.assertEqual(native["Bindings"], {})
        with self.assertRaisesRegex(RuntimeError, "macOS"):
            native["resize"](window, 1600, 1000)
        self.messages.message.assert_not_called()


if __name__ == "__main__":
    unittest.main()

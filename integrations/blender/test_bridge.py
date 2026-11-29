# Copyright 2026, KronOS.
# SPDX-License-Identifier: Apache-2.0

import ast
from contextlib import nullcontext
from pathlib import Path
from types import SimpleNamespace
import unittest
import sys
import tempfile
from unittest.mock import Mock, patch


class EnumItems(list):
    def keys(self):
        return [item.identifier for item in self]


def enum_property(*identifiers):
    return SimpleNamespace(enum_items=EnumItems(
        SimpleNamespace(identifier=value, name=value.replace("_", " ").title())
        for value in identifiers
    ))


class NamedCollection(list):
    def get(self, name):
        return next((item for item in self if item.name == name), None)


class Properties(list):
    def get(self, identifier):
        return next((item for item in self if item.identifier == identifier), None)


def rna_property(identifier, type, *choices, readonly=False):
    return SimpleNamespace(identifier=identifier, name=identifier, type=type, is_readonly=readonly,
                           is_enum_flag=False, enum_items=enum_property(*choices).enum_items, description="")


class Area:
    def __init__(self, pointer):
        self.pointer = pointer
        self.type = "VIEW_3D"
        self._ui_type = "VIEW_3D"
        self.x, self.y, self.width, self.height = 10, 20, 101, 51
        self.regions = [
            SimpleNamespace(type="HEADER", as_pointer=lambda: pointer + 1000, x=10, y=60, width=101, height=11),
            SimpleNamespace(type="WINDOW", as_pointer=lambda: pointer + 2000, x=10, y=20, width=101, height=40),
        ]

    def as_pointer(self):
        return self.pointer

    @property
    def ui_type(self):
        return self._ui_type

    @ui_type.setter
    def ui_type(self, value):
        if value == "INVALID_SUBTYPE":
            raise ValueError("invalid subtype")
        self._ui_type = value


def window(pointer, area):
    return SimpleNamespace(
        as_pointer=lambda: pointer, width=800, height=600,
        workspace=SimpleNamespace(name="Layout"), scene=SimpleNamespace(name="Scene"),
        screen=SimpleNamespace(name="Layout", areas=[area]), event_simulate=Mock(),
    )


def load_bridge(fake_bpy):
    source = Path(__file__).with_name("bridge.py")
    tree = ast.parse(source.read_text(), filename=str(source))
    tree.body = [node for node in tree.body if not (
        isinstance(node, ast.Import) and any(alias.name == "bpy" for alias in node.names)
    )]
    final = tree.body[-1]
    if not (isinstance(final, ast.Expr) and isinstance(final.value, ast.Call)
            and isinstance(final.value.func, ast.Name) and final.value.func.id == "start"):
        raise AssertionError("Bridge must end with an explicit start() call")
    tree.body.pop()
    namespace = {"bpy": fake_bpy, "__name__": "bridge_under_test", "__file__": str(source)}
    native = SimpleNamespace(sync=Mock(), window_id=Mock(return_value=None), resize=Mock())
    with patch.dict(sys.modules, {"native_window": native}):
        exec(compile(tree, str(source), "exec"), namespace)
    return SimpleNamespace(**namespace)


class BridgeTests(unittest.TestCase):
    def setUp(self):
        self.area = Area(101)
        self.other_area = Area(202)
        self.window = window(1, self.area)
        self.other_window = window(2, self.other_area)
        self.bpy = SimpleNamespace(
            app=SimpleNamespace(version_string="4.5.16"),
            data=SimpleNamespace(filepath="/project/test.blend", scenes=NamedCollection([SimpleNamespace(name="Scene"), SimpleNamespace(name="Other Scene")]), workspaces=NamedCollection([SimpleNamespace(name="Layout"), SimpleNamespace(name="Sculpting")])),
            types=SimpleNamespace(
                Area=SimpleNamespace(bl_rna=SimpleNamespace(properties={
                    "type": enum_property("", "EMPTY", "VIEW_3D", "NODE_EDITOR")
                })),
                Event=SimpleNamespace(bl_rna=SimpleNamespace(properties={
                    "type": enum_property("A", "LEFTMOUSE", "MOUSEMOVE", "TIMER", "WINDOW_DEACTIVATE",
                                          "EVT_DROP", "NDOF_MOTION", "NONE", "FILESELECT")
                })),
            ),
            context=SimpleNamespace(
                window_manager=SimpleNamespace(windows=[self.window, self.other_window]),
                temp_override=Mock(side_effect=lambda **kwargs: nullcontext()),
            ),
            ops=SimpleNamespace(object=SimpleNamespace(mode_set=SimpleNamespace(get_rna_type=lambda: SimpleNamespace(properties={"mode":enum_property("OBJECT", "EDIT")}))), screen=SimpleNamespace(
                screenshot_area=Mock(return_value={"FINISHED"}), area_dupli=Mock(return_value={"FINISHED"})
            )),
        )
        self.bridge = load_bridge(self.bpy)
        self.payload = {"windowId": "1", "areaId": "101"}
        self.frames = Path("/tmp/kronos-bridge-unit-frames")

    def test_state_discovers_runtime_editors_and_geometry(self):
        result = self.bridge.state()
        self.assertEqual(result["version"], "4.5.16")
        self.assertEqual(result["filepath"], "/project/test.blend")
        self.assertEqual(result["scenes"], ["Scene", "Other Scene"])
        self.assertEqual([item["id"] for item in result["editors"]], ["VIEW_3D", "NODE_EDITOR"])
        area = result["windows"][0]["areas"][0]
        self.assertEqual({key: area[key] for key in ("id", "type", "uiType", "x", "y", "width", "height")}, {
            "id": "101", "type": "VIEW_3D", "uiType": "VIEW_3D", "x": 10, "y": 20, "width": 101, "height": 51,
        })
        self.assertEqual(area["regions"][1], {"id":"2101", "type":"WINDOW", "x":10,"y":20,"width":101,"height":40})
        self.assertEqual(result["modes"], [{"id":"OBJECT","label":"Object"},{"id":"EDIT","label":"Edit"}])
        self.assertEqual(result["workspaces"], ["Layout", "Sculpting"])
        self.assertTrue(result["sessionId"])
        self.bridge.native_window.sync.assert_called_once()
        self.assertEqual(result["windows"][1]["id"], "2")

    def test_target_enforces_area_ownership(self):
        self.assertEqual(self.bridge.target(self.payload), (self.window, self.area, self.area.regions[1]))
        for payload in ({"windowId": "1", "areaId": "202"}, {"windowId": "3", "areaId": "101"}, {}):
            with self.subTest(payload=payload), self.assertRaisesRegex(ValueError, "no longer exists"):
                self.bridge.target(payload)

    def test_target_without_window_region(self):
        self.area.regions = []
        self.assertEqual(self.bridge.target(self.payload), (self.window, self.area, None))

    def test_normalized_coordinates_validate_bounds_and_types(self):
        self.assertEqual(self.bridge.normalized({}, "x"), 0.5)
        for value in (0, 0.25, 1):
            self.assertEqual(self.bridge.normalized({"x": value}, "x"), value)
        for value in (True, False, None, "0.5", float("nan"), float("inf"), -0.01, 1.01):
            with self.subTest(value=value), self.assertRaises(ValueError):
                self.bridge.normalized({"x": value}, "x")

    def test_input_maps_area_top_left_to_window_bottom_left(self):
        for x, y, expected in ((0, 0, (10, 70)), (1, 1, (110, 20)), (0.5, 0.5, (60, 45))):
            self.bridge.input_event({"type": "LEFTMOUSE", "x": x, "y": y}, self.window, self.area)
            arguments = self.window.event_simulate.call_args.kwargs
            self.assertEqual((arguments["x"], arguments["y"]), expected)

    def test_input_forwards_keyboard_and_modifier_flags(self):
        result = self.bridge.input_event({
            "type": "A", "value": "PRESS", "unicode": "a", "ctrl": True, "shift": True,
            "alt": True, "oskey": True,
        }, self.window, self.area)
        self.assertEqual(result, {"queued": True})
        arguments = self.window.event_simulate.call_args.kwargs
        for name in ("ctrl", "shift", "alt", "oskey"):
            self.assertIs(arguments[name], True)
        self.assertEqual(arguments["unicode"], "a")

    def test_empty_unicode_is_omitted_for_button_release_and_motion(self):
        # Blender distinguishes absent Unicode from an explicitly supplied empty string.
        for event, value in (("LEFTMOUSE", "RELEASE"), ("MOUSEMOVE", "NOTHING"), ("A", "PRESS")):
            for fields in ({}, {"unicode": ""}):
                with self.subTest(event=event, value=value, fields=fields):
                    self.bridge.input_event({"type": event, "value": value, **fields}, self.window, self.area)
                    arguments = self.window.event_simulate.call_args.kwargs
                    self.assertNotIn("unicode", arguments)
                    self.assertEqual(arguments["value"], value)

    def test_non_ascii_unicode_character_is_preserved(self):
        character = chr(0xE9)
        self.bridge.input_event({"type": "A", "unicode": character}, self.window, self.area)
        self.assertEqual(self.window.event_simulate.call_args.kwargs["unicode"], character)

    def test_input_rejects_unknown_and_internal_events(self):
        for event in ("UNRECOGNIZED", "TIMER", "WINDOW_DEACTIVATE", "EVT_DROP", "NDOF_MOTION", "NONE", "FILESELECT"):
            with self.subTest(event=event), self.assertRaises(ValueError):
                self.bridge.input_event({"type": event}, self.window, self.area)
        self.window.event_simulate.assert_not_called()

    def test_input_rejects_invalid_fields_before_simulation(self):
        for fields in ({"value": "CLICK"}, {"unicode": "ab"}, {"unicode": None}, {"ctrl": 1}, {"x": -1}):
            with self.subTest(fields=fields), self.assertRaises(ValueError):
                self.bridge.input_event({"type": "A", **fields}, self.window, self.area)
        self.window.event_simulate.assert_not_called()

    def test_editor_switch_uses_owned_context(self):
        result = self.bridge.dispatch("set_editor", {**self.payload, "type": "NODE_EDITOR"}, self.frames)
        self.assertEqual(self.area.type, "NODE_EDITOR")
        self.assertEqual(result["windows"][0]["areas"][0]["type"], "NODE_EDITOR")
        self.bpy.context.temp_override.assert_called_once_with(
            window=self.window, area=self.area, region=self.area.regions[1]
        )

    def test_editor_switch_rolls_back_invalid_subtype(self):
        with self.assertRaisesRegex(ValueError, "invalid subtype"):
            self.bridge.dispatch("set_editor", {
                **self.payload, "type": "NODE_EDITOR", "uiType": "INVALID_SUBTYPE",
            }, self.frames)
        self.assertEqual((self.area.type, self.area.ui_type), ("VIEW_3D", "VIEW_3D"))

    def test_editor_switch_rejects_unknown_and_empty_type(self):
        for editor in ("UNKNOWN", "EMPTY"):
            with self.subTest(editor=editor), self.assertRaises(ValueError):
                self.bridge.dispatch("set_editor", {**self.payload, "type": editor}, self.frames)
        self.assertEqual(self.area.type, "VIEW_3D")

    def test_failed_screenshot_does_not_publish_file(self):
        self.bpy.ops.screen.screenshot_area.return_value = {"CANCELLED"}
        with patch.object(self.bridge.os, "replace") as replace:
            with self.assertRaisesRegex(RuntimeError, "could not capture"):
                self.bridge.dispatch("frame", self.payload, self.frames)
            replace.assert_not_called()

    def test_screenshot_exception_does_not_publish_file(self):
        self.bpy.ops.screen.screenshot_area.side_effect = RuntimeError("no graphics context")
        with patch.object(self.bridge.os, "replace") as replace:
            with self.assertRaisesRegex(RuntimeError, "no graphics context"):
                self.bridge.dispatch("frame", self.payload, self.frames)
            replace.assert_not_called()

    def test_whole_window_and_region_input_preserve_distinct_coordinate_spaces(self):
        self.bridge.dispatch("input", {"windowId":"1", "type":"LEFTMOUSE", "x":1,"y":0}, self.frames)
        self.assertEqual(self.window.event_simulate.call_args.kwargs["x"], 799)
        self.assertEqual(self.window.event_simulate.call_args.kwargs["y"], 599)
        self.bridge.dispatch("input", {**self.payload,"regionId":"2101", "type":"LEFTMOUSE", "x":1,"y":0}, self.frames)
        self.assertEqual(self.window.event_simulate.call_args.kwargs["x"], 110)
        self.assertEqual(self.window.event_simulate.call_args.kwargs["y"], 59)
        with self.assertRaisesRegex(ValueError,"region no longer exists"):
            self.bridge.target({**self.payload,"regionId":"2202"})

    def test_workspace_and_scene_names_resolve_to_existing_shared_datablocks(self):
        self.bridge.dispatch("set_workspace", {"windowId":"1","name":"Sculpting"}, self.frames)
        self.assertIs(self.window.workspace, self.bpy.data.workspaces[1])
        self.bridge.dispatch("set_scene", {"windowId":"1","name":"Other Scene"}, self.frames)
        self.assertIs(self.window.scene, self.bpy.data.scenes[1])
        with self.assertRaisesRegex(ValueError,"does not exist"):
            self.bridge.dispatch("set_scene", {"windowId":"1","name":"missing"}, self.frames)

    def test_mode_change_validates_mode_and_native_poll(self):
        mode_set = Mock(return_value={"FINISHED"})
        mode_set.get_rna_type.return_value = SimpleNamespace(properties={"mode":enum_property("OBJECT","EDIT")})
        self.bpy.ops.object.mode_set = mode_set
        self.bridge.dispatch("set_mode", {**self.payload,"mode":"EDIT"}, self.frames)
        mode_set.assert_called_once_with(mode="EDIT")
        with self.assertRaisesRegex(ValueError,"Unknown Blender object mode"):
            self.bridge.dispatch("set_mode", {**self.payload,"mode":"ARBITRARY"}, self.frames)
        mode_set.poll.return_value = False
        with self.assertRaisesRegex(ValueError,"does not support"):
            self.bridge.dispatch("set_mode", {**self.payload,"mode":"OBJECT"}, self.frames)

    def test_space_settings_allow_context_enums_and_region_visibility_only(self):
        space = SimpleNamespace(context="OBJECT",show_region_ui=True,arbitrary="old", readonly="OBJECT",
                                bl_rna=SimpleNamespace(properties=Properties([
                                    rna_property("context","ENUM","OBJECT","MATERIAL"),
                                    rna_property("show_region_ui","BOOLEAN"),
                                    rna_property("arbitrary","STRING"),
                                    rna_property("readonly","ENUM","OBJECT",readonly=True),
                                ])))
        self.area.spaces = SimpleNamespace(active=space)
        self.area.tag_redraw = Mock()
        self.bridge.dispatch("set_space", {**self.payload,"property":"show_region_ui","value":False}, self.frames)
        self.assertIs(space.show_region_ui, False)
        self.bridge.dispatch("set_space", {**self.payload,"property":"context","value":"MATERIAL"}, self.frames)
        self.assertEqual(space.context,"MATERIAL")
        for property_name,value in (("arbitrary","new"),("readonly","MATERIAL"),("show_region_ui",1),("context",42)):
            with self.subTest(property_name=property_name), self.assertRaises(ValueError):
                self.bridge.dispatch("set_space", {**self.payload,"property":property_name,"value":value}, self.frames)
        self.assertEqual(space.arbitrary,"old")

    def test_registered_ui_catalog_recurses_and_paginates_without_unregistered_classes(self):
        class Panel:
            pass
        class Parent(Panel):
            is_registered=True
            bl_idname="PARENT_PT_test"
            bl_label="Parent"
        class Child(Parent):
            bl_idname="CHILD_PT_test"
            bl_label="Child"
        class Disabled(Panel):
            is_registered=False
        self.bpy.types.Panel=Panel
        self.bpy.types.Menu=type("Menu",(),{})
        self.bpy.types.UIList=type("UIList",(),{})
        result = self.bridge.catalog({"kind":"panels","offset":1,"limit":1})
        self.assertEqual(result["total"],2)
        self.assertEqual(result["items"][0]["id"],"PARENT_PT_test")
        result = self.bridge.catalog({"kind":"panels","query":"child"})
        self.assertEqual(result["total"],1)
        self.assertEqual(result["items"][0]["id"],"CHILD_PT_test")
        for fields in ({"offset":-1},{"offset":0.5},{"limit":201},{"limit":True},{"query":1}):
            with self.subTest(fields=fields), self.assertRaises(ValueError):
                self.bridge.catalog({"kind":"panels",**fields})

    def test_native_ui_open_requires_registered_menu_or_panel(self):
        registered = {"TEST_MT_menu": object}
        self.bpy.ops.wm=SimpleNamespace(call_menu=Mock(return_value={"FINISHED"}))
        with patch.dict(self.bridge.dispatch.__globals__,{"registered_classes":Mock(return_value=registered)}):
            self.bridge.dispatch("open_ui", {**self.payload,"kind":"menus","id":"TEST_MT_menu"}, self.frames)
            self.bpy.ops.wm.call_menu.assert_called_once_with("INVOKE_DEFAULT",name="TEST_MT_menu")
            with self.assertRaisesRegex(ValueError,"not registered"):
                self.bridge.dispatch("open_ui", {**self.payload,"kind":"menus","id":"MISSING_MT_menu"}, self.frames)

    def test_tool_activation_requires_current_native_context_tool(self):
        self.bpy.ops.wm=SimpleNamespace(tool_set_by_id=Mock(return_value={"FINISHED"}))
        with patch.dict(self.bridge.dispatch.__globals__,{"toolbar_tools":Mock(return_value=([{"id":"builtin.move"}],[]))}):
            self.bridge.dispatch("set_tool", {**self.payload,"id":"builtin.move"}, self.frames)
            self.bpy.ops.wm.tool_set_by_id.assert_called_once_with(name="builtin.move")
            with self.assertRaisesRegex(ValueError,"unavailable"):
                self.bridge.dispatch("set_tool", {**self.payload,"id":"builtin.nonexistent"}, self.frames)

    def test_native_operator_invocation_validates_registered_properties_and_poll(self):
        operator = Mock(return_value={"RUNNING_MODAL"})
        operator.get_rna_type.return_value=SimpleNamespace(properties=[rna_property("size","FLOAT")])
        self.bpy.ops.mesh=SimpleNamespace(primitive_cube_add=operator)
        result = self.bridge.dispatch("invoke_operator", {**self.payload,"id":"mesh.primitive_cube_add","properties":{"size":2}}, self.frames)
        self.assertEqual(result,{"status":["RUNNING_MODAL"]})
        operator.assert_called_once_with("INVOKE_DEFAULT",size=2)
        operator.reset_mock()
        self.bridge.dispatch("invoke_operator", {**self.payload,"id":"mesh.primitive_cube_add","properties":{"size":3},"invoke":False}, self.frames)
        operator.assert_called_once_with("EXEC_DEFAULT",size=3)
        for identifier in ("mesh.__dict__.bad","__import__('os')","mesh.missing"):
            with self.subTest(identifier=identifier), self.assertRaises(ValueError):
                self.bridge.dispatch("invoke_operator", {**self.payload,"id":identifier}, self.frames)
        with self.assertRaisesRegex(ValueError,"Unknown Blender operator property"):
            self.bridge.dispatch("invoke_operator", {**self.payload,"id":"mesh.primitive_cube_add","properties":{"bad":2}}, self.frames)
        operator.poll.return_value=False
        with self.assertRaisesRegex(ValueError,"unavailable"):
            self.bridge.dispatch("invoke_operator", {**self.payload,"id":"mesh.primitive_cube_add"}, self.frames)

    def test_global_chrome_bounds_use_window_layout_gaps_and_route_input(self):
        regions = self.bridge.global_regions(self.window)
        self.assertEqual(regions, [
            {"id":"STATUSBAR","type":"STATUSBAR","source":"window-layout-gaps","x":0,"y":0,"width":800,"height":20},
            {"id":"TOPBAR","type":"TOPBAR","source":"window-layout-gaps","x":0,"y":71,"width":800,"height":529},
        ])
        self.bridge.dispatch("input", {"windowId":"1","target":"global","regionId":"STATUSBAR", "type":"LEFTMOUSE","x":1,"y":0}, self.frames)
        self.assertEqual(self.window.event_simulate.call_args.kwargs["x"],799)
        self.assertEqual(self.window.event_simulate.call_args.kwargs["y"],19)
        self.area.y=1
        self.area.height=598
        self.assertEqual(self.bridge.global_regions(self.window),[])
        with self.assertRaisesRegex(ValueError,"unavailable"):
            self.bridge.dispatch("input", {"windowId":"1","target":"global","regionId":"TOPBAR","type":"LEFTMOUSE"}, self.frames)

    def test_overlay_and_shading_settings_are_bound_to_explicit_native_owners(self):
        overlay = SimpleNamespace(show_cursor=True, bl_rna=SimpleNamespace(properties=Properties([
            rna_property("show_cursor","BOOLEAN")
        ])))
        self.area.spaces = SimpleNamespace(active=SimpleNamespace(overlay=overlay,bl_rna=SimpleNamespace(properties=Properties())))
        self.area.tag_redraw=Mock()
        self.bridge.dispatch("set_space", {**self.payload,"owner":"overlay","property":"show_cursor","value":False}, self.frames)
        self.assertIs(overlay.show_cursor,False)
        with self.assertRaisesRegex(ValueError,"Unknown editor settings owner"):
            self.bridge.dispatch("set_space", {**self.payload,"owner":"__class__","property":"show_cursor","value":False}, self.frames)
        with self.assertRaisesRegex(ValueError,"not an exposed"):
            self.bridge.dispatch("set_space", {**self.payload,"property":"show_cursor","value":False}, self.frames)

    def test_node_editor_variants_include_registered_custom_tree_types(self):
        class NodeTree:
            pass
        class CustomTree(NodeTree):
            bl_idname="CustomNodeTree"
            bl_label="Custom Nodes"
        self.bpy.types.NodeTree=NodeTree
        self.assertIn({"type":"NODE_EDITOR","uiType":"CustomNodeTree","label":"Custom Nodes"}, self.bridge.editor_variants())

    def test_operator_enum_flags_convert_json_arrays_into_blender_sets(self):
        prop=rna_property("type","ENUM","VERT","EDGE","FACE")
        prop.is_enum_flag=True
        operator=Mock(return_value={"FINISHED"})
        operator.get_rna_type.return_value=SimpleNamespace(properties=[prop])
        self.bpy.ops.mesh=SimpleNamespace(select_mode=operator)
        self.bridge.dispatch("invoke_operator", {**self.payload,"id":"mesh.select_mode","properties":{"type":["VERT","FACE"]}}, self.frames)
        operator.assert_called_once_with("INVOKE_DEFAULT",type={"VERT","FACE"})
        with self.assertRaisesRegex(ValueError,"enum flags require a list"):
            self.bridge.dispatch("invoke_operator", {**self.payload,"id":"mesh.select_mode","properties":{"type":"VERT"}}, self.frames)

    def test_native_cancelled_actions_do_not_report_success(self):
        self.bpy.ops.wm=SimpleNamespace(tool_set_by_id=Mock(return_value={"CANCELLED"}))
        with patch.dict(self.bridge.dispatch.__globals__,{"toolbar_tools":Mock(return_value=([{"id":"builtin.move"}],[]))}):
            with self.assertRaisesRegex(RuntimeError,"cancelled"):
                self.bridge.dispatch("set_tool", {**self.payload,"id":"builtin.move"}, self.frames)

    def test_connection_timer_survives_native_file_loads(self):
        self.bpy.app.timers=SimpleNamespace(register=Mock())
        with tempfile.TemporaryDirectory(prefix="blender-timer-test-") as directory:
            with patch.dict(self.bridge.os.environ, {"KRONOS_BLENDER_RPC_PORT":"12345", "KRONOS_BLENDER_TOKEN":"fixture", "KRONOS_BLENDER_FRAMES_DIR":directory}):
                self.bridge.start()
        self.assertIs(self.bpy.app.timers.register.call_args.kwargs["persistent"],True)

    def test_unknown_operation_is_rejected(self):
        with self.assertRaisesRegex(ValueError, "Unknown"):
            self.bridge.dispatch("execute_python", {}, self.frames)


if __name__ == "__main__":
    unittest.main()

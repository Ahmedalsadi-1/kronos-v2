# Copyright 2026, KronOS.
# SPDX-License-Identifier: Apache-2.0
import unittest
from types import SimpleNamespace
import inline_controls


class InlineControlsTests(unittest.TestCase):
    def setUp(self):
        inline_controls.Bindings.clear()
        prop = SimpleNamespace(identifier="energy", name="Power", type="FLOAT", is_readonly=False, description="")
        self.owner = SimpleNamespace(energy=1000, bl_rna=SimpleNamespace(properties={"energy": prop}))
        self.context = SimpleNamespace(window=SimpleNamespace(as_pointer=lambda: 1), area=SimpleNamespace(as_pointer=lambda: 2, tag_redraw=lambda: None), active_object=SimpleNamespace(as_pointer=lambda: 3))

    def describe(self):
        owner = self.owner
        class LightPanel:
            bl_label = "Light"
            def draw(self, context):
                self.layout.row().prop(owner, "energy")
                self.layout.operator("object.light_add", text="Add light").type = "AREA"
        return inline_controls.describe(LightPanel, self.context)["controls"]

    def test_serializes_native_properties_and_operator_presets_without_opening_windows(self):
        rows = self.describe()
        self.assertEqual(rows[0]["value"], 1000)
        self.assertEqual(rows[0]["label"], "Power")
        self.assertEqual(rows[1]["properties"], {"type": "AREA"})
        inline_controls.set_property({"token": rows[0]["token"], "value": 250}, self.context)
        self.assertEqual(self.owner.energy, 250)

    def test_rejects_stale_selection_readonly_fields_and_invalid_values(self):
        token = self.describe()[0]["token"]
        for value in [True, "bad", float("nan")]:
            with self.assertRaises(ValueError):
                inline_controls.set_property({"token": token, "value": value}, self.context)
        self.context.active_object = SimpleNamespace(as_pointer=lambda: 99)
        with self.assertRaisesRegex(ValueError, "Selection changed"):
            inline_controls.set_property({"token": token, "value": 200}, self.context)
        self.assertEqual(self.owner.energy, 1000)


if __name__ == "__main__":
    unittest.main()

class PropertyList(list):
    def get(self, name):
        return next((prop for prop in self if prop.identifier == name), None)


class StructuredControlsTests(unittest.TestCase):
    def test_templates_expand_to_bound_config_fields_and_edit_real_nested_values(self):
        inline_controls.Bindings.clear()
        inline_controls.Groups.clear()
        context = SimpleNamespace(window=None, area=None, active_object=None)
        prop = SimpleNamespace(identifier="position", name="Position", type="FLOAT", is_readonly=False, description="")
        item = SimpleNamespace(position=0.25, bl_rna=SimpleNamespace(properties=PropertyList([prop])))
        pointer = SimpleNamespace(identifier="mapping", name="Curve", type="POINTER", is_readonly=True, description="", fixed_type=SimpleNamespace(properties=[]))
        owner = SimpleNamespace(mapping=item, bl_rna=SimpleNamespace(properties=PropertyList([pointer])))
        layout = inline_controls.Layout(context)
        layout.template_curve_mapping(owner, "mapping")
        group = next(row for row in layout.rows if row["kind"] == "group")
        result = inline_controls.describe_group({"token":group["token"]}, context)
        field = result["controls"][0]
        self.assertEqual(field["kind"], "property")
        inline_controls.set_property({"token":field["token"],"value":0.75}, context)
        self.assertEqual(item.position, 0.75)
        self.assertFalse(any(row["kind"] == "native" for row in layout.rows + result["controls"]))

    def test_nested_lists_paginate_and_reject_stale_selection(self):
        context = SimpleNamespace(window=None, area=None, active_object=None)
        layout = inline_controls.Layout(context)
        items = [SimpleNamespace(name=f"Point {index}") for index in range(40)]
        layout.group(items, "Points", True)
        token = layout.rows[0]["token"]
        result = inline_controls.describe_group({"token":token,"offset":32}, context)
        self.assertEqual(result["total"], 40)
        self.assertEqual(len(result["controls"]), 8)
        context.active_object = SimpleNamespace(as_pointer=lambda: 99)
        with self.assertRaisesRegex(ValueError, "Selection changed"):
            inline_controls.describe_group({"token":token}, context)

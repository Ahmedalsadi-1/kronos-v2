# Copyright 2026, KronOS.
# SPDX-License-Identifier: Apache-2.0

from pathlib import Path
from types import SimpleNamespace
import sys
import unittest
from unittest.mock import Mock, patch

from test_bridge import NamedCollection, load_bridge


class Matrix(list):
    def copy(self):
        return Matrix([list(row) for row in self])


def identity_matrix():
    return Matrix([[1.0 if row == column else 0.0 for column in range(4)] for row in range(4)])


class Objects(NamedCollection):
    active = None


class SceneObject:
    def __init__(self, name="Cube", pointer=101):
        self.name, self.pointer = name, pointer
        self.type, self.mode = "MESH", "OBJECT"
        self.matrix_world = identity_matrix()
        self.data = SimpleNamespace(as_pointer=lambda: pointer + 1000)
        self.selected = False
        self.visible = True
        mesh = SimpleNamespace(
            calc_loop_triangles=Mock(),
            loop_triangles=[SimpleNamespace(vertices=[0, 1, 2], loops=[0, 1, 2], material_index=0)],
            vertices=[SimpleNamespace(co=value, normal=(0, 0, 1)) for value in ((0, 0, 0), (1, 0, 0), (0, 1, 0))],
            corner_normals=[SimpleNamespace(vector=(0, 0, 1)) for _ in range(3)],
            materials=[], edges=[SimpleNamespace(vertices=(0, 1))],
        )
        self.to_mesh = Mock(return_value=mesh)
        self.to_mesh_clear = Mock()

    def as_pointer(self):
        return self.pointer

    def evaluated_get(self, _depsgraph):
        return self

    def visible_get(self, view_layer):
        return self.visible

    def select_get(self, view_layer):
        return self.selected

    def select_set(self, selected):
        self.selected = selected


class SceneTests(unittest.TestCase):
    def setUp(self):
        self.obj = SceneObject()
        self.objects = Objects([self.obj])
        self.objects.active = self.obj
        self.layer = SimpleNamespace(name="ViewLayer", objects=self.objects, update=Mock())
        self.depsgraph = SimpleNamespace(object_instances=[], updates=[])
        self.scene = SimpleNamespace(name="Scene", objects=self.objects, as_pointer=lambda: 1)
        self.bpy = SimpleNamespace(
            app=SimpleNamespace(handlers=SimpleNamespace(persistent=lambda function: function,
                                                        depsgraph_update_post=[], load_post=[])),
            context=SimpleNamespace(scene=self.scene, view_layer=self.layer,
                                    evaluated_depsgraph_get=lambda: self.depsgraph),
            types=SimpleNamespace(Operator=type("Operator", (), {})),
            props=SimpleNamespace(StringProperty=Mock(), FloatVectorProperty=Mock()),
            utils=SimpleNamespace(register_class=Mock()),
            ops=SimpleNamespace(ed=SimpleNamespace(undo_push=Mock()),
                                kronos=SimpleNamespace(canvas_object_transform=Mock(side_effect=self.native_transform))),
        )
        self.bridge = load_bridge(self.bpy)
        self.mathutils = patch.dict(sys.modules, {"mathutils": SimpleNamespace(Matrix=Matrix)})
        self.mathutils.start()
        self.addCleanup(self.mathutils.stop)

    def native_transform(self, *args, object_name, matrix_world):
        self.objects.get(object_name).matrix_world = Matrix([[matrix_world[column * 4 + row] for column in range(4)] for row in range(4)])
        return {"FINISHED"}

    def test_native_mesh_snapshot_is_column_major_and_preserves_split_normals(self):
        self.obj.matrix_world[0][3] = 3
        result = self.bridge.dispatch("scene", {}, Path("/tmp"))
        obj = result["objects"][0]
        self.assertEqual(obj["matrixWorld"][12], 3)
        self.assertEqual(obj["geometry"]["positions"], [0,0,0,1,0,0,0,1,0])
        self.assertEqual(obj["geometry"]["normals"], [0,0,1] * 3)
        self.assertEqual(obj["geometry"]["indices"], [0,1,2])
        self.assertEqual(obj["geometry"]["materialIndices"], [0])
        self.assertEqual(obj["geometry"]["primitive"], "triangles")
        self.obj.to_mesh_clear.assert_called_once()
        self.assertEqual(result["activeObjectId"], "101")
        self.assertEqual(result["coordinateSystem"], "blender-z-up")

    def test_geometry_cache_omits_only_exact_client_revision_and_invalidates_on_geometry_update(self):
        initial = self.bridge.scene_snapshot({})
        revision = initial["objects"][0]["geometryRevision"]
        second = self.bridge.scene_snapshot({"knownGeometry":{"101":revision}})
        self.assertNotIn("geometry", second["objects"][0])
        self.assertEqual(initial["revision"],second["revision"])
        self.obj.to_mesh.assert_called_once()
        self.bridge.scene_snapshot({"knownGeometry":{"101":"wrong"}})
        self.assertEqual(self.obj.to_mesh.call_count,1)
        self.bridge.scene_updated(None, SimpleNamespace(updates=[SimpleNamespace(is_updated_geometry=True,is_updated_shading=False)]))
        self.bridge.scene_snapshot({})
        self.assertEqual(self.obj.to_mesh.call_count,2)
        self.assertEqual(len(self.bpy.app.handlers.depsgraph_update_post),1)

    def test_wire_only_mesh_retains_vertices_and_native_edges(self):
        self.obj.to_mesh.return_value.loop_triangles=[]
        geometry=self.bridge.scene_snapshot({})["objects"][0]["geometry"]
        self.assertEqual(geometry["primitive"],"lines")
        self.assertEqual(geometry["indices"],[])
        self.assertEqual(geometry["lineIndices"],[0,1])
        self.assertEqual(len(geometry["positions"]),9)

    def test_limits_fail_explicitly_and_always_release_evaluated_mesh(self):
        with patch.dict(self.bridge.scene_snapshot.__globals__,{"MaxSceneTriangles":0}):
            with self.assertRaisesRegex(ValueError,"triangle limit"):
                self.bridge.scene_snapshot({})
        self.obj.to_mesh_clear.assert_called_once()
        with patch.dict(self.bridge.scene_snapshot.__globals__,{"MaxScenePayloadBytes":20}):
            with self.assertRaisesRegex(ValueError,"byte geometry limit"):
                self.bridge.scene_snapshot({})
        self.assertEqual(self.obj.to_mesh_clear.call_count,2)

    def test_selection_is_native_and_rejects_stale_session_or_absent_viewlayer_objects(self):
        other=SceneObject("Other",202)
        other.selected=True
        self.objects.append(other)
        self.bridge.select_scene_object({"objectId":"101"})
        self.assertTrue(self.obj.selected)
        self.assertFalse(other.selected)
        self.assertIs(self.objects.active,self.obj)
        for payload in ({"objectId":"missing"},{"objectId":"101","name":"Other"},{"objectId":"101","sessionId":"old"}):
            with self.subTest(payload=payload),self.assertRaises(ValueError):
                self.bridge.select_scene_object(payload)

    def test_preview_transform_has_no_undo_push_and_commit_restores_start_before_native_operator(self):
        matrix=self.bridge.matrix_values(self.obj.matrix_world)
        matrix[12]=5
        self.bridge.transform_scene_object({"objectId":"101","matrixWorld":matrix,"commit":False})
        self.assertEqual(self.obj.matrix_world[0][3],5)
        self.bpy.ops.ed.undo_push.assert_not_called()
        positions_at_push=[]
        self.bpy.ops.ed.undo_push.side_effect=lambda **kwargs:positions_at_push.append(self.obj.matrix_world[0][3])
        self.bridge.transform_scene_object({"objectId":"101","matrixWorld":matrix,"commit":True})
        self.assertEqual(positions_at_push,[0])
        self.assertEqual(self.obj.matrix_world[0][3],5)
        self.assertEqual(self.bpy.ops.kronos.canvas_object_transform.call_args.args,("EXEC_DEFAULT",True))

    def test_cancel_restores_drag_start_without_creating_undo_entry(self):
        matrix=self.bridge.matrix_values(self.obj.matrix_world);matrix[13]=4
        self.bridge.transform_scene_object({"objectId":"101","matrixWorld":matrix,"commit":False})
        self.bridge.transform_scene_object({"objectId":"101","cancel":True})
        self.assertEqual(self.obj.matrix_world[1][3],0)
        self.assertEqual(self.bridge.TransformTransactions,{})
        self.bpy.ops.ed.undo_push.assert_not_called()

    def test_invalid_matrices_are_rejected_before_native_mutation(self):
        valid=self.bridge.matrix_values(self.obj.matrix_world)
        invalid=[None,[0]*15,[float("nan")]+valid[1:],[True]+valid[1:]]
        perspective=valid.copy();perspective[3]=1;invalid.append(perspective)
        for values in invalid:
            with self.subTest(values=values),self.assertRaises(ValueError):
                self.bridge.transform_scene_object({"objectId":"101","matrixWorld":values})
        self.assertEqual(self.obj.matrix_world,identity_matrix())
        self.bpy.ops.ed.undo_push.assert_not_called()


if __name__ == "__main__":
    unittest.main()

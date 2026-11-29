# Copyright 2026, KronOS.
# SPDX-License-Identifier: Apache-2.0
from types import SimpleNamespace
from unittest import TestCase
from unittest.mock import Mock
import scene_controls as controls


class SceneControlsTests(TestCase):
    def setUp(self):
        controls.Playback = None
        self.scene = SimpleNamespace(name="Project", objects=[], frame_start=1, frame_end=60, frame_current=1,
                                     render=SimpleNamespace(fps=24, fps_base=1), frame_set=Mock())
        self.bridge = SimpleNamespace(SessionId="owner", bpy=SimpleNamespace(context=SimpleNamespace(scene=self.scene),
                    app=SimpleNamespace(timers=SimpleNamespace(register=Mock()))))
        self.payload = {"sessionId":"owner", "sceneName":"Project"}

    def test_rejects_stale_project_without_changing_frame(self):
        with self.assertRaisesRegex(ValueError, "project changed"):
            controls.control_animation(self.bridge, {**self.payload,"sessionId":"stale","action":"seek","frame":30})
        self.scene.frame_set.assert_not_called()

    def test_seek_validates_range_before_native_frame_set(self):
        for frame in [float("nan"), -1, 61, "30"]:
            with self.assertRaises(ValueError):
                controls.control_animation(self.bridge, {**self.payload,"action":"seek","frame":frame})
        self.scene.frame_set.assert_not_called()
        controls.control_animation(self.bridge, {**self.payload,"action":"seek","frame":30})
        self.scene.frame_set.assert_called_once_with(30)

    def test_only_one_playback_timer_and_pause_cancels_it(self):
        controls.control_animation(self.bridge, {**self.payload,"action":"play"})
        controls.control_animation(self.bridge, {**self.payload,"action":"play"})
        register=self.bridge.bpy.app.timers.register
        register.assert_called_once()
        callback=register.call_args.args[0]
        controls.control_animation(self.bridge, {**self.payload,"action":"pause"})
        self.assertIsNone(callback())

    def test_playback_cannot_mutate_a_different_scene(self):
        controls.control_animation(self.bridge, {**self.payload,"action":"play"})
        callback=self.bridge.bpy.app.timers.register.call_args.args[0]
        self.bridge.bpy.context.scene=SimpleNamespace(name="Other")
        self.assertIsNone(callback())
        self.scene.frame_set.assert_not_called()

    def test_snapshot_identifies_the_active_camera_even_when_hidden(self):
        self.scene.camera = SimpleNamespace(as_pointer=lambda: 4821, hide_viewport=True)
        self.assertEqual(controls.animation_snapshot(self.scene)["cameraId"], "4821")
        self.scene.camera = None
        self.assertIsNone(controls.animation_snapshot(self.scene)["cameraId"])


    def test_timeline_comments_persist_independently_of_animation_editor_state(self):
        class StoredScene(dict):
            name = "Project"
        scene = StoredScene(kronos_edit3d="existing-animation")
        self.bridge.bpy.context.scene = scene
        comment = {"id":"note","text":"Ease this move","time":2,"frame":49,"x":120,"y":30,"clipId":"camera-shot"}
        controls.edit_scene(self.bridge, {**self.payload,"action":"timeline-comments","comments":[comment]})
        import json
        self.assertEqual(json.loads(scene["kronos_timeline_comments"]), [comment])
        self.assertEqual(scene["kronos_edit3d"], "existing-animation")
        for bad in [{**comment,"time":float("nan")},{**comment,"text":""}]:
            with self.assertRaises(ValueError):
                controls.edit_scene(self.bridge, {**self.payload,"action":"timeline-comments","comments":[bad]})
        with self.assertRaisesRegex(ValueError, "project changed"):
            controls.edit_scene(self.bridge, {**self.payload,"sessionId":"stale","action":"timeline-comments","comments":[]})

# Copyright 2026, KronOS.
# SPDX-License-Identifier: Apache-2.0

import json
import math
import time

Playback = None


def animation_snapshot(scene):
    tracks = []
    for obj in scene.objects:
        action = getattr(getattr(obj, "animation_data", None), "action", None)
        if action is None:
            continue
        curves = list(getattr(action, "fcurves", []))
        slot = getattr(obj.animation_data, "action_slot", None)
        for layer in getattr(action, "layers", []):
            for strip in layer.strips:
                bag = strip.channelbag(slot) if slot and hasattr(strip, "channelbag") else None
                if bag:
                    curves.extend(bag.fcurves)
        keys = sorted({round(float(key.co[0]), 3) for curve in curves for key in curve.keyframe_points})
        tracks.append({"objectId": str(obj.as_pointer()), "name": obj.name, "action": action.name, "frames": keys[:2048]})
        if len(tracks) >= 128:
            break
    render = scene.render
    return {"frame": scene.frame_current, "start": scene.frame_start, "end": scene.frame_end,
            "fps": render.fps / render.fps_base, "playing": Playback is not None and Playback["scene"] == scene,
            "cameraId": str(scene.camera.as_pointer()) if getattr(scene, "camera", None) else None,
            "tracks": tracks}


def require_scene(bridge, payload):
    if payload.get("sessionId") != bridge.SessionId or payload.get("sceneName") != bridge.bpy.context.scene.name:
        raise ValueError("Blend project changed; refresh before editing the scene")
    return bridge.bpy.context.scene


def control_animation(bridge, payload):
    global Playback
    scene = require_scene(bridge, payload)
    action = payload.get("action")
    if action == "pause":
        Playback = None
    elif action == "seek":
        frame = payload.get("frame")
        if not isinstance(frame, (int, float)) or not math.isfinite(frame) or not scene.frame_start <= frame <= scene.frame_end:
            raise ValueError("Frame must be inside the current scene range")
        Playback = None
        scene.frame_set(round(frame))
    elif action == "play":
        if Playback is None:
            Playback = {"scene": scene, "started": time.monotonic(), "frame": scene.frame_current}
            playback = Playback
            def advance():
                global Playback
                if Playback is not playback:
                    return None
                if bridge.bpy.context.scene != scene:
                    Playback = None
                    return None
                fps = scene.render.fps / scene.render.fps_base
                frame = playback["frame"] + int((time.monotonic() - playback["started"]) * fps)
                length = max(1, scene.frame_end - scene.frame_start + 1)
                scene.frame_set(scene.frame_start + (frame - scene.frame_start) % length)
                return 1 / min(fps, 30)
            bridge.bpy.app.timers.register(advance, first_interval=0.01)
    elif action == "keyframe":
        obj = bridge.scene_target(payload)
        if payload.get("objectId") != str(obj.as_pointer()):
            raise ValueError("Blend object identity changed")
        bridge.bpy.ops.ed.undo_push(message="Before Blend keyframe")
        for path in ("location", "rotation_quaternion" if obj.rotation_mode == "QUATERNION" else "rotation_euler", "scale"):
            obj.keyframe_insert(data_path=path, frame=scene.frame_current, group="Transform")
        bridge.bpy.ops.ed.undo_push(message="Blend keyframe")
    else:
        raise ValueError("Unknown animation action")
    return animation_snapshot(scene)


def edit_scene(bridge, payload):
    scene = require_scene(bridge, payload)
    action = payload.get("action")
    if action == "timeline-comments":
        comments = payload.get("comments")
        if not isinstance(comments, list) or len(comments) > 128:
            raise ValueError("Timeline comments require a list of at most 128 comments")
        for comment in comments:
            if not isinstance(comment, dict) or not isinstance(comment.get("id"), str) or not isinstance(comment.get("text"), str) or not 1 <= len(comment["text"].strip()) <= 4000:
                raise ValueError("Each timeline comment requires an ID and text")
            for key in ("time", "frame", "x", "y"):
                value = comment.get(key)
                if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value) or value < 0:
                    raise ValueError("Timeline coordinates and time must be finite and nonnegative")
        encoded = json.dumps(comments, allow_nan=False)
        if len(encoded.encode()) > 64000:
            raise ValueError("Timeline comments exceed the scene limit")
        scene["kronos_timeline_comments"] = encoded
        return {"updated": True}
    if action == "editor-state":
        editor = payload.get("editor")
        if not isinstance(editor, dict):
            raise ValueError("Editor state must be an object")
        encoded = json.dumps(editor, allow_nan=False)
        if len(encoded.encode()) > 12000:
            raise ValueError("Scene editor state exceeds the inline limit")
        scene["kronos_edit3d"] = encoded
        return {"updated": True}
    if action in {"undo", "redo"}:
        getattr(bridge.bpy.ops.ed, action)()
        return {"updated": True}
    obj = bridge.scene_target(payload)
    if payload.get("objectId") != str(obj.as_pointer()) or payload.get("name") != obj.name:
        raise ValueError("Blend object identity changed")
    if action == "visibility":
        if not isinstance(payload.get("visible"), bool):
            raise ValueError("Visibility must be a boolean")
        bridge.bpy.ops.ed.undo_push(message="Before Blend visibility")
        obj.hide_set(not payload["visible"])
    elif action == "material":
        color = payload.get("color")
        if not isinstance(color, list) or len(color) != 4 or any(not isinstance(v, (int, float)) or not math.isfinite(v) or not 0 <= v <= 1 for v in color):
            raise ValueError("Material color requires four finite components between zero and one")
        if obj.active_material is None:
            raise ValueError("Select an object with an existing material")
        bridge.bpy.ops.ed.undo_push(message="Before Blend material")
        material = obj.active_material
        for key in ("roughness", "metalness"):
            value = payload.get(key)
            if value is not None and (not isinstance(value, (int, float)) or not math.isfinite(value) or not 0 <= value <= 1):
                raise ValueError("Material values must be between zero and one")
        material.diffuse_color = color
        if "roughness" in payload:
            material.roughness = payload["roughness"]
        if "metalness" in payload:
            material.metallic = payload["metalness"]
        if material.use_nodes:
            for node in material.node_tree.nodes:
                if node.type == "BSDF_PRINCIPLED":
                    node.inputs["Base Color"].default_value = color
                    if "roughness" in payload:
                        node.inputs["Roughness"].default_value = payload["roughness"]
                    if "metalness" in payload:
                        node.inputs["Metallic"].default_value = payload["metalness"]
    else:
        raise ValueError("Unknown scene edit")
    bridge.bpy.context.view_layer.update()
    bridge.bpy.ops.ed.undo_push(message="Blend scene edit")
    return {"updated": True}

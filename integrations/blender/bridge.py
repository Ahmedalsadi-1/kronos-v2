# Copyright 2026, KronOS.
# SPDX-License-Identifier: Apache-2.0

import errno
import hashlib
import json
import math
import os
import re
import sys
import uuid
from pathlib import Path
from types import SimpleNamespace
import select
import socket
import time

import bpy

sys.path.insert(0, str(Path(__file__).parent))
import native_window
import scene_controls
import inline_controls


SessionId = str(uuid.uuid4())
MaxMessageBytes = 16 * 1024 * 1024
SceneRevision = 0
GeometryEpoch = 0
SceneTrackingInstalled = False
GeometryCache = {}
SceneFingerprints = {}
TransformTransactions = {}
MaxSceneObjects = 2000
MaxSceneTriangles = 100000
MaxScenePayloadBytes = 12 * 1024 * 1024
MeshObjectTypes = {"MESH", "CURVE", "SURFACE", "FONT", "META"}
MouseTypes = {
    "LEFTMOUSE", "MIDDLEMOUSE", "RIGHTMOUSE", "BUTTON4MOUSE", "BUTTON5MOUSE",
    "MOUSEMOVE", "WHEELUPMOUSE", "WHEELDOWNMOUSE", "WHEELINMOUSE", "WHEELOUTMOUSE",
    "TRACKPADPAN", "TRACKPADZOOM",
}


def identity(value):
    return str(value.as_pointer())


def enum_items(owner, property_name):
    properties = getattr(owner, "properties", None)
    if properties is None:
        properties = owner.bl_rna.properties
    prop = properties.get(property_name)
    if prop is None or getattr(prop, "type", "ENUM") != "ENUM":
        return []
    return [
        {"id": item.identifier, "label": item.name}
        for item in prop.enum_items if item.identifier
    ]


def space_settings(area, owner="space"):
    if owner not in {"space", "overlay", "shading"}:
        raise ValueError("Unknown editor settings owner")
    space = getattr(getattr(area, "spaces", None), "active", None)
    if owner != "space":
        space = getattr(space, owner, None)
    if space is None:
        return []
    settings = []
    for prop in space.bl_rna.properties:
        if prop.is_readonly:
            continue
        identifier = prop.identifier
        if prop.type == "ENUM" or (prop.type == "BOOLEAN" and (owner != "space" or identifier.startswith("show_region_"))):
            value = getattr(space, identifier, None)
            if isinstance(value, set):
                value = sorted(value)
            settings.append({
                "id": identifier, "label": prop.name, "type": prop.type, "value": value,
                "choices": enum_items(space, identifier) if prop.type == "ENUM" else [],
                "enumFlag": getattr(prop, "is_enum_flag", False),
            })
    return settings


def area_state(area):
    return {
        "id": identity(area), "type": area.type, "uiType": area.ui_type,
        "x": area.x, "y": area.y, "width": area.width, "height": area.height,
        "regions": [
            {"id": identity(region), "type": region.type, "x": region.x, "y": region.y,
             "width": region.width, "height": region.height}
            for region in area.regions
        ],
        "settings": space_settings(area),
        "subsettings": {owner: space_settings(area, owner) for owner in ("overlay", "shading")},
    }


def global_regions(window):
    areas = list(window.screen.areas)
    if not areas:
        return []
    bottom = min(area.y for area in areas)
    top = max(area.y + area.height for area in areas)
    regions = []
    if bottom > 1:
        regions.append({"id": "STATUSBAR", "type": "STATUSBAR", "source": "window-layout-gaps", "x": 0, "y": 0,
                        "width": window.width, "height": bottom})
    if window.height - top > 1:
        regions.append({"id": "TOPBAR", "type": "TOPBAR", "source": "window-layout-gaps", "x": 0, "y": top,
                        "width": window.width, "height": window.height - top})
    return regions


def editor_variants():
    variants = [
        {"type": "IMAGE_EDITOR", "uiType": "UV", "label": "UV Editor"},
        {"type": "DOPESHEET_EDITOR", "uiType": "TIMELINE", "label": "Timeline"},
    ]
    node_base = getattr(bpy.types, "NodeTree", None)
    if node_base is not None:
        pending = list(node_base.__subclasses__())
        for name in dir(bpy.types):
            cls = getattr(bpy.types, name, None)
            if isinstance(cls, type) and cls is not node_base and issubclass(cls, node_base):
                pending.append(cls)
        known = set()
        while pending:
            cls = pending.pop()
            pending.extend(cls.__subclasses__())
            rna = getattr(cls, "bl_rna", None)
            identifier = getattr(cls, "bl_idname", "") or getattr(rna, "identifier", "")
            if identifier and identifier not in known:
                known.add(identifier)
                variants.append({"type": "NODE_EDITOR", "uiType": identifier,
                                 "label": getattr(cls, "bl_label", "") or getattr(rna, "name", "") or identifier})
    return variants


def state():
    native_window.sync()
    return {
        "sessionId": SessionId,
        "version": bpy.app.version_string,
        "filepath": bpy.data.filepath,
        "scenes": [scene.name for scene in bpy.data.scenes],
        "workspaces": [workspace.name for workspace in bpy.data.workspaces],
        "mode": getattr(bpy.context, "mode", None),
        "activeObject": getattr(getattr(bpy.context, "active_object", None), "name", None),
        "modes": enum_items(bpy.ops.object.mode_set.get_rna_type(), "mode"),
        "editorVariants": editor_variants(),
        "editors": [item for item in enum_items(bpy.types.Area, "type") if item["id"] != "EMPTY"],
        "windows": [
            {
                "id": identity(window), "nativeWindowId": native_window.window_id(window),
                "width": window.width, "height": window.height,
                "workspace": window.workspace.name, "scene": window.scene.name,
                "screen": window.screen.name,
                "globalRegions": global_regions(window),
                "areas": [area_state(area) for area in window.screen.areas],
            }
            for window in bpy.context.window_manager.windows
        ],
    }


def target_window(payload):
    window = next((window for window in bpy.context.window_manager.windows
                   if identity(window) == str(payload.get("windowId", ""))), None)
    if window is None:
        raise ValueError("Blender window no longer exists; refresh its state")
    return window


def target(payload):
    window = target_window(payload)
    for area in window.screen.areas:
        if identity(area) != str(payload.get("areaId", "")):
            continue
        region_id = payload.get("regionId")
        if region_id is not None:
            region = next((item for item in area.regions if identity(item) == str(region_id)), None)
            if region is None:
                raise ValueError("Blender region no longer exists; refresh its state")
        else:
            region = next((item for item in area.regions if item.type == "WINDOW"), None)
        return window, area, region
    raise ValueError("Blender editor no longer exists; refresh its state")


def registered_classes(kind):
    base = {"panels": bpy.types.Panel, "menus": bpy.types.Menu, "uilists": bpy.types.UIList}.get(kind)
    if base is None:
        raise ValueError("Unknown Blender UI class kind")
    found = {}
    pending = list(base.__subclasses__())
    while pending:
        cls = pending.pop()
        pending.extend(cls.__subclasses__())
        if not getattr(cls, "is_registered", False):
            continue
        identifier = getattr(cls, "bl_idname", "") or cls.__name__
        found[identifier] = cls
    return found


def toolbar_tools(context=None):
    from bl_ui.space_toolsystem_common import ToolSelectPanelHelper
    rows = []
    warnings = []
    for cls in ToolSelectPanelHelper.__subclasses__():
        if context is not None and cls.bl_space_type != context.space_data.type:
            continue
        groups = [(context.mode, cls.tools_from_context(context))] if context is not None else cls.tools_all()
        for mode, tools in groups:
            try:
                for tool in cls._tools_flatten_with_dynamic(tools, context=context):
                    if tool is not None:
                        rows.append({"id": tool.idname, "label": tool.label,
                                     "spaceType": cls.bl_space_type, "mode": mode,
                                     "operator": tool.operator, "icon": tool.icon})
            except Exception as error:
                warnings.append({"spaceType": cls.bl_space_type, "mode": mode, "error": str(error)})
    return rows, warnings


def operator_reference(identifier):
    if not isinstance(identifier, str) or not re.fullmatch(r"[a-zA-Z0-9_]+\.[a-zA-Z0-9_]+", identifier):
        raise ValueError("Invalid Blender operator identifier")
    namespace, name = identifier.split(".")
    if namespace not in dir(bpy.ops) or name not in dir(getattr(bpy.ops, namespace)):
        raise ValueError("Blender operator is not registered")
    return getattr(getattr(bpy.ops, namespace), name)


def property_description(prop):
    result = {"id": prop.identifier, "label": prop.name, "type": prop.type,
              "description": prop.description, "readonly": prop.is_readonly}
    if prop.type == "ENUM":
        result["choices"] = [{"id": item.identifier, "label": item.name} for item in prop.enum_items if item.identifier]
        result["enumFlag"] = prop.is_enum_flag
    return result


def catalog(payload):
    kind = payload.get("kind", "operators")
    query = payload.get("query", "")
    if not isinstance(query, str) or len(query) > 256:
        raise ValueError("Catalog query must be a string of at most 256 characters")
    offset, limit = payload.get("offset", 0), payload.get("limit", 100)
    if any(isinstance(value, bool) or not isinstance(value, int) for value in (offset, limit)) or offset < 0 or not 1 <= limit <= 200:
        raise ValueError("Catalog pagination requires a nonnegative offset and limit between 1 and 200")
    if kind == "operator":
        operator = operator_reference(payload.get("id"))
        rna = operator.get_rna_type()
        contexts = []
        if payload.get("windowId"):
            window = target_window(payload)
            for area in window.screen.areas:
                region = next((region for region in area.regions if region.type == "WINDOW"), None)
                try:
                    with bpy.context.temp_override(window=window, area=area, region=region):
                        if operator.poll():
                            contexts.append({"id": identity(area), "label": area.type.replace("_", " ").title()})
                except (RuntimeError, TypeError):
                    continue
        return {"kind": kind, "id": payload["id"], "label": rna.name, "description": rna.description,
                "contexts": contexts,
                "properties": [inline_controls.property_info(prop) for prop in rna.properties if prop.identifier != "rna_type"]}
    warnings = []
    if kind == "native_menus":
        rows = native_window.menu_items()
    elif kind == "operators":
        rows = [{"id": f"{namespace}.{name}", "label": f"{namespace}.{name}"}
                for namespace in dir(bpy.ops) if not namespace.startswith("_")
                for name in dir(getattr(bpy.ops, namespace)) if not name.startswith("_")]
    elif kind in {"panels", "menus", "uilists"}:
        rows = [{"id": identifier, "label": getattr(cls, "bl_label", "") or identifier,
                 "spaceType": getattr(cls, "bl_space_type", None),
                 "regionType": getattr(cls, "bl_region_type", None),
                 "context": getattr(cls, "bl_context", None),
                 "category": getattr(cls, "bl_category", None),
                 "parentId": getattr(cls, "bl_parent_id", None)}
                for identifier, cls in registered_classes(kind).items()]
    elif kind == "tools":
        rows, warnings = toolbar_tools()
    else:
        raise ValueError("Unknown Blender catalog kind")
    tokens = query.casefold().replace("_", " ").split()
    rows = [row for row in rows if all(token in " ".join(str(value) for value in row.values()).casefold().replace("_", " ") for token in tokens)]
    rows.sort(key=lambda row: (row["id"], str(row.get("mode", ""))))
    items = rows[offset:offset + limit]
    if kind == "native_menus":
        rows = native_window.menu_items()
    elif kind == "operators":
        for item in items:
            try:
                rna = operator_reference(item["id"]).get_rna_type()
                item["label"], item["description"] = rna.name, rna.description
            except Exception as error:
                warnings.append({"id": item["id"], "error": str(error)})
    return {"kind": kind, "total": len(rows), "offset": offset, "limit": limit,
            "items": items, "warnings": warnings}


def normalized(payload, name):
    value = payload.get(name, 0.5)
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise ValueError(f"{name} must be a finite normalized coordinate")
    if not math.isfinite(value) or not 0 <= value <= 1:
        raise ValueError(f"{name} must be between zero and one")
    return value


def input_event(payload, window, area=None):
    event_type = payload.get("type")
    valid_types = bpy.types.Event.bl_rna.properties["type"].enum_items.keys()
    if event_type not in valid_types:
        raise ValueError("Unknown Blender input type")
    if event_type not in MouseTypes and (
        event_type.startswith(("TIMER", "WINDOW", "ACTIONZONE", "NDOF", "EVT_"))
        or event_type in {"NONE", "INBETWEEN_MOUSEMOVE", "FILESELECT", "EXECUTE", "CANCEL"}
    ):
        raise ValueError("This Blender event is not interactive input")
    value = payload.get("value", "PRESS")
    if value not in {"PRESS", "RELEASE", "NOTHING"}:
        raise ValueError("Unknown input value")
    if (event_type == "MOUSEMOVE" and value != "NOTHING") or (event_type != "MOUSEMOVE" and value == "NOTHING"):
        raise ValueError("Motion requires NOTHING; buttons and keys require PRESS or RELEASE")
    unicode_text = payload.get("unicode", "")
    if not isinstance(unicode_text, str) or len(unicode_text) > 1:
        raise ValueError("Unicode input must contain at most one character")
    if unicode_text and value != "PRESS":
        raise ValueError("Unicode input requires PRESS")
    flags = {}
    for name in ("shift", "ctrl", "alt", "oskey"):
        flag = payload.get(name, False)
        if not isinstance(flag, bool):
            raise ValueError(f"{name} must be boolean")
        flags[name] = flag
    bounds = area or window
    x = (bounds.x if area is not None else 0) + round(normalized(payload, "x") * max(0, bounds.width - 1))
    y = (bounds.y if area is not None else 0) + round((1 - normalized(payload, "y")) * max(0, bounds.height - 1))
    if unicode_text:
        flags["unicode"] = unicode_text
    window.event_simulate(type=event_type, value=value, x=x, y=y, **flags)
    return {"queued": True}


def scene_updated(_scene, depsgraph):
    global GeometryEpoch, SceneRevision
    SceneRevision += 1
    if any(update.is_updated_geometry or update.is_updated_shading for update in depsgraph.updates):
        GeometryEpoch += 1


def scene_loaded(_unused):
    global GeometryEpoch, SceneRevision
    GeometryEpoch += 1
    SceneRevision += 1
    GeometryCache.clear()
    SceneFingerprints.clear()
    TransformTransactions.clear()


def ensure_scene_tracking():
    global SceneTrackingInstalled
    if SceneTrackingInstalled:
        return
    handlers = bpy.app.handlers
    handlers.depsgraph_update_post.append(handlers.persistent(scene_updated))
    handlers.load_post.append(handlers.persistent(scene_loaded))
    SceneTrackingInstalled = True


def matrix_values(matrix):
    values = [float(matrix[row][column]) for column in range(4) for row in range(4)]
    if not all(math.isfinite(value) for value in values):
        raise ValueError("Blender object has a non-finite world matrix")
    return values


def decode_matrix(values):
    if not isinstance(values, list) or len(values) != 16 or any(
            isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value) for value in values):
        raise ValueError("Object transform requires sixteen finite column-major matrix values")
    if any(abs(values[index]) > 1e-6 for index in (3, 7, 11)) or abs(values[15] - 1) > 1e-6:
        raise ValueError("Object transform must be an affine world matrix")
    from mathutils import Matrix
    return Matrix([[values[column * 4 + row] for column in range(4)] for row in range(4)])


def material_description(material):
    if material is None:
        return {"color": [0.65, 0.65, 0.65, 1.0], "roughness": 0.5, "metalness": 0.0}
    color = list(material.diffuse_color)
    roughness, metalness = material.roughness, material.metallic
    if material.use_nodes and material.node_tree:
        principled = next((node for node in material.node_tree.nodes if node.type == "BSDF_PRINCIPLED"), None)
        if principled:
            color = list(principled.inputs["Base Color"].default_value)
            roughness = principled.inputs["Roughness"].default_value
            metalness = principled.inputs["Metallic"].default_value
    return {"name": material.name, "color": color, "roughness": float(roughness), "metalness": float(metalness),
            "approximation": "principled-constants"}


def evaluated_geometry(evaluated, cache_key, budget):
    entry = GeometryCache.get(cache_key)
    if entry is not None and entry[0] == GeometryEpoch:
        budget[0] += entry[3]
        if budget[0] > MaxSceneTriangles:
            raise ValueError(f"Inline scene exceeds the {MaxSceneTriangles} evaluated-triangle limit")
        return entry[1], entry[2]
    mesh = None
    try:
        mesh = evaluated.to_mesh(preserve_all_data_layers=False, depsgraph=bpy.context.evaluated_depsgraph_get())
        if mesh is None:
            raise ValueError(f"Blender cannot convert {evaluated.name} into an inline mesh")
        mesh.calc_loop_triangles()
        triangles = len(mesh.loop_triangles)
        budget[0] += triangles
        if budget[0] > MaxSceneTriangles:
            raise ValueError(f"Inline scene exceeds the {MaxSceneTriangles} evaluated-triangle limit at {evaluated.name}")
        positions, normals, material_indices = [], [], []
        corner_normals = mesh.corner_normals
        for triangle in mesh.loop_triangles:
            material_indices.append(int(triangle.material_index))
            for vertex_index, loop_index in zip(triangle.vertices, triangle.loops):
                positions.extend(float(value) for value in mesh.vertices[vertex_index].co)
                normals.extend(float(value) for value in corner_normals[loop_index].vector)
        line_indices = []
        if not triangles:
            positions = [float(value) for vertex in mesh.vertices for value in vertex.co]
            normals = [float(value) for vertex in mesh.vertices for value in vertex.normal]
            line_indices = [int(index) for edge in mesh.edges for index in edge.vertices]
        if not all(math.isfinite(value) for value in positions + normals):
            raise ValueError(f"Evaluated mesh {evaluated.name} contains non-finite geometry")
        geometry = {"positions": positions, "normals": normals, "indices": list(range(len(positions) // 3)) if triangles else [],
                    "primitive": "triangles" if triangles else "lines" if line_indices else "points", "lineIndices": line_indices,
                    "materialIndices": material_indices,
                    "materials": [material_description(material) for material in mesh.materials] or [material_description(None)]}
        serialized = json.dumps(geometry, separators=(",", ":"), allow_nan=False)
        if len(serialized.encode()) > MaxScenePayloadBytes:
            raise ValueError(f"Inline mesh {evaluated.name} exceeds the {MaxScenePayloadBytes}-byte geometry limit")
        revision = hashlib.blake2b(serialized.encode(), digest_size=12).hexdigest()
        prefix = cache_key.rsplit(":", 1)[0] + ":"
        for old_key in list(GeometryCache):
            if old_key.startswith(prefix) and old_key != cache_key:
                del GeometryCache[old_key]
        GeometryCache[cache_key] = (GeometryEpoch, revision, geometry, triangles)
        return revision, geometry
    finally:
        if mesh is not None:
            evaluated.to_mesh_clear()


def object_visibility(obj, layer):
    try:
        return bool(obj.visible_get(view_layer=layer))
    except RuntimeError:
        return False


def object_selection(obj, layer):
    try:
        return bool(obj.select_get(view_layer=layer))
    except RuntimeError:
        return False


def scene_object(obj, evaluated, matrix, layer, known, cache_prefix, budget, instance_id=None, visible=None):
    source_id = identity(obj)
    identifier = instance_id or source_id
    result = {"id": identifier, "sourceObjectId": source_id, "name": obj.name, "type": obj.type,
              "matrixWorld": matrix_values(matrix), "visible": object_visibility(obj, layer) if visible is None else visible,
              "selected": object_selection(obj, layer), "instance": instance_id is not None}
    if obj.type in MeshObjectTypes and result["visible"]:
        data = getattr(evaluated, "data", None)
        key = f"{cache_prefix}:{source_id}:{identity(data) if data else 'none'}"
        revision, geometry = evaluated_geometry(evaluated, key, budget)
        result["geometryRevision"] = revision
        if known.get(identifier) != revision:
            result["geometry"] = geometry
    elif obj.type == "LIGHT":
        data = evaluated.data
        result["light"] = {"type": data.type, "color": list(data.color), "energy": float(data.energy),
                           "shadowSoftSize": float(getattr(data, "shadow_soft_size", 0)),
                           "size": float(getattr(data, "size", 0)), "sizeY": float(getattr(data, "size_y", 0)),
                           "spotSize": float(getattr(data, "spot_size", 0)), "spotBlend": float(getattr(data, "spot_blend", 0))}
    elif obj.type == "CAMERA":
        data = evaluated.data
        result["camera"] = {"type": data.type, "lens": float(data.lens), "orthoScale": float(data.ortho_scale),
                            "clipStart": float(data.clip_start), "clipEnd": float(data.clip_end),
                            "sensorWidth": float(data.sensor_width), "sensorHeight": float(data.sensor_height)}
    elif obj.type == "EMPTY":
        result["display"] = {"type": obj.empty_display_type, "size": float(obj.empty_display_size)}
    elif obj.type not in MeshObjectTypes | {"EMPTY", "LIGHT", "CAMERA"}:
        result["geometryStatus"] = "native-editor-required"
    return result


def scene_snapshot(payload):
    global SceneRevision
    ensure_scene_tracking()
    known = payload.get("knownGeometry", {})
    if not isinstance(known, dict) or len(known) > MaxSceneObjects or any(
            not isinstance(key, str) or not isinstance(value, str) for key, value in known.items()):
        raise ValueError("knownGeometry must map object ids to geometry revisions")
    scene, layer = bpy.context.scene, bpy.context.view_layer
    if len(scene.objects) > MaxSceneObjects:
        raise ValueError(f"Inline scene exceeds the {MaxSceneObjects}-object limit")
    for obj in layer.objects:
        if obj.mode == "EDIT" and obj.type in MeshObjectTypes:
            obj.update_from_editmode()
    depsgraph = bpy.context.evaluated_depsgraph_get()
    cache_prefix = f"{identity(scene)}:{layer.name}"
    budget = [0]
    objects = [scene_object(obj, obj.evaluated_get(depsgraph), obj.evaluated_get(depsgraph).matrix_world,
                            layer, known, cache_prefix, budget) for obj in scene.objects]
    for instance in depsgraph.object_instances:
        if not instance.is_instance or not instance.show_self:
            continue
        evaluated = instance.object
        obj = evaluated.original
        identifier = f"{identity(obj)}:instance:{identity(instance.parent.original) if instance.parent else 'root'}:{','.join(str(value) for value in instance.persistent_id)}"
        objects.append(scene_object(obj, evaluated, instance.matrix_world, layer, known, cache_prefix, budget,
                                    instance_id=identifier, visible=True))
        if len(objects) > MaxSceneObjects:
            raise ValueError(f"Inline scene exceeds the {MaxSceneObjects}-object and instance limit")
    active = layer.objects.active
    response = {"sessionId": SessionId, "sceneName": scene.name, "activeObjectId": identity(active) if active else None,
                "objects": objects, "limits": {"objects": MaxSceneObjects, "triangles": MaxSceneTriangles,
                                               "payloadBytes": MaxScenePayloadBytes},
                "coordinateSystem": "blender-z-up", "matrixOrder": "column-major"}
    if hasattr(scene, "frame_current"):
        response["animation"] = scene_controls.animation_snapshot(scene)
        try:
            response["timelineComments"] = json.loads(scene.get("kronos_timeline_comments", "[]"))
        except (ValueError, TypeError):
            response["timelineComments"] = []
    if hasattr(scene, "get"):
        try:
            response["editorState"] = json.loads(scene.get("kronos_edit3d", "null"))
        except (ValueError, TypeError):
            response["editorState"] = None
    live_sources = {obj["sourceObjectId"] for obj in objects}
    for key in list(GeometryCache):
        if key.startswith(cache_prefix + ":") and key.rsplit(":", 2)[-2] not in live_sources:
            del GeometryCache[key]
    summary = [{key: value for key, value in obj.items() if key != "geometry"} for obj in objects]
    fingerprint = hashlib.blake2b(json.dumps([scene.name, response["activeObjectId"], summary], sort_keys=True, allow_nan=False).encode(), digest_size=12).hexdigest()
    if SceneFingerprints.get(cache_prefix) != fingerprint:
        SceneFingerprints[cache_prefix] = fingerprint
        SceneRevision += 1
    response["revision"] = SceneRevision
    if len(json.dumps(response, allow_nan=False).encode()) > MaxScenePayloadBytes:
        raise ValueError(f"Inline scene exceeds the {MaxScenePayloadBytes}-byte snapshot limit; no objects were silently dropped")
    return response


def scene_target(payload):
    if payload.get("sessionId") is not None and payload["sessionId"] != SessionId:
        raise ValueError("Blender scene session changed; refresh before editing objects")
    identifier, name = payload.get("objectId"), payload.get("name")
    objects = bpy.context.view_layer.objects
    obj = next((item for item in objects if identity(item) == identifier), None) if isinstance(identifier, str) else None
    if obj is None and isinstance(name, str):
        obj = objects.get(name)
    if obj is None or (name is not None and name != obj.name):
        raise ValueError("Blender object no longer exists in this view layer")
    return obj


def select_scene_object(payload):
    global SceneRevision
    obj = scene_target(payload)
    extend, selected = payload.get("extend", False), payload.get("selected", True)
    if not isinstance(extend, bool) or not isinstance(selected, bool):
        raise ValueError("Object selection flags must be booleans")
    if not extend:
        for item in bpy.context.view_layer.objects:
            item.select_set(False)
    obj.select_set(selected)
    if selected:
        bpy.context.view_layer.objects.active = obj
    elif bpy.context.view_layer.objects.active is obj:
        bpy.context.view_layer.objects.active = None
    SceneRevision += 1
    return {"objectId": identity(obj), "selected": selected, "activeObjectId": identity(bpy.context.view_layer.objects.active) if bpy.context.view_layer.objects.active else None,
            "revision": SceneRevision}


def register_transform_operator():
    if hasattr(bpy.types, "KRONOS_OT_canvas_object_transform"):
        return
    def execute(operator, context):
        obj = context.view_layer.objects.get(operator.object_name)
        if obj is None:
            operator.report({"ERROR"}, "Canvas object is absent from the current view layer")
            return {"CANCELLED"}
        obj.matrix_world = decode_matrix(list(operator.matrix_world))
        return {"FINISHED"}
    operator = type("KRONOS_OT_canvas_object_transform", (bpy.types.Operator,), {
        "bl_idname": "kronos.canvas_object_transform", "bl_label": "Transform Canvas Object",
        "bl_options": {"REGISTER", "UNDO"},
        "__annotations__": {"object_name": bpy.props.StringProperty(), "matrix_world": bpy.props.FloatVectorProperty(size=16)},
        "execute": execute,
    })
    bpy.utils.register_class(operator)


def transform_scene_object(payload):
    global SceneRevision
    obj = scene_target(payload)
    commit, cancel = payload.get("commit", True), payload.get("cancel", False)
    if not isinstance(commit, bool) or not isinstance(cancel, bool):
        raise ValueError("Transform commit and cancel must be booleans")
    key = identity(obj)
    if cancel:
        initial = TransformTransactions.pop(key, None)
        if initial is not None:
            obj.matrix_world = initial
    else:
        matrix = decode_matrix(payload.get("matrixWorld"))
        if not commit:
            if key not in TransformTransactions:
                TransformTransactions[key] = obj.matrix_world.copy()
            obj.matrix_world = matrix
        else:
            initial = TransformTransactions.pop(key, obj.matrix_world.copy())
            obj.matrix_world = initial
            bpy.context.view_layer.update()
            register_transform_operator()
            bpy.ops.ed.undo_push(message="Before Canvas Transform")
            result = bpy.ops.kronos.canvas_object_transform("EXEC_DEFAULT", True, object_name=obj.name,
                                                          matrix_world=matrix_values(matrix))
            if "FINISHED" not in result:
                raise RuntimeError("Blender cancelled the canvas object transform")
    bpy.context.view_layer.update()
    SceneRevision += 1
    return {"objectId": key, "matrixWorld": matrix_values(obj.matrix_world), "revision": SceneRevision}



def dispatch(operation, payload, frames):
    if operation in {"scene_edit", "animation"}:
        bridge = SimpleNamespace(bpy=bpy, SessionId=SessionId, scene_target=scene_target)
        return (scene_controls.edit_scene if operation == "scene_edit" else scene_controls.control_animation)(bridge, payload)
    if operation in {"scene", "select_object", "transform_object"}:
        window = target_window(payload) if payload.get("windowId") else None
        callback = {"scene": scene_snapshot, "select_object": select_scene_object, "transform_object": transform_scene_object}[operation]
        if window is None:
            return callback(payload)
        with bpy.context.temp_override(window=window):
            return callback(payload)
    if operation == "run_python":
        import agent_script
        window = target_window(payload) if payload.get("windowId") else None
        if window is None:
            return agent_script.run_script(payload, bpy)
        with bpy.context.temp_override(window=window):
            return agent_script.run_script(payload, bpy)
    if operation == "state":
        return state()
    if operation == "catalog":
        if payload.get("kind") in {"inline", "group", "editor_config", "tool_config", "preferences_config"}:
            window, area, region = target(payload)
            if payload["kind"] == "editor_config":
                area = next((candidate for candidate in window.screen.areas if candidate.type == payload.get("spaceType")), area)
                region = next((region for region in area.regions if region.type == "WINDOW"), None)
            with bpy.context.temp_override(window=window, area=area, region=region):
                if payload["kind"] == "preferences_config":
                    return inline_controls.describe_data(bpy.context.preferences, bpy.context)
                if payload["kind"] == "tool_config":
                    tool = next((item for item in toolbar_tools(bpy.context)[0] if item["id"] == payload.get("id")), None)
                    if not tool:
                        raise ValueError("Select the editing mode this tool requires")
                    active = window.workspace.tools.from_space_view3d_mode(bpy.context.mode, create=False) if area.type == "VIEW_3D" else None
                    owner = active.operator_properties(tool["operator"]) if active and tool.get("operator") else bpy.context.tool_settings
                    return inline_controls.describe_data(owner, bpy.context)
                if payload["kind"] == "group":
                    return inline_controls.describe_group(payload, bpy.context)
                if payload["kind"] == "editor_config":
                    result = inline_controls.describe_data(bpy.context.preferences if area.type == "PREFERENCES" else area.spaces.active, bpy.context)
                    result["controls"].insert(0, {"kind":"editor", "id":"editor-type", "label":"Editor type", "type":"ENUM", "value":area.type, "choices":enum_items(bpy.types.Area, "type")})
                    result["areaId"] = identity(area)
                    return result
                if payload.get("category") == "uilists":
                    return inline_controls.describe_data(inline_controls.settings_root(bpy.context), bpy.context)
                cls = registered_classes(payload.get("category")).get(payload.get("id"))
                if cls is None:
                    raise ValueError("This settings section is not registered")
                return inline_controls.describe(cls, bpy.context)
        return catalog(payload)
    if operation == "set_ui_property":
        window, area, region = target(payload)
        with bpy.context.temp_override(window=window, area=area, region=region):
            return inline_controls.set_property(payload, bpy.context)
    if operation == "embedded":
        return native_window.set_embedded(payload.get("enabled"))
    if operation == "refresh_ui":
        if not native_window.Embedded:
            return {"refreshed": False, "embedded": False}
        window = target_window(payload)
        with bpy.context.temp_override(window=window):
            result = bpy.ops.wm.redraw_timer(type="DRAW_WIN_SWAP", iterations=1)
        return {"refreshed": "FINISHED" in result, "embedded": True}
    if operation == "native_menu":
        return native_window.invoke_menu(payload.get("id"))
    if operation in {"set_workspace", "set_scene", "resize"}:
        window = target_window(payload)
        if operation == "resize":
            native_window.resize(window, payload.get("width"), payload.get("height"))
        else:
            collection = bpy.data.workspaces if operation == "set_workspace" else bpy.data.scenes
            selected = collection.get(payload.get("name"))
            if selected is None:
                raise ValueError("Requested Blender workspace or scene does not exist")
            if operation == "set_workspace":
                window.workspace = selected
            else:
                window.scene = selected
        return state()
    if operation == "input" and payload.get("target") == "global":
        window = target_window(payload)
        region = next((region for region in global_regions(window) if region["id"] == payload.get("regionId")), None)
        if region is None:
            raise ValueError("Global Blender region is unavailable in this window")
        return input_event(payload, window, SimpleNamespace(**region))
    if operation == "input" and (not payload.get("areaId") or payload.get("target") == "window"):
        return input_event(payload, target_window(payload))
    if operation not in {"frame", "input", "set_editor", "detach", "set_mode", "set_space", "set_tool", "open_ui", "invoke_operator"}:
        raise ValueError("Unknown Blender bridge operation")
    window, area, region = target(payload)
    if operation == "input":
        return input_event(payload, window, region if payload.get("regionId") is not None else area)
    with bpy.context.temp_override(window=window, area=area, region=region):
        if operation == "frame":
            name = f"{identity(window)}-{identity(area)}.png"
            # Blender's screenshot operator omits popups; this is deliberately not a full UI stream.
            temporary = frames / f"pending-{name}"
            result = bpy.ops.screen.screenshot_area(filepath=str(temporary), check_existing=False)
            if "FINISHED" not in result:
                raise RuntimeError("Blender could not capture this editor")
            os.replace(temporary, frames / name)
            return {
                "file": name, "width": area.width, "height": area.height,
                "capture": "editor-snapshot", "transientPopups": False,
            }
        if operation == "set_mode":
            mode = payload.get("mode")
            allowed = enum_items(bpy.ops.object.mode_set.get_rna_type(), "mode")
            if mode not in {item["id"] for item in allowed}:
                raise ValueError("Unknown Blender object mode")
            if not bpy.ops.object.mode_set.poll():
                raise ValueError("The active object does not support changing mode in this editor")
            if "FINISHED" not in bpy.ops.object.mode_set(mode=mode):
                raise RuntimeError("Blender cancelled the requested mode change")
        elif operation == "set_space":
            property_name, value = payload.get("property"), payload.get("value")
            owner = payload.get("owner", "space")
            setting = next((item for item in space_settings(area, owner) if item["id"] == property_name), None)
            if setting is None:
                raise ValueError("This editor setting is not an exposed enum or region visibility toggle")
            if setting["type"] == "BOOLEAN":
                if not isinstance(value, bool):
                    raise ValueError("Region visibility requires a boolean")
            elif setting["enumFlag"]:
                if not isinstance(value, list) or not all(isinstance(item, str) for item in value):
                    raise ValueError("Enum flags require a list of identifiers")
                value = set(value)
            elif not isinstance(value, str):
                raise ValueError("Editor context requires an enum identifier")
            target_space = area.spaces.active if owner == "space" else getattr(area.spaces.active, owner)
            setattr(target_space, property_name, value)
            area.tag_redraw()
        elif operation == "set_tool":
            tools, _ = toolbar_tools(bpy.context)
            if payload.get("id") not in {item["id"] for item in tools}:
                raise ValueError("This tool is unavailable in the current editor and mode")
            if "FINISHED" not in bpy.ops.wm.tool_set_by_id(name=payload["id"]):
                raise RuntimeError("Blender cancelled the requested tool activation")
        elif operation == "open_ui":
            kind = payload.get("kind")
            if kind not in {"menus", "panels"} or payload.get("id") not in registered_classes(kind):
                raise ValueError("This native menu or panel is not registered")
            if kind == "menus":
                result = bpy.ops.wm.call_menu("INVOKE_DEFAULT", name=payload["id"])
            else:
                result = bpy.ops.wm.call_panel("INVOKE_DEFAULT", name=payload["id"], keep_open=True)
            if not {"FINISHED", "RUNNING_MODAL"}.intersection(result):
                raise RuntimeError("Blender could not open this UI element in the current context")
        elif operation == "invoke_operator":
            operator = operator_reference(payload.get("id"))
            properties = payload.get("properties", {})
            if not isinstance(properties, dict) or len(properties) > 64:
                raise ValueError("Operator properties require an object with at most 64 fields")
            allowed = {prop.identifier: prop for prop in operator.get_rna_type().properties if prop.identifier != "rna_type"}
            if any(key not in allowed for key in properties):
                raise ValueError("Unknown Blender operator property")
            if not operator.poll():
                raise ValueError("This operator is unavailable in the current editor and mode")
            converted = dict(properties)
            for key, value in converted.items():
                prop = allowed[key]
                if prop.type == "ENUM" and prop.is_enum_flag:
                    if not isinstance(value, list) or not all(isinstance(item, str) for item in value):
                        raise ValueError("Operator enum flags require a list of identifiers")
                    converted[key] = set(value)
            invoke = payload.get("invoke", True)
            if not isinstance(invoke, bool):
                raise ValueError("Operator invoke must be boolean")
            result = operator("INVOKE_DEFAULT" if invoke else "EXEC_DEFAULT", **converted)
            return {"status": sorted(result)}
        elif operation == "set_editor":
            editor_type = payload.get("type")
            if editor_type not in bpy.types.Area.bl_rna.properties["type"].enum_items.keys():
                raise ValueError("Unknown Blender editor type")
            if editor_type == "EMPTY":
                raise ValueError("Cannot select an empty editor")
            previous_type, previous_ui_type = area.type, area.ui_type
            try:
                area.type = editor_type
                if payload.get("uiType") is not None:
                    area.ui_type = payload["uiType"]
            except (TypeError, ValueError):
                area.type, area.ui_type = previous_type, previous_ui_type
                raise
        elif operation == "detach":
            result = bpy.ops.screen.area_dupli("INVOKE_DEFAULT")
            if "FINISHED" not in result:
                raise RuntimeError("Blender could not detach this editor")
    return state()


def start():
    port = int(os.environ["KRONOS_BLENDER_RPC_PORT"])
    token = os.environ["KRONOS_BLENDER_TOKEN"]
    frames = Path(os.environ["KRONOS_BLENDER_FRAMES_DIR"])
    if not 0 < port < 65536 or not token or not frames.is_absolute():
        raise ValueError("Invalid Blender bridge configuration")
    frames.mkdir(parents=True, exist_ok=True, mode=0o700)
    if os.environ.get("KRONOS_BLENDER_EMBEDDED") == "1":
        native_window.set_embedded(True)
    connection = None
    connected = False
    deadline = time.monotonic() + 30
    incoming = bytearray()
    outgoing = bytearray()

    def close():
        nonlocal connection
        if connection is not None:
            connection.close()
            connection = None

    def tick():
        nonlocal connection, connected
        try:
            if native_window.Embedded:
                native_window.sync()
            if connection is None:
                if time.monotonic() > deadline:
                    return None
                connection = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
                connection.setblocking(False)
                status = connection.connect_ex(("127.0.0.1", port))
                if status not in {0, errno.EINPROGRESS, errno.EWOULDBLOCK, errno.EALREADY}:
                    close()
                    return 0.25
            if not connected:
                _, writable, exceptional = select.select([], [connection], [connection], 0)
                if not writable and not exceptional:
                    if time.monotonic() > deadline:
                        close()
                        return None
                    return 0.05
                if connection.getsockopt(socket.SOL_SOCKET, socket.SO_ERROR):
                    close()
                    return 0.25
                connected = True
                outgoing.extend((json.dumps({"hello": token}) + "\n").encode())
            readable, writable, _ = select.select([connection], [connection] if outgoing else [], [], 0)
            if readable:
                data = connection.recv(65536)
                if not data:
                    close()
                    return None
                incoming.extend(data)
            if len(incoming) > MaxMessageBytes or len(outgoing) > MaxMessageBytes:
                raise ValueError("Blender bridge message exceeds its size limit")
            for _ in range(8):
                if len(outgoing) > MaxMessageBytes // 2:
                    break
                boundary = incoming.find(b"\n")
                if boundary < 0:
                    break
                line = bytes(incoming[:boundary])
                del incoming[:boundary + 1]
                request_id = None
                try:
                    request = json.loads(line)
                    if not isinstance(request, dict) or not isinstance(request.get("payload", {}), dict):
                        raise ValueError("Invalid Blender bridge request")
                    request_id = request.get("id")
                    if isinstance(request_id, bool) or not isinstance(request_id, (str, int)):
                        raise ValueError("Request id must be a string or integer")
                    response = {"id": request_id, "result": dispatch(request.get("operation"), request.get("payload", {}), frames)}
                except Exception as error:
                    response = {"id": request_id, "error": str(error)}
                outgoing.extend((json.dumps(response) + "\n").encode())
            if outgoing:
                _, writable, _ = select.select([], [connection], [], 0)
                if writable:
                    del outgoing[:connection.send(outgoing)]
            return 0.02
        except (OSError, ValueError) as error:
            print(f"KronOS Blender bridge stopped: {error}")
            close()
            return None

    bpy.app.timers.register(tick, first_interval=0.2, persistent=True)


start()

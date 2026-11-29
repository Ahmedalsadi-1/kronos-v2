# Copyright 2026, KronOS.
# SPDX-License-Identifier: Apache-2.0

import math
import uuid
from types import MethodType, SimpleNamespace

Bindings = {}
Groups = {}
PointerChoices = {}
ScalarTypes = {"BOOLEAN", "INT", "FLOAT", "STRING", "ENUM"}


def property_info(prop, depth=0):
    result = {"id": prop.identifier, "label": prop.name, "type": prop.type,
              "readonly": prop.is_readonly, "description": prop.description}
    if prop.type == "ENUM":
        result["choices"] = [{"id": item.identifier, "label": item.name} for item in prop.enum_items if item.identifier]
        result["enumFlag"] = prop.is_enum_flag
    for key in ("default", "default_array", "array_length", "hard_min", "hard_max", "subtype"):
        try:
            value = getattr(prop, key)
            result[key] = list(value) if key == "default_array" else value
        except (AttributeError, TypeError):
            pass
    if prop.type == "POINTER" and depth < 4:
        fixed = getattr(prop, "fixed_type", None)
        if fixed:
            result["readonly"] = False
            result["children"] = [property_info(child, depth + 1) for child in fixed.properties
                                  if child.identifier != "rna_type" and not child.is_readonly]
    return result


def context_key(context):
    return tuple(str(getattr(context, key, None).as_pointer()) if getattr(context, key, None) else ""
                 for key in ("window", "area", "active_object", "scene"))


class Layout:
    def __init__(self, context, rows=None, enabled=True):
        self.context = context
        self.rows = rows if rows is not None else []
        self.enabled = enabled
        self.active = True

    def row(self, *args, **kwargs):
        return Layout(self.context, self.rows, self.enabled and self.active)

    column = box = split = column_flow = grid_flow = row

    def label(self, *, text="", **kwargs):
        if text:
            self.rows.append({"kind": "label", "label": text})

    def separator(self, *args, **kwargs):
        pass

    separator_spacer = separator

    def group(self, owner, label, collection=False, element_type=""):
        if owner is None:
            return
        token = str(uuid.uuid4())
        Groups[token] = (owner, context_key(self.context), collection, element_type)
        while len(Groups) > 4096:
            del Groups[next(iter(Groups))]
        self.rows.append({"kind": "group", "id": token, "token": token, "label": label,
                          "count": len(owner) if collection else None})

    def prop(self, owner, name, *, text=None, index=-1, **kwargs):
        prop = owner.bl_rna.properties.get(name)
        if not prop:
            return
        value = getattr(owner, name)
        label = prop.name if text is None else text
        if prop.type == "COLLECTION":
            self.group(value, label, True, getattr(getattr(prop, "fixed_type", None), "identifier", ""))
            return
        if prop.type not in ScalarTypes and prop.type != "POINTER":
            return
        if getattr(prop, "is_array", False):
            value = list(value)
        if isinstance(value, set):
            value = sorted(value)
        if index >= 0:
            value = value[index]
        token = str(uuid.uuid4())
        Bindings[token] = (owner, name, index, context_key(self.context))
        while len(Bindings) > 4096:
            expired = next(iter(Bindings))
            del Bindings[expired]
            PointerChoices.pop(expired, None)
        info = property_info(prop, depth=4)
        if prop.type == "POINTER":
            choices = {"": None}
            data = getattr(self.context, "blend_data", None)
            fixed = getattr(prop, "fixed_type", None)
            wanted = getattr(value, "bl_rna", fixed)
            for candidate in getattr(getattr(data, "bl_rna", None), "properties", []):
                candidate_type = getattr(candidate, "fixed_type", None)
                if candidate.type != "COLLECTION" or not (candidate_type == fixed or getattr(candidate_type, "identifier", None) == getattr(wanted, "identifier", "")):
                    continue
                for item in getattr(data, candidate.identifier):
                    if name == "camera" and getattr(item, "type", "") != "CAMERA":
                        continue
                    if name == "parent" and item == owner:
                        continue
                    choices[getattr(item, "name_full", item.name)] = item
            if value is not None:
                choices[getattr(value, "name_full", getattr(value, "name", "Current"))] = value
            PointerChoices[token] = choices
            info.update(type="ENUM", choices=[{"id": key, "label": key or "None"} for key in choices], enumFlag=False)
            if value is not None:
                self.group(value, label + " settings")
            value = next((key for key, item in choices.items() if item == value), "")
        self.rows.append({**info, "kind": "property", "token": token, "value": value,
                          "label": label, "readonly": prop.is_readonly or not (self.enabled and self.active)})

    def prop_search(self, owner, name, *args, **kwargs):
        self.prop(owner, name, **kwargs)

    def panel(self, *args, **kwargs):
        return self.row(), self.column()

    def operator(self, identifier, *, text=None, **kwargs):
        properties = SimpleNamespace()
        self.rows.append({"kind": "operator", "id": identifier,
                          "label": text or identifier.replace("_", " ").split(".")[-1].title(),
                          "properties": properties.__dict__, "readonly": not (self.enabled and self.active)})
        return properties

    def menu(self, identifier, *, text=None, **kwargs):
        self.rows.append({"kind": "menu", "id": identifier, "label": text or identifier})

    menu_contents = menu

    def operator_menu_enum(self, identifier, property, **kwargs):
        return self.operator(identifier, **kwargs)

    operator_enum = operator_menu_enum

    def prop_enum(self, owner, name, value, **kwargs):
        self.prop(owner, name, **kwargs)

    def template_ID(self, owner, name, **kwargs):
        self.prop(owner, name)

    def template_list(self, list_id, list_type, owner, name, active_owner, active_name, **kwargs):
        self.prop(owner, name, text=name.replace("_", " ").title())
        if active_name:
            self.prop(active_owner, active_name, text="Selected item")

    def __getattr__(self, name):
        if name.startswith("template_"):
            def template(*args, **kwargs):
                for index, owner in enumerate(args):
                    if not hasattr(owner, "bl_rna"):
                        continue
                    property_name = args[index + 1] if index + 1 < len(args) else None
                    if isinstance(property_name, str) and owner.bl_rna.properties.get(property_name):
                        self.prop(owner, property_name)
                    else:
                        self.group(owner, name[9:].replace("_", " ").title())
                    return
                self.group(settings_root(self.context), name[9:].replace("_", " ").title())
            return template
        raise AttributeError(name)


class Panel:
    def __init__(self, cls, layout):
        self.cls = cls
        self.layout = layout
        self.is_popover = False

    def __getattr__(self, name):
        value = getattr(self.cls, name)
        return MethodType(value, self) if callable(value) else value


class Context:
    def __init__(self, context):
        self.context = context

    def __getattr__(self, name):
        value = getattr(self.context, name, None)
        if value is not None:
            return value
        obj = getattr(self.context, "active_object", None)
        data_types = {"camera": "CAMERA", "light": "LIGHT", "mesh": "MESH", "curve": "CURVE"}
        if name in data_types and obj and obj.type == data_types[name]:
            return obj.data
        if name == "material" and obj:
            return getattr(obj, "active_material", None)
        if name == "engine":
            return self.context.scene.render.engine
        return None


def describe(cls, context):
    context = Context(context)
    layout = Layout(context)
    panel = Panel(cls, layout)
    try:
        cls.draw(panel, context)
    except Exception as error:
        layout.group(context.preferences if getattr(cls, "bl_space_type", "") == "PREFERENCES" else settings_root(context, getattr(cls, "bl_context", "")), "Settings")
    for row in layout.rows:
        if row.get("kind") == "operator":
            row["properties"] = {key: sorted(value) if isinstance(value, set) else value
                                 for key, value in row["properties"].items()}
    return {"label": getattr(cls, "bl_label", cls.__name__), "controls": layout.rows[:256]}


def set_property(payload, context):
    if payload.get("action") in {"add", "remove"}:
        return change_collection(payload, context)
    binding = Bindings.get(payload.get("token"))
    if binding is None or binding[3] != context_key(context):
        raise ValueError("Selection changed; reopen these settings before editing")
    owner, name, index, _ = binding
    prop = owner.bl_rna.properties.get(name)
    if not prop or prop.is_readonly:
        raise ValueError("This setting is read-only")
    value = payload.get("value")
    values = value if isinstance(value, list) else [value]
    for item in values:
        if prop.type == "BOOLEAN" and not isinstance(item, bool):
            raise ValueError("Expected a boolean")
        if prop.type in {"FLOAT", "INT"} and (isinstance(item, bool) or not isinstance(item, (int, float)) or not math.isfinite(item)):
            raise ValueError("Expected a finite number")
        if prop.type == "INT" and int(item) != item:
            raise ValueError("Expected an integer")
        if prop.type == "STRING" and not isinstance(item, str):
            raise ValueError("Expected text")
        if prop.type == "ENUM" and item not in {choice.identifier for choice in prop.enum_items}:
            raise ValueError("Unknown enum choice")
    if prop.type == "POINTER":
        choices = PointerChoices.get(payload.get("token"), {})
        if value not in choices:
            raise ValueError("Select one of the available data items")
        value = choices[value]
    if prop.type == "ENUM" and prop.is_enum_flag:
        value = set(values)
    if index >= 0:
        getattr(owner, name)[index] = value
    else:
        setattr(owner, name, value)
    if getattr(context, "area", None):
        context.area.tag_redraw()
    return {"updated": True}


def settings_root(context, section=""):
    obj = getattr(context, "active_object", None)
    scene = getattr(context, "scene", None)
    return {"material": getattr(obj, "active_material", None), "data": getattr(obj, "data", None),
            "render": getattr(scene, "render", None), "output": getattr(scene, "render", None),
            "scene": scene, "world": getattr(scene, "world", None),
            "view_layer": getattr(context, "view_layer", None)}.get(section) or obj or scene


def describe_data(owner, context):
    layout = Layout(context)
    for prop in getattr(getattr(owner, "bl_rna", None), "properties", []):
        if prop.identifier == "rna_type" or getattr(prop, "is_hidden", False):
            continue
        if prop.is_readonly and prop.type in ScalarTypes:
            continue
        try:
            layout.prop(owner, prop.identifier)
        except (AttributeError, TypeError, RuntimeError):
            continue
    return {"controls": layout.rows}


def describe_group(payload, context):
    entry = Groups.get(payload.get("token"))
    if not entry or entry[1] != context_key(context):
        raise ValueError("Selection changed; reopen these settings")
    owner, _, collection, element_type = entry
    if not collection:
        return describe_data(owner, context)
    offset = payload.get("offset", 0)
    if isinstance(offset, bool) or not isinstance(offset, int) or offset < 0:
        raise ValueError("Invalid list offset")
    layout = Layout(context)
    for index in range(offset, min(len(owner), offset + 32)):
        item = owner[index]
        layout.group(item, getattr(item, "name", f"Item {index + 1}"))
    return {"controls": layout.rows, "total": len(owner), "offset": offset,
            "canAdd": element_type in {"ColorRampElement", "CurveMapPoint"},
            "canRemove": element_type in {"ColorRampElement", "CurveMapPoint"}}


def change_collection(payload, context):
    entry = Groups.get(payload.get("token"))
    if not entry or entry[1] != context_key(context) or not entry[2]:
        raise ValueError("Selection changed; reopen this list")
    owner, _, _, element_type = entry
    if element_type not in {"ColorRampElement", "CurveMapPoint"}:
        raise ValueError("Use the collection's editing actions")
    if payload.get("action") == "add":
        owner.new(0.5) if element_type == "ColorRampElement" else owner.new(0.5, 0.5)
    elif payload.get("action") == "remove":
        index = payload.get("index")
        if isinstance(index, bool) or not isinstance(index, int) or not 0 <= index < len(owner) or len(owner) <= 2:
            raise ValueError("Select a removable list item")
        owner.remove(owner[index])
    else:
        raise ValueError("Unknown list action")
    return {"updated": True}

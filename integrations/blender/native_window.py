# Copyright 2026, KronOS.
# SPDX-License-Identifier: Apache-2.0

import ctypes
import sys
import platform

import bpy


Bindings = {}
Native = {}
Embedded = False
OriginalOrigins = {}
OriginalLevels = {}
OriginalCollections = {}
OriginalActivationPolicy = None


class Size(ctypes.Structure):
    _fields_ = [("width", ctypes.c_double), ("height", ctypes.c_double)]


class Point(ctypes.Structure):
    _fields_ = [("x", ctypes.c_double), ("y", ctypes.c_double)]


class Rect(ctypes.Structure):
    _fields_ = [("origin", Point), ("size", Size)]


if sys.platform == "darwin":
    Objc = ctypes.CDLL("/usr/lib/libobjc.A.dylib")
    Objc.objc_getClass.argtypes = [ctypes.c_char_p]
    Objc.objc_getClass.restype = ctypes.c_void_p
    Objc.sel_registerName.argtypes = [ctypes.c_char_p]
    Objc.sel_registerName.restype = ctypes.c_void_p
    Address = ctypes.cast(Objc.objc_msgSend, ctypes.c_void_p).value
    Graphics = ctypes.CDLL("/System/Library/Frameworks/CoreGraphics.framework/CoreGraphics")
    Graphics.CGWindowLevelForKey.argtypes = [ctypes.c_int]
    Graphics.CGWindowLevelForKey.restype = ctypes.c_int


def message(target, selector, result=ctypes.c_void_p, arguments=(), values=()):
    selector = Objc.sel_registerName(selector.encode())
    if result is Rect and platform.machine() == "x86_64":
        output = Rect()
        address = ctypes.cast(Objc.objc_msgSend_stret, ctypes.c_void_p).value
        call = ctypes.CFUNCTYPE(None, ctypes.POINTER(Rect), ctypes.c_void_p, ctypes.c_void_p, *arguments)(address)
        call(ctypes.byref(output), target, selector, *values)
        return output
    call = ctypes.CFUNCTYPE(result, ctypes.c_void_p, ctypes.c_void_p, *arguments)(Address)
    return call(target, selector, *values)


def sync():
    if sys.platform != "darwin":
        return
    application = message(Objc.objc_getClass(b"NSApplication"), "sharedApplication")
    array = message(application, "windows")
    windows = {}
    for index in range(message(array, "count", ctypes.c_ulong)):
        native = message(array, "objectAtIndex:", arguments=(ctypes.c_ulong,), values=(index,))
        number = message(native, "windowNumber", ctypes.c_long)
        style = message(native, "styleMask", ctypes.c_ulong)
        if number <= 0 or not style & 1:
            continue
        content = message(native, "contentView")
        bounds = message(content, "bounds", Rect)
        scale = message(native, "backingScaleFactor", ctypes.c_double)
        windows[number] = (native, bounds.size.width * scale, bounds.size.height * scale, scale)
    current = {str(window.as_pointer()): window for window in bpy.context.window_manager.windows}
    for key in list(Bindings):
        if key not in current or Bindings[key] not in windows:
            del Bindings[key]
    missing = [key for key in current if key not in Bindings]
    available = set(windows) - set(Bindings.values())
    # Additions are paired only when identity is unambiguous; never select an arbitrary window by title.
    if len(missing) == len(available) == 1:
        Bindings[missing[0]] = next(iter(available))
    else:
        for key in missing:
            window = current[key]
            matches = [number for number in available
                       if abs(windows[number][1] - window.width) <= 3
                       and abs(windows[number][2] - window.height) <= 3]
            if len(matches) == 1:
                Bindings[key] = matches[0]
                available.remove(matches[0])
    Native.clear()
    Native.update(windows)
    if Embedded:
        apply_embedded(application)


def desktop_window_level():
    return Graphics.CGWindowLevelForKey(2)


def apply_embedded(application):
    global OriginalActivationPolicy
    if OriginalActivationPolicy is None:
        OriginalActivationPolicy = message(application, "activationPolicy", ctypes.c_long)
        message(application, "setActivationPolicy:", ctypes.c_bool, (ctypes.c_long,), (1,))
    hidden_level = desktop_window_level() - 1
    for number, (native, _, _, _) in Native.items():
        level = message(native, "level", ctypes.c_long)
        if number not in OriginalLevels:
            OriginalLevels[number] = level
        behavior = message(native, "collectionBehavior", ctypes.c_ulong)
        if number not in OriginalCollections:
            OriginalCollections[number] = behavior
        # Transient/ignored windows stay out of Expose and keyboard window cycling.
        embedded_behavior = (behavior & ~((1 << 2) | (1 << 3) | (1 << 4) | (1 << 5) | (1 << 6))) | (1 << 3) | (1 << 6)
        if behavior != embedded_behavior:
            message(native, "setCollectionBehavior:", None, (ctypes.c_ulong,), (embedded_behavior,))
        # AppKit constrains fully offscreen titled windows; placing them below the desktop covers the remaining sliver.
        if level != hidden_level:
            message(native, "setLevel:", None, (ctypes.c_long,), (hidden_level,))
        if number not in OriginalOrigins:
            frame = message(native, "frame", Rect)
            OriginalOrigins[number] = (frame.origin.x, frame.origin.y)
            message(native, "setFrameOrigin:", None, (Point,), (Point(-32000, -32000),))
    for number in list(OriginalOrigins):
        if number not in Native:
            del OriginalOrigins[number]
            OriginalLevels.pop(number, None)
            OriginalCollections.pop(number, None)


def set_embedded(enabled):
    global Embedded, OriginalActivationPolicy
    if not isinstance(enabled, bool):
        raise ValueError("Embedded Blender mode requires a boolean")
    if sys.platform != "darwin":
        if enabled:
            raise RuntimeError("Embedded native Blender windows currently require macOS")
        return {"enabled": False, "supported": False}
    Embedded = enabled
    sync()
    if not enabled:
        for number, origin in OriginalOrigins.items():
            if number in Native:
                native = Native[number][0]
                message(native, "setFrameOrigin:", None, (Point,), (Point(*origin),))
        OriginalOrigins.clear()
        for number, level in OriginalLevels.items():
            if number in Native:
                message(Native[number][0], "setLevel:", None, (ctypes.c_long,), (level,))
        OriginalLevels.clear()
        for number, behavior in OriginalCollections.items():
            if number in Native:
                message(Native[number][0], "setCollectionBehavior:", None, (ctypes.c_ulong,), (behavior,))
        OriginalCollections.clear()
        if OriginalActivationPolicy is not None:
            application = message(Objc.objc_getClass(b"NSApplication"), "sharedApplication")
            message(application, "setActivationPolicy:", ctypes.c_bool, (ctypes.c_long,), (OriginalActivationPolicy,))
            OriginalActivationPolicy = None
    return {"enabled": Embedded, "windows": len(OriginalOrigins)}


def window_id(window):
    return Bindings.get(str(window.as_pointer()))


def resize(window, width, height):
    if sys.platform != "darwin":
        raise RuntimeError("Native Blender resizing is currently available on macOS")
    if (isinstance(width, bool) or isinstance(height, bool)
            or not isinstance(width, int) or not isinstance(height, int)
            or not 320 <= width <= 7680 or not 240 <= height <= 4320):
        raise ValueError("Native editor dimensions must be integer pixels within 320x240 and 7680x4320")
    sync()
    number = window_id(window)
    if number not in Native:
        raise RuntimeError("Native window identity is ambiguous; no window was resized")
    native, _, _, scale = Native[number]
    message(native, "setContentSize:", None, (Size,), (Size(width / scale, height / scale),))
    return {"resized": True, "width": width, "height": height}


def application_menu():
    if sys.platform != "darwin":
        return []
    application = message(Objc.objc_getClass(b"NSApplication"), "sharedApplication")
    return message(application, "mainMenu")


def menu_items():
    root = application_menu()
    if not root:
        return []
    rows = []

    def walk(menu, path, parents):
        if len(path) > 10 or len(rows) >= 4096:
            return
        count = message(menu, "numberOfItems", ctypes.c_long)
        for index in range(count):
            item = message(menu, "itemAtIndex:", arguments=(ctypes.c_long,), values=(index,))
            title = message(message(item, "title"), "UTF8String", ctypes.c_char_p)
            title = title.decode("utf-8") if title else ""
            hidden = message(item, "isHidden", ctypes.c_bool)
            separator = message(item, "isSeparatorItem", ctypes.c_bool)
            if hidden or separator or not title:
                continue
            route = path + [index]
            submenu = message(item, "submenu")
            if submenu:
                walk(submenu, route, parents + [title])
            else:
                rows.append({"id": "/".join(str(part) for part in route), "label": " › ".join(parents + [title]),
                             "enabled": message(item, "isEnabled", ctypes.c_bool)})

    walk(root, [], [])
    return rows


def invoke_menu(identifier):
    if not isinstance(identifier, str):
        raise ValueError("A native menu identifier is required")
    matches = [item for item in menu_items() if item["id"] == identifier]
    if len(matches) != 1 or not matches[0]["enabled"]:
        raise ValueError("The native application menu item is unavailable")
    path = [int(part) for part in identifier.split("/")]
    menu = application_menu()
    for index in path[:-1]:
        item = message(menu, "itemAtIndex:", arguments=(ctypes.c_long,), values=(index,))
        menu = message(item, "submenu")
    message(menu, "performActionForItemAtIndex:", None, (ctypes.c_long,), (path[-1],))
    return {"invoked": True}

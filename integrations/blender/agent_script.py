# Copyright 2026, KronOS.
# SPDX-License-Identifier: Apache-2.0

import contextlib
import io
import json
import traceback
import uuid

MaxCodeBytes = 65536
MaxOutputChars = 32768
MaxResultBytes = 65536
Results = {}


class BoundedOutput(io.TextIOBase):
    def __init__(self):
        self.parts = []
        self.length = 0
        self.truncated = False

    def write(self, text):
        remaining = max(0, MaxOutputChars - self.length)
        if remaining and text:
            self.parts.append(text[:remaining])
        self.length += min(len(text), remaining)
        self.truncated = self.truncated or len(text) > remaining
        return len(text)

    def value(self):
        return "".join(self.parts)


def execute_script(code, bpy):
    if not isinstance(code, str) or not code.strip() or len(code.encode()) > MaxCodeBytes:
        raise ValueError("Provide a nonempty Blender Python script of at most 65536 bytes")
    output = BoundedOutput()
    namespace = {"bpy": bpy, "__name__": "__kronos_blender_agent__", "result": None}
    response = {"ok": True}
    with contextlib.redirect_stdout(output), contextlib.redirect_stderr(output):
        try:
            exec(compile(code, "<KronOS Blender agent>", "exec"), namespace)
            encoded = json.dumps(namespace["result"], allow_nan=False)
            if len(encoded.encode()) > MaxResultBytes:
                raise ValueError("Script result exceeds 65536 bytes; return a compact summary")
            response["result"] = json.loads(encoded)
        except Exception:
            response.update(ok=False, error=traceback.format_exc(limit=8)[-8192:], partialChangesPossible=True)
    response.update(stdout=output.value(), outputTruncated=output.truncated)
    return response


def run_script(payload, bpy):
    code = payload.get("code")
    if not isinstance(code, str) or not code.strip() or len(code.encode()) > MaxCodeBytes:
        raise ValueError("Provide a nonempty Blender Python script of at most 65536 bytes")
    if not hasattr(bpy.types, "KRONOS_OT_agent_script"):
        def execute(operator, context):
            request_id, code = operator.request_id, operator.code
            Results[request_id] = execute_script(code, bpy)
            context.view_layer.update()
            return {"FINISHED"}
        operator = type("KRONOS_OT_agent_script", (bpy.types.Operator,), {
            "bl_idname": "kronos.agent_script", "bl_label": "KronOS Agent Script",
            "bl_options": {"REGISTER", "UNDO"},
            "__annotations__": {"code": bpy.props.StringProperty(), "request_id": bpy.props.StringProperty()},
            "execute": execute,
        })
        bpy.utils.register_class(operator)
    request_id = str(uuid.uuid4())
    try:
        bpy.ops.ed.undo_push(message="Before KronOS Agent Script")
        status = bpy.ops.kronos.agent_script("EXEC_DEFAULT", True, code=code, request_id=request_id)
        if "FINISHED" not in status or request_id not in Results:
            raise RuntimeError("Blender cancelled the agent script")
        return Results.pop(request_id)
    finally:
        Results.pop(request_id, None)

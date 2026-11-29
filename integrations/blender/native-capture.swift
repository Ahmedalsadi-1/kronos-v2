// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import AppKit
import ApplicationServices
import CoreFoundation
import ScreenCaptureKit

struct CaptureFailure: Error, LocalizedError {
    let message: String
    var errorDescription: String? { message }
}

struct TabletInput {
    let windowID: UInt32
    let x: Double
    let y: Double
    let contentWidth: Double
    let contentHeight: Double
    let type: String
    let value: String
    let pressure: Double
    let tiltX: Double
    let tiltY: Double
    let buttons: Int64
    let flags: CGEventFlags

    static func number(_ request: [String: Any], _ key: String, _ bounds: ClosedRange<Double>, fallback: Double? = nil) throws -> Double {
        if request[key] == nil, let fallback { return fallback }
        guard let number = request[key] as? NSNumber,
              CFGetTypeID(number) != CFBooleanGetTypeID() else {
            throw CaptureFailure(message: "Tablet \(key) must be a number")
        }
        let value = number.doubleValue
        guard value.isFinite, bounds.contains(value) else {
            throw CaptureFailure(message: "Tablet \(key) is outside its allowed range")
        }
        return value
    }

    static func decode(_ request: [String: Any]) throws -> TabletInput {
        let windowID = try number(request, "windowId", 1...Double(UInt32.max))
        let width = try number(request, "contentWidth", 1...32768)
        let height = try number(request, "contentHeight", 1...32768)
        let buttons = try number(request, "buttons", 0...65535)
        guard windowID.rounded() == windowID, buttons.rounded() == buttons,
              width.rounded() == width, height.rounded() == height else {
            throw CaptureFailure(message: "Tablet window, dimensions and button mask must be integers")
        }
        guard let type = request["type"] as? String,
              ["MOUSEMOVE", "LEFTMOUSE", "MIDDLEMOUSE", "RIGHTMOUSE"].contains(type),
              let value = request["value"] as? String,
              (type == "MOUSEMOVE" ? value == "NOTHING" : ["PRESS", "RELEASE"].contains(value)) else {
            throw CaptureFailure(message: "Invalid tablet pointer type or value")
        }
        var flags: CGEventFlags = []
        for (key, flag) in [("shift", CGEventFlags.maskShift), ("ctrl", .maskControl), ("alt", .maskAlternate), ("oskey", .maskCommand)] {
            guard let raw = request[key] else { continue }
            guard let boolean = raw as? NSNumber, CFGetTypeID(boolean) == CFBooleanGetTypeID() else {
                throw CaptureFailure(message: "Tablet \(key) must be a boolean")
            }
            if boolean.boolValue { flags.insert(flag) }
        }
        return TabletInput(windowID: UInt32(windowID),
                           x: try number(request, "x", 0...max(0, width - 1)),
                           y: try number(request, "y", 0...max(0, height - 1)),
                           contentWidth: width, contentHeight: height, type: type, value: value,
                           pressure: try number(request, "pressure", 0...1),
                           tiltX: try number(request, "tiltX", -90...90, fallback: 0),
                           tiltY: try number(request, "tiltY", -90...90, fallback: 0),
                           buttons: Int64(buttons), flags: flags)
    }

    func makeEvent(frame: CGRect, pid: Int32) throws -> CGEvent {
        let scale = frame.width / contentWidth
        guard frame.width > 0, frame.height > 0, scale.isFinite,
              contentHeight * scale <= frame.height + 2 else {
            throw CaptureFailure(message: "Tablet content dimensions do not match the owned window")
        }
        // ScreenCaptureKit includes the titlebar; Blender content is aligned to the window's bottom edge.
        let point = CGPoint(x: frame.minX + x * scale, y: frame.maxY - y * scale)
        let button: CGMouseButton
        let eventType: CGEventType
        if type == "MOUSEMOVE" {
            if buttons & 1 != 0 { button = .left; eventType = .leftMouseDragged }
            else if buttons & 2 != 0 { button = .right; eventType = .rightMouseDragged }
            else if buttons & 4 != 0 { button = .center; eventType = .otherMouseDragged }
            else { button = .left; eventType = .mouseMoved }
        } else {
            button = type == "LEFTMOUSE" ? .left : type == "RIGHTMOUSE" ? .right : .center
            if button == .left { eventType = value == "PRESS" ? .leftMouseDown : .leftMouseUp }
            else if button == .right { eventType = value == "PRESS" ? .rightMouseDown : .rightMouseUp }
            else { eventType = value == "PRESS" ? .otherMouseDown : .otherMouseUp }
        }
        guard let nativeType = NSEvent.EventType(rawValue: UInt(eventType.rawValue)),
              let native = NSEvent.mouseEvent(with: nativeType,
                                              location: NSPoint(x: x * scale, y: y * scale),
                                              modifierFlags: NSEvent.ModifierFlags(rawValue: UInt(flags.rawValue)),
                                              timestamp: ProcessInfo.processInfo.systemUptime,
                                              windowNumber: Int(windowID), context: nil,
                                              eventNumber: 0, clickCount: 1, pressure: Float(pressure)),
              let event = native.cgEvent else {
            throw CaptureFailure(message: "Could not create a native tablet event")
        }
        // The public NSEvent factory preserves windowNumber in the resulting packet; a plain CGEvent does not.
        event.location = point
        event.flags = flags
        event.setIntegerValueField(.eventTargetUnixProcessID, value: Int64(pid))
        event.setIntegerValueField(.mouseEventWindowUnderMousePointer, value: Int64(windowID))
        event.setIntegerValueField(.mouseEventWindowUnderMousePointerThatCanHandleThisEvent, value: Int64(windowID))
        event.setIntegerValueField(.mouseEventSubtype, value: 1)
        event.setIntegerValueField(.mouseEventClickState, value: 1)
        event.setIntegerValueField(.mouseEventButtonNumber, value: Int64(button.rawValue))
        event.setIntegerValueField(.tabletEventPointButtons, value: buttons)
        event.setIntegerValueField(.tabletEventPointX, value: Int64(x.rounded()))
        event.setIntegerValueField(.tabletEventPointY, value: Int64(y.rounded()))
        event.setDoubleValueField(.mouseEventPressure, value: pressure)
        event.setDoubleValueField(.tabletEventPointPressure, value: pressure)
        event.setDoubleValueField(.tabletEventTiltX, value: tiltX / 90)
        // PointerEvent tiltY points toward the user; Cocoa uses the opposite convention.
        event.setDoubleValueField(.tabletEventTiltY, value: -tiltY / 90)
        return event
    }
}

@main
struct BlenderCapture {
    static func main() async {
        NSApplication.shared.setActivationPolicy(.prohibited)
        NSApplication.shared.finishLaunching()
        _ = CGMainDisplayID()
        guard CommandLine.arguments.count == 2, let pid = Int32(CommandLine.arguments[1]), pid > 0 else { return }
        while let line = readLine() {
            var identity: Any = NSNull()
            do {
                guard let data = line.data(using: .utf8), data.count < 16384,
                      let request = try JSONSerialization.jsonObject(with: data) as? [String: Any] else {
                    throw CaptureFailure(message: "Invalid native capture request")
                }
                identity = request["id"] ?? NSNull()
                let tablet = request["operation"] as? String == "input" ? try TabletInput.decode(request) : nil
                let content = try await SCShareableContent.excludingDesktopWindows(false, onScreenWindowsOnly: false)
                let windows = content.windows.filter { $0.owningApplication?.processID == pid }
                let result: [String: Any]
                if let tablet {
                    guard let window = windows.first(where: { $0.windowID == tablet.windowID }) else {
                        throw CaptureFailure(message: "The tablet target does not belong to this Blender process")
                    }
                    guard AXIsProcessTrusted() else {
                        throw CaptureFailure(message: "Native tablet input requires existing Accessibility access for the KronOS helper")
                    }
                    let event = try tablet.makeEvent(frame: window.frame, pid: pid)
                    // The process is fixed at helper startup, and the selected window was checked against its SCK ownership.
                    event.postToPid(pid)
                    result = ["queued": true, "transport": "native-tablet", "nativeWindowId": Int(window.windowID)]
                } else if request["operation"] as? String == "windows" {
                    result = ["windows": windows.map { window -> [String: Any] in
                        ["id": Int(window.windowID), "title": window.title ?? "", "width": window.frame.width,
                         "height": window.frame.height, "onScreen": window.isOnScreen]
                    }]
                } else if request["operation"] as? String == "capture",
                          let number = request["windowId"] as? UInt32,
                          let window = windows.first(where: { $0.windowID == number }) {
                    let filter = SCContentFilter(desktopIndependentWindow: window)
                    let image: CGImage
                    if #available(macOS 26.0, *) {
                        let configuration = SCScreenshotConfiguration()
                        if let width = request["contentWidth"] as? Int, width > 0, width <= 32768 {
                            configuration.width = width
                            configuration.height = Int(ceil(window.frame.height * CGFloat(width) / window.frame.width))
                        }
                        configuration.showsCursor = false
                        configuration.ignoreShadows = true
                        configuration.ignoreClipping = true
                        configuration.includeChildWindows = true
                        let screenshot = try await SCScreenshotManager.captureScreenshot(contentFilter: filter, configuration: configuration)
                        guard let captured = screenshot.sdrImage else {
                            throw CaptureFailure(message: "Native window returned no SDR image")
                        }
                        image = captured
                    } else {
                        let configuration = SCStreamConfiguration()
                        configuration.width = max(1, Int(filter.contentRect.width * CGFloat(filter.pointPixelScale)))
                        configuration.height = max(1, Int(filter.contentRect.height * CGFloat(filter.pointPixelScale)))
                        configuration.showsCursor = false
                        configuration.ignoreShadowsSingleWindow = true
                        configuration.ignoreGlobalClipSingleWindow = true
                        image = try await SCScreenshotManager.captureImage(contentFilter: filter, configuration: configuration)
                    }
                    var output = image
                    if let crop = request["crop"] as? [String: Double],
                       let x = crop["x"], let y = crop["y"], let width = crop["width"], let height = crop["height"],
                       x >= 0, y >= 0, width > 0, height > 0,
                       x + width <= Double(image.width) + 2, y + height <= Double(image.height) + 2 {
                        let rectangle = CGRect(x: x, y: Double(image.height) - y - height, width: width, height: height)
                        guard let cropped = image.cropping(to: rectangle) else {
                            throw CaptureFailure(message: "Blender section crop is outside its native window")
                        }
                        output = cropped
                    } else if request["crop"] != nil {
                        throw CaptureFailure(message: "Invalid Blender section dimensions")
                    }
                    let representation = NSBitmapImageRep(cgImage: output)
                    guard let jpeg = representation.representation(using: .jpeg, properties: [.compressionFactor: 0.86]) else {
                        throw CaptureFailure(message: "Native window encoding failed")
                    }
                    result = ["dataUrl": "data:image/jpeg;base64," + jpeg.base64EncodedString(),
                              "width": output.width, "height": output.height, "capture": "native-window",
                              "transientPopups": true, "nativeWindowId": Int(window.windowID)]
                } else {
                    throw CaptureFailure(message: "The requested window does not belong to this Blender process")
                }
                try emit(["id": identity, "result": result])
            } catch {
                try? emit(["id": identity, "error": error.localizedDescription])
            }
        }
    }

    static func emit(_ value: [String: Any]) throws {
        let data = try JSONSerialization.data(withJSONObject: value, options: [.sortedKeys])
        FileHandle.standardOutput.write(data)
        FileHandle.standardOutput.write(Data([10]))
    }
}

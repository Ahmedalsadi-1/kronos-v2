import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { keyboardTokens, ShortcutKeyboard } from "./shortcut-keyboard";

it("highlights actual rebinding tokens including punctuation, arrows and modifiers", () => {
    const tokens = keyboardTokens(["ctrl+shift+left", "alt+,"]);
    expect([...tokens]).toEqual(["ctrl", "shift", "left", "alt", ","]);
    const html = renderToStaticMarkup(<ShortcutKeyboard combos={["alt+,"]} />);
    expect(html.match(/data-highlighted="true"/g)).toHaveLength(2);
    expect(html).toContain("Keyboard binding preview");
});

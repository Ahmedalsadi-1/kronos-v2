import type { CapacitorConfig } from "@capacitor/cli";
import { KeyboardResize, KeyboardStyle } from "@capacitor/keyboard";

const config: CapacitorConfig = {
    appId: "dev.kronterm.iphone",
    appName: "KronOS",
    webDir: "dist",
    server: {
        iosScheme: "kronterm",
    },
    ios: {
        contentInset: "never",
        backgroundColor: "#1c1c1e",
        preferredContentMode: "mobile",
    },
    plugins: {
        StatusBar: {
            style: "DARK",
            overlaysWebView: true,
        },
        Keyboard: {
            resize: KeyboardResize.Native,
            style: KeyboardStyle.Dark,
        },
    },
};

export { config as default };

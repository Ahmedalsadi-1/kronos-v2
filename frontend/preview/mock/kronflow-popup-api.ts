import { atom } from "jotai";

const Settings = {
    "window:frameenabled": true,
    "window:frameopacity": 65,
    "window:frameinset": 9,
    "window:frametransparency": true,
};
const SettingsAtoms = new Map<string, ReturnType<typeof atom>>();
export const atoms = { prefersReducedMotionAtom: atom(true) };
export function getSettingsKeyAtom(key: string) {
    if (!SettingsAtoms.has(key)) SettingsAtoms.set(key, atom(Settings[key]));
    return SettingsAtoms.get(key);
}
export function getApi() {
    return {
        getPlatform: () => "darwin",
        getSystemAppearance: () => ({
            colorScheme: "dark",
            contrast: "normal",
            reducedMotion: true,
            reducedTransparency: false,
        }),
        onSystemAppearanceChange: () => () => {},
    };
}

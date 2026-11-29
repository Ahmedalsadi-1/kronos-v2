// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0
(() => {
    window.applyKronosCanvasTitle = (document) => {
        const synchronize = () => {
            const title = document.title;
            const next = /^(?:pen\.dev|pen\.dev - Editor)$/.test(title)
                ? "KronOS Canvas"
                : title.replace(/ - pen\.dev(?: - Editor)?$/, " - KronOS Canvas");
            if (title !== next) document.title = next;
        };
        const observer = new document.defaultView.MutationObserver(synchronize);
        observer.observe(document.head, { subtree: true, childList: true, characterData: true });
        synchronize();
        return () => observer.disconnect();
    };
})();

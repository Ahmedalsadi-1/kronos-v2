// Copyright 2026, KronTerm.
// SPDX-License-Identifier: Apache-2.0

import { useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";

const Categories = [
    ["all", "All"],
    ["kronflow", "KronFlow"],
    ["kronrender", "KronRender"],
    ["workspace", "Workspace"],
    ["actions", "Actions"],
] as const;

export function WorkflowPickerNavigation({ container, query }: { container: HTMLElement; query: string }) {
    const [scope, setScope] = useState("all");
    const [target] = useState(() => document.createElement("div"));
    useLayoutEffect(() => {
        target.className = "kronterm-picker-navigation";
        container.prepend(target);
        return () => {
            target.remove();
            delete container.dataset.krontermPickerScope;
        };
    }, [container, target]);
    useLayoutEffect(() => {
        setScope("all");
    }, [query]);
    useLayoutEffect(() => {
        container.dataset.krontermPickerScope = scope;
        container.scrollTop = 0;
    }, [container, scope]);
    return createPortal(
        <nav aria-label="Picker categories">
            {Categories.map(([id, label]) => (
                <button key={id} type="button" aria-pressed={scope === id} onClick={() => setScope(id)}>
                    {label}
                </button>
            ))}
        </nav>,
        target
    );
}

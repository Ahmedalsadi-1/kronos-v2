const app = document.querySelector("#app");
const reveal = document.querySelector("#computer-reveal");
const toggle = document.querySelector("#toggle-mode");
const pauseButton = document.querySelector("#pause-session");
const status = document.querySelector("#session-status");
const actionCaption = document.querySelector("#action-caption");
const studyDescription = document.querySelector("#study-description");
const agent = document.querySelector("#agent");
let phase = "idle";
let previousPhase = "opening";
let expanded = false;
let timer;
let speed = 1;
let currentStep = 0;

const phases = {
    ready: { step: 0, status: "Ready", caption: "Send to start the computer demonstration." },
    opening: { step: 1, status: "Working", caption: "Opening Desktop in Finder", delay: 2400, next: "selecting" },
    selecting: { step: 2, status: "Working", caption: "Selecting the three screenshots", delay: 2700, next: "moving" },
    moving: { step: 3, status: "Working", caption: "Creating a Screenshots folder", delay: 2400, next: "complete" },
    complete: { step: 4, status: "Demo complete", caption: "Finished the demonstration. You are in control." },
};

function setExpanded(value) {
    expanded = value;
    app.dataset.mode = value ? "computer" : "chat";
    reveal.setAttribute("aria-hidden", String(!value));
    reveal.inert = !value;
    toggle.setAttribute("aria-pressed", String(value));
    document.querySelector("#mode-caption").textContent = value
        ? "Same conversation. Full computer access stays in this chat."
        : "Your conversation stays here. Your computer opens above it.";
    studyDescription.textContent = value
        ? "The computer expands inside the conversation. Canvas stays as it is."
        : "Click Full computer to see the transition.";
}

function setPhase(value) {
    clearTimeout(timer);
    phase = value;
    app.dataset.phase = value;
    document.querySelector("#completion-message").setAttribute("aria-hidden", String(value !== "complete"));
    const config = phases[value];
    currentStep = config?.step ?? currentStep;
    const label = config?.status ?? (value === "paused" ? "Paused" : "Stopped");
    status.replaceChildren();
    const dot = document.createElement("i");
    dot.className = "status-dot";
    status.append(dot, document.createTextNode(label));
    actionCaption.textContent =
        config?.caption ??
        (value === "paused" ? "Paused. Resume when you are ready." : "Session ended. Your conversation is still here.");
    document.querySelector("#activity-count").textContent = `${Math.min(3, Math.max(0, currentStep - 1))} / 3`;
    document.querySelector("#finder-footer").textContent =
        value === "complete" ? "1 folder · 3 screenshots inside" : "4 items";
    for (const item of document.querySelectorAll(".activity-list li")) {
        const index = Number(item.dataset.step);
        item.classList.toggle("active", index === currentStep && value !== "stopped");
        item.classList.toggle("done", index < currentStep);
        const indicator = item.querySelector(".step-indicator");
        if (index < currentStep) indicator.innerHTML = '<svg aria-hidden="true"><use href="#check"/></svg>';
        else indicator.textContent = String(index);
    }
    const paused = value === "paused";
    pauseButton.setAttribute(
        "aria-label",
        value === "ready" ? "Run demonstration" : paused ? "Resume demonstration" : "Pause demonstration"
    );
    pauseButton.querySelector("use").setAttribute("href", paused || value === "ready" ? "#play" : "#pause");
    pauseButton.querySelector("span").textContent = value === "ready" ? "Run demo" : paused ? "Resume" : "Pause";
    pauseButton.disabled = value === "complete" || value === "stopped";
    document.querySelector("#stop-session").disabled = value === "stopped";
    document.querySelector("#pause-copy").textContent =
        value === "stopped" ? "The demonstration has ended." : "The agent is paused.";
    document.querySelector("#intro").textContent =
        value === "complete"
            ? "The demonstration is finished. The result stays in the conversation."
            : value === "ready"
              ? "Your computer is ready here. Send a task when you want me to begin."
              : value === "stopped"
                ? "The session has stopped. We can continue chatting here."
                : "I’ll open Finder, select the screenshots, and move them into a folder.";
    if (config?.next) timer = setTimeout(() => setPhase(config.next), config.delay * speed);
    const cursor = document.querySelector("#demo-cursor");
    cursor.classList.remove("clicking");
    requestAnimationFrame(() => {
        if (phase === value && value !== "complete") cursor.classList.add("clicking");
    });
}

function startDemo() {
    clearTimeout(timer);
    currentStep = 0;
    app.dataset.phase = "idle";
    setExpanded(true);
    setPhase("opening");
}

function pauseOrResume() {
    if (phase === "ready") {
        startDemo();
        return;
    }
    if (phase === "complete" || phase === "stopped" || phase === "idle") return;
    if (phase === "paused") setPhase(previousPhase);
    else {
        previousPhase = phase;
        setPhase("paused");
    }
}

toggle.addEventListener("click", () => {
    if (!expanded) {
        if (phase === "idle" || phase === "stopped") {
            setExpanded(true);
            setPhase("ready");
        } else setExpanded(true);
    } else {
        if (phase !== "complete" && phase !== "stopped" && phase !== "paused") pauseOrResume();
        setExpanded(false);
    }
});
document.querySelector("#collapse-session").addEventListener("click", () => {
    if (phase !== "complete" && phase !== "stopped" && phase !== "paused") pauseOrResume();
    setExpanded(false);
    toggle.focus();
});
pauseButton.addEventListener("click", pauseOrResume);
document.querySelector("#resume-overlay").addEventListener("click", pauseOrResume);
document.querySelector("#stop-session").addEventListener("click", () => setPhase("stopped"));
document.querySelector("#replay-demo").addEventListener("click", () => {
    clearTimeout(timer);
    setExpanded(false);
    app.dataset.phase = "idle";
    phase = "idle";
    timer = setTimeout(startDemo, 650 * speed);
});
document.querySelector("#speed").addEventListener("change", (event) => {
    speed = Number(event.target.value);
    app.style.setProperty("--motion", speed);
    if (phases[phase]?.next) setPhase(phase);
});
agent.addEventListener("change", () => {
    const name = agent.value;
    document.querySelector("#speaker").textContent = name;
    document.querySelector("#cursor-agent").textContent = name;
    const engine = document.querySelector("#engine-label");
    engine.replaceChildren(document.createTextNode(`Controlled by ${name}`));
    const subtitle = document.createElement("small");
    subtitle.textContent = name === "Local Jev" ? "Local decisions & local grounding" : "Local grounding & actions";
    engine.append(subtitle);
});
document.querySelector("#composer").addEventListener("submit", (event) => {
    event.preventDefault();
    const text = document.querySelector("#message").value.trim();
    if (text) document.querySelector(".user-message").textContent = text;
    document.querySelector("#message").value = "";
    startDemo();
});
document.querySelector("#message").addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        document.querySelector("#composer").requestSubmit();
    }
});
document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && expanded) pauseOrResume();
});
document.querySelector("#toggle-notes").addEventListener("click", (event) => {
    const notes = document.querySelector("#design-notes");
    notes.hidden = !notes.hidden;
    event.currentTarget.setAttribute("aria-expanded", String(!notes.hidden));
});

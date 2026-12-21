
(function () {
  "use strict";

  const STATE_LABELS = {
    idle: "AURA Ready",
    listening: "Listening…",
    thinking: "Thinking…",
    speaking: "Speaking",
    offline: "Offline",
    error: "Connection issue",
  };

  const VALID_STATES = Object.keys(STATE_LABELS);
  const IDLE_HIDE_MS = 25000;

  let currentState = navigator.onLine === false ? "offline" : "idle";
  let idleTimer = null;
  let pillEl = null;
  let labelEl = null;
  let glowEl = null;

  function ensureElements() {
    if (!document.body) return false;

    if (!glowEl) {
      glowEl = document.querySelector(".aura-state-glow");
      if (!glowEl) {
        glowEl = document.createElement("div");
        glowEl.className = "aura-state-glow";
        glowEl.setAttribute("aria-hidden", "true");
        document.body.appendChild(glowEl);
      }
    }

    if (!pillEl) {
      pillEl = document.querySelector(".aura-status-pill");
      if (!pillEl) {
        pillEl = document.createElement("div");
        pillEl.className = "aura-status-pill";
        pillEl.setAttribute("role", "status");
        pillEl.setAttribute("aria-live", "polite");
        pillEl.setAttribute("data-state", currentState);

        const dot = document.createElement("span");
        dot.className = "aura-status-dot";
        dot.setAttribute("aria-hidden", "true");

        labelEl = document.createElement("span");
        labelEl.className = "aura-status-label";
        labelEl.textContent = STATE_LABELS[currentState];

        const bars = document.createElement("span");
        bars.className = "aura-status-bars";
        bars.setAttribute("aria-hidden", "true");
        bars.innerHTML = "<span></span><span></span><span></span>";

        pillEl.appendChild(dot);
        pillEl.appendChild(labelEl);
        pillEl.appendChild(bars);
        pillEl.addEventListener("click", wake);
        document.body.appendChild(pillEl);
      } else {
        labelEl = pillEl.querySelector(".aura-status-label");
      }
    }

    return true;
  }

  function clearIdleTimer() {
    if (idleTimer !== null) {
      clearTimeout(idleTimer);
      idleTimer = null;
    }
  }

  function isBusyState(state) {
    return (
      state === "listening" ||
      state === "thinking" ||
      state === "speaking" ||
      state === "error"
    );
  }

  function isTyping() {
    const active = document.activeElement;
    if (!active) return false;
    const tag = (active.tagName || "").toLowerCase();
    return tag === "input" || tag === "textarea" || active.isContentEditable;
  }

  function scheduleIdleHide() {
    clearIdleTimer();
    if (isBusyState(currentState) || isTyping()) return;
    idleTimer = setTimeout(function () {
      if (!isBusyState(currentState) && !isTyping() && document.body) {
        document.body.classList.add("aura-hud-idle");
      }
    }, IDLE_HIDE_MS);
  }

  function wake() {
    if (!document.body) return;
    document.body.classList.remove("aura-hud-idle");
    scheduleIdleHide();
  }

  function hide() {
    if (!document.body || isBusyState(currentState) || isTyping()) return;
    clearIdleTimer();
    document.body.classList.add("aura-hud-idle");
  }

  function setState(state, customLabel) {
    const next = VALID_STATES.includes(state) ? state : "idle";
    currentState = next;

    if (ensureElements()) {
      document.body.setAttribute("data-aura-state", next);
      pillEl.setAttribute("data-state", next);
      if (labelEl) {
        labelEl.textContent = customLabel || STATE_LABELS[next];
      }
    }

    if (isBusyState(next) || next === "offline") {
      wake();
    } else {
      scheduleIdleHide();
    }

    return next;
  }

  function getState() {
    return currentState;
  }

  function init() {
    if (!ensureElements()) return;

    setState(navigator.onLine === false ? "offline" : currentState);

    window.addEventListener("online", function () {
      if (currentState === "offline") {
        setState("idle", "Back online");
        setTimeout(function () {
          if (currentState === "idle") setState("idle");
        }, 2000);
      }
    });

    window.addEventListener("offline", function () {
      setState("offline");
    });

    ["pointerdown", "touchstart", "keydown", "focusin"].forEach(function (evt) {
      document.addEventListener(evt, wake, { passive: true });
    });

    scheduleIdleHide();
  }

  window.AuraHUD = {
    setState: setState,
    getState: getState,
    wake: wake,
    hide: hide,
    init: init,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

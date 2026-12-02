export function setup(ctx) {
  // 잠글 캐릭터 이름을 쉼표로 구분해 입력 (한 글자도 가능)
  const LOCKED_CHARACTERS = ["ㅁ", "ㄱ"];
  const PASSCODE = "8514";

  // 잠금 해제된 캐릭터와 당시 URL을 함께 기록하여 불필요한 재잠금 방지
  const unlockedSessions = new Map();
  let currentDetectedLockedChar = null;
  let enteredPin = "";

  function getCurrentRouteKey() {
    return window.location.pathname + window.location.hash;
  }

  function updatePinDisplay(overlay) {
    const inputEl = overlay.querySelector("#spindle-lock-pin-input");
    if (inputEl) {
      inputEl.value = enteredPin;
    }
  }

  function showLockOverlay(charName) {
    let overlay = document.getElementById("spindle-char-lock-overlay");
    if (overlay) {
      const titleEl = overlay.querySelector("#spindle-lock-target-name");
      if (titleEl && titleEl.textContent !== charName) {
        titleEl.textContent = charName;
      }
      if (overlay.style.display !== "flex") {
        overlay.style.display = "flex";
      }
      return;
    }

    overlay = document.createElement("div");
    overlay.id = "spindle-char-lock-overlay";
    overlay.setAttribute(
      "style",
      [
        "position: fixed !important",
        "inset: 0 !important",
        "width: 100vw !important",
        "height: 100vh !important",
        "background-color: rgba(15, 14, 20, 0.97) !important",
        "backdrop-filter: blur(24px) !important",
        "-webkit-backdrop-filter: blur(24px) !important",
        "z-index: 2147483647 !important",
        "display: flex !important",
        "flex-direction: column !important",
        "align-items: center !important",
        "justify-content: center !important",
        "font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important",
        "color: #f3f4f6 !important",
        "padding: 20px !important",
        "box-sizing: border-box !important",
        "user-select: none !important",
        "pointer-events: auto !important",
        "touch-action: manipulation !important"
      ].join(";")
    );

    overlay.innerHTML = `
      <div id="spindle-lock-card" style="
        width: 100%;
        max-width: 310px;
        background: #1c1b24;
        border: 1px solid rgba(168, 85, 247, 0.35);
        border-radius: 18px;
        padding: 24px 20px 18px;
        box-shadow: 0 20px 45px rgba(0, 0, 0, 0.75);
        text-align: center;
        pointer-events: auto !important;
      ">
        <div style="
          width: 44px;
          height: 44px;
          margin: 0 auto 10px;
          border-radius: 50%;
          background: rgba(168, 85, 247, 0.15);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 20px;
        ">🔒</div>

        <div id="spindle-lock-target-name" style="
          font-size: 18px;
          font-weight: 700;
          color: #ffffff;
          margin-bottom: 4px;
        ">${charName}</div>

        <div style="
          font-size: 13px;
          color: #9ca3af;
          margin-bottom: 14px;
          line-height: 1.4;
        ">비밀번호 4자리를 입력하세요</div>

        <input
          id="spindle-lock-pin-input"
          type="password"
          readonly
          placeholder="••••"
          style="
            width: 100%;
            box-sizing: border-box;
            background: #121118;
            border: 1px solid #374151;
            border-radius: 10px;
            padding: 10px 14px;
            font-size: 24px;
            letter-spacing: 10px;
            text-align: center;
            color: #ffffff;
            outline: none;
            margin-bottom: 6px;
            pointer-events: none;
          "
        />

        <div id="spindle-lock-error" style="
          min-height: 18px;
          font-size: 12px;
          color: #f87171;
          margin-bottom: 10px;
        "></div>

        <div id="spindle-lock-keypad" style="
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 8px;
          margin-bottom: 12px;
          pointer-events: auto !important;
        ">
          ${["1", "2", "3", "4", "5", "6", "7", "8", "9", "초기화", "0", "⌫"]
            .map(
              (key) => `
            <button type="button" data-key="${key}" style="
              padding: 14px 0;
              border-radius: 10px;
              border: 1px solid #333042;
              background: #262433;
              color: #ffffff;
              font-size: ${key === "초기화" ? "13px" : "18px"};
              font-weight: 600;
              cursor: pointer;
              pointer-events: auto !important;
              touch-action: manipulation;
              -webkit-tap-highlight-color: rgba(139, 92, 246, 0.35);
            ">${key}</button>
          `
            )
            .join("")}
        </div>

        <div style="display: flex; gap: 8px; margin-bottom: 8px;">
          <button id="spindle-lock-back-btn" type="button" style="
            flex: 1;
            padding: 11px 0;
            border-radius: 10px;
            border: 1px solid #374151;
            background: transparent;
            color: #d1d5db;
            font-size: 14px;
            font-weight: 600;
            cursor: pointer;
            pointer-events: auto !important;
          ">뒤로</button>

          <button id="spindle-lock-submit-btn" type="button" style="
            flex: 1.4;
            padding: 11px 0;
            border-radius: 10px;
            border: none;
            background: #8b5cf6;
            color: #ffffff;
            font-size: 14px;
            font-weight: 600;
            cursor: pointer;
            pointer-events: auto !important;
          ">잠금 해제</button>
        </div>

        <div style="font-size: 10px; color: #4b5563;">PIN Lock v3</div>
      </div>
    `;

    document.documentElement.appendChild(overlay);

    const inputEl = overlay.querySelector("#spindle-lock-pin-input");
    const errorEl = overlay.querySelector("#spindle-lock-error");
    const submitBtn = overlay.querySelector("#spindle-lock-submit-btn");
    const backBtn = overlay.querySelector("#spindle-lock-back-btn");
    const keypadEl = overlay.querySelector("#spindle-lock-keypad");

    const verifyPin = () => {
      if (enteredPin === PASSCODE) {
        if (currentDetectedLockedChar) {
          unlockedSessions.set(currentDetectedLockedChar, getCurrentRouteKey());
        }
        enteredPin = "";
        inputEl.value = "";
        errorEl.textContent = "";
        inputEl.style.borderColor = "#374151";
        overlay.style.display = "none";
      } else {
        errorEl.textContent = "비밀번호가 일치하지 않습니다.";
        enteredPin = "";
        inputEl.value = "";
        inputEl.style.borderColor = "#ef4444";
      }
    };

    const handleKeyPress = (key) => {
      inputEl.style.borderColor = "#374151";
      errorEl.textContent = "";

      if (key === "초기화") {
        enteredPin = "";
      } else if (key === "⌫") {
        enteredPin = enteredPin.slice(0, -1);
      } else if (enteredPin.length < 8) {
        enteredPin += key;
      }

      updatePinDisplay(overlay);

      if (enteredPin.length === PASSCODE.length) {
        setTimeout(verifyPin, 60);
      }
    };

    keypadEl.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const btn = e.target.closest("button[data-key]");
      if (btn) {
        handleKeyPress(btn.getAttribute("data-key"));
      }
    });

    submitBtn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      verifyPin();
    });

    backBtn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      enteredPin = "";
      inputEl.value = "";
      errorEl.textContent = "";
      if (window.history.length > 1) {
        window.history.back();
      }
      const navBack = document.querySelector(
        'button[aria-label*="Back" i], button[aria-label*="뒤로" i], a[href="/"], [data-testid="back-button"]'
      );
      if (navBack) navBack.click();
    });
  }

  function hideLockOverlay() {
    const overlay = document.getElementById("spindle-char-lock-overlay");
    if (overlay && overlay.style.display !== "none") {
      overlay.style.display = "none";
      enteredPin = "";
      const inputEl = overlay.querySelector("#spindle-lock-pin-input");
      const errorEl = overlay.querySelector("#spindle-lock-error");
      if (inputEl) inputEl.value = "";
      if (errorEl) errorEl.textContent = "";
    }
  }

  function detectActiveLockedCharacter() {
    // 헤더 내 리프(자식 없는) 텍스트 노드만 정확히 검사하여 오탐 방지
    const headerCandidates = document.querySelectorAll(
      "header h1, header h2, header h3, header span, header div, [class*='header' i] [class*='name' i], [class*='title' i]"
    );

    for (const el of headerCandidates) {
      if (el.closest("#spindle-char-lock-overlay")) continue;
      if (el.closest("textarea, input, button, [class*='message' i], [class*='chat-log' i]")) continue;
      if (el.children.length > 0) continue;

      const text = (el.textContent || "").trim();
      if (!text) continue;

      for (const target of LOCKED_CHARACTERS) {
        if (text === target) {
          return target;
        }
      }
    }

    return null;
  }

  function evaluateLockState() {
    const detected = detectActiveLockedCharacter();
    const currentRoute = getCurrentRouteKey();

    // 다른 라우트(목록이나 다른 캐릭터)로 이동했을 때만 기존 잠금 해제 기록 정리
    for (const [charName, savedRoute] of unlockedSessions.entries()) {
      if (savedRoute !== currentRoute) {
        unlockedSessions.delete(charName);
      }
    }

    if (!detected) {
      currentDetectedLockedChar = null;
      hideLockOverlay();
      return;
    }

    currentDetectedLockedChar = detected;

    if (unlockedSessions.get(detected) === currentRoute) {
      hideLockOverlay();
    } else {
      showLockOverlay(detected);
    }
  }

  let debounceTimer = null;
  const observer = new MutationObserver(() => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(evaluateLockState, 150);
  });

  evaluateLockState();
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true
  });
  window.addEventListener("popstate", evaluateLockState);
  window.addEventListener("hashchange", evaluateLockState);
}

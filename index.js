export function setup(ctx) {
  const LOCKED_CHARACTERS = ["ㅁ", "ㄱ"];
  const PASSCODE = "8514";

  let unlockedCharacter = null;
  let currentDetectedLockedChar = null;
  let enteredPin = "";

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
      if (titleEl) titleEl.textContent = charName;
      overlay.style.display = "flex";
      return;
    }

    overlay = document.createElement("div");
    overlay.id = "spindle-char-lock-overlay";
    Object.assign(overlay.style, {
      position: "fixed",
      inset: "0",
      width: "100vw",
      height: "100vh",
      backgroundColor: "rgba(15, 14, 20, 0.96)",
      backdropFilter: "blur(24px)",
      WebkitBackdropFilter: "blur(24px)",
      zIndex: "2147483647",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      color: "#f3f4f6",
      padding: "20px",
      boxSizing: "border-box",
      wordBreak: "keep-all",
      userSelect: "none",
      pointerEvents: "auto"
    });

    overlay.innerHTML = `
      <div id="spindle-lock-card" style="
        width: 100%;
        max-width: 310px;
        background: #1c1b24;
        border: 1px solid rgba(168, 85, 247, 0.3);
        border-radius: 18px;
        padding: 24px 20px;
        box-shadow: 0 20px 45px rgba(0, 0, 0, 0.7);
        text-align: center;
        pointer-events: auto;
      ">
        <div style="
          width: 44px;
          height: 44px;
          margin: 0 auto 12px;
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
          margin-bottom: 16px;
          line-height: 1.4;
        ">채팅방에 입장하려면 비밀번호를 입력하세요.</div>

        <input
          id="spindle-lock-pin-input"
          type="password"
          inputmode="numeric"
          maxlength="8"
          placeholder="••••"
          autocomplete="off"
          style="
            width: 100%;
            box-sizing: border-box;
            background: #121118;
            border: 1px solid #374151;
            border-radius: 10px;
            padding: 10px 14px;
            font-size: 22px;
            letter-spacing: 8px;
            text-align: center;
            color: #ffffff;
            outline: none;
            margin-bottom: 8px;
            pointer-events: auto;
          "
        />

        <div id="spindle-lock-error" style="
          min-height: 18px;
          font-size: 12px;
          color: #f87171;
          margin-bottom: 12px;
        "></div>

        <div id="spindle-lock-keypad" style="
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 8px;
          margin-bottom: 12px;
        ">
          ${["1", "2", "3", "4", "5", "6", "7", "8", "9", "초기화", "0", "⌫"]
            .map(
              (key) => `
            <button type="button" data-key="${key}" style="
              padding: 12px 0;
              border-radius: 10px;
              border: 1px solid #2e2c3a;
              background: #252330;
              color: #f3f4f6;
              font-size: ${key === "초기화" ? "13px" : "17px"};
              font-weight: 600;
              cursor: pointer;
              touch-action: manipulation;
            ">${key}</button>
          `
            )
            .join("")}
        </div>

        <div style="display: flex; gap: 8px;">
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
          ">잠금 해제</button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    const inputEl = overlay.querySelector("#spindle-lock-pin-input");
    const errorEl = overlay.querySelector("#spindle-lock-error");
    const submitBtn = overlay.querySelector("#spindle-lock-submit-btn");
    const backBtn = overlay.querySelector("#spindle-lock-back-btn");
    const keypadEl = overlay.querySelector("#spindle-lock-keypad");

    // 루미버스 UI의 포커스 트랩/이벤트 가로채기 차단
    ["focusin", "pointerdown", "mousedown", "touchstart", "keydown", "keyup"].forEach((evt) => {
      overlay.addEventListener(evt, (e) => {
        e.stopPropagation();
      });
    });

    const verifyPin = () => {
      const currentVal = (inputEl.value || enteredPin).trim();
      if (currentVal === PASSCODE) {
        unlockedCharacter = currentDetectedLockedChar;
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

    // 화면 터치 키패드 처리
    keypadEl.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-key]");
      if (!btn) return;
      const key = btn.getAttribute("data-key");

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
        verifyPin();
      }
    });

    submitBtn.addEventListener("click", verifyPin);

    inputEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        verifyPin();
      } else {
        inputEl.style.borderColor = "#374151";
        errorEl.textContent = "";
      }
    });

    inputEl.addEventListener("input", () => {
      enteredPin = inputEl.value;
      if (enteredPin.length === PASSCODE.length) {
        verifyPin();
      }
    });

    backBtn.addEventListener("click", () => {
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

    setTimeout(() => {
      try {
        inputEl.focus({ preventScroll: true });
      } catch (_) {}
    }, 80);
  }

  function hideLockOverlay() {
    const overlay = document.getElementById("spindle-char-lock-overlay");
    if (overlay) {
      overlay.style.display = "none";
      enteredPin = "";
      const inputEl = overlay.querySelector("#spindle-lock-pin-input");
      const errorEl = overlay.querySelector("#spindle-lock-error");
      if (inputEl) inputEl.value = "";
      if (errorEl) errorEl.textContent = "";
    }
  }

  function detectActiveLockedCharacter() {
    const headerCandidates = document.querySelectorAll(
      "header h1, header h2, header h3, header span, header div, [class*='header' i] [class*='name' i], [class*='title' i]"
    );

    for (const el of headerCandidates) {
      if (el.closest("#spindle-char-lock-overlay")) continue;
      if (el.closest("textarea, input, [class*='message' i], [class*='chat-log' i]")) continue;

      const text = (el.textContent || "").trim();
      if (!text || text.length > 30) continue;

      for (const target of LOCKED_CHARACTERS) {
        if (text === target) {
          return target;
        }
      }
    }

    const pageTitle = document.title || "";
    for (const target of LOCKED_CHARACTERS) {
      if (pageTitle.includes(target)) {
        return target;
      }
    }

    return null;
  }

  function evaluateLockState() {
    const detected = detectActiveLockedCharacter();

    if (!detected) {
      currentDetectedLockedChar = null;
      unlockedCharacter = null;
      hideLockOverlay();
      return;
    }

    currentDetectedLockedChar = detected;

    if (unlockedCharacter === detected) {
      hideLockOverlay();
    } else {
      showLockOverlay(detected);
    }
  }

  let debounceTimer = null;
  const observer = new MutationObserver(() => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(evaluateLockState, 120);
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

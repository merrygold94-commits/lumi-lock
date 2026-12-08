export function setup(ctx) {
  if (typeof window.__spindleCharLockCleanup === "function") {
    try {
      window.__spindleCharLockCleanup();
    } catch (_) {}
  }

  const LOCKED_CHARACTERS = ["1번", "2번"];
  const PASSCODE = "8514";

  let unlockedCharacter = null;
  let currentDetectedLockedChar = null;
  let missingSince = 0;

  function showLockOverlay(charName) {
    let overlay = document.getElementById("spindle-char-lock-overlay");
    if (overlay) {
      const titleEl = overlay.querySelector("#spindle-lock-target-name");
      if (titleEl) titleEl.textContent = charName;
      overlay.style.display = "flex";
      const inputEl = overlay.querySelector("#spindle-lock-pin-input");
      if (inputEl && document.activeElement !== inputEl) {
        setTimeout(() => inputEl.focus(), 50);
      }
      return;
    }

    overlay = document.createElement("div");
    overlay.id = "spindle-char-lock-overlay";
    Object.assign(overlay.style, {
      position: "fixed",
      inset: "0",
      width: "100vw",
      height: "100vh",
      backgroundColor: "rgba(15, 14, 20, 0.97)",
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
      userSelect: "none"
    });

    overlay.innerHTML = `
      <div style="
        width: 100%;
        max-width: 320px;
        background: #1c1b24;
        border: 1px solid rgba(168, 85, 247, 0.25);
        border-radius: 18px;
        padding: 28px 22px;
        box-shadow: 0 20px 45px rgba(0, 0, 0, 0.65);
        text-align: center;
      ">
        <div style="
          width: 48px;
          height: 48px;
          margin: 0 auto 14px;
          border-radius: 50%;
          background: rgba(168, 85, 247, 0.15);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 22px;
        ">🔒</div>

        <div id="spindle-lock-target-name" style="
          font-size: 18px;
          font-weight: 700;
          color: #ffffff;
          margin-bottom: 6px;
        ">${charName}</div>

        <div style="
          font-size: 13px;
          color: #9ca3af;
          margin-bottom: 20px;
          line-height: 1.4;
        ">채팅방 목록을 보려면 비밀번호를 입력하세요.</div>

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
            padding: 12px 14px;
            font-size: 20px;
            letter-spacing: 6px;
            text-align: center;
            color: #ffffff;
            outline: none;
            margin-bottom: 10px;
          "
        />

        <div id="spindle-lock-error" style="
          min-height: 18px;
          font-size: 12px;
          color: #f87171;
          margin-bottom: 14px;
        "></div>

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

    const verifyPin = () => {
      if (inputEl.value.trim() === PASSCODE) {
        unlockedCharacter = currentDetectedLockedChar;
        missingSince = 0;
        inputEl.value = "";
        errorEl.textContent = "";
        overlay.style.display = "none";
      } else {
        errorEl.textContent = "비밀번호가 일치하지 않습니다.";
        inputEl.value = "";
        inputEl.style.borderColor = "#ef4444";
        inputEl.focus();
      }
    };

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
      if (inputEl.value.length === PASSCODE.length) {
        verifyPin();
      }
    });

    backBtn.addEventListener("click", () => {
      inputEl.value = "";
      errorEl.textContent = "";
      currentDetectedLockedChar = null;
      unlockedCharacter = null;
      missingSince = 0;
      hideLockOverlay();

      const dialogs = Array.from(document.querySelectorAll("[role='dialog'], [aria-modal='true']")).filter(
        (d) => !d.closest("#spindle-char-lock-overlay")
      );
      if (dialogs.length > 0) {
        const topDialog = dialogs[dialogs.length - 1];
        const closeBtn = Array.from(topDialog.querySelectorAll("button")).find((btn) => {
          const t = (btn.textContent || "").trim();
          const aria = (btn.getAttribute("aria-label") || "").toLowerCase();
          return t === "✕" || t === "×" || aria.includes("close") || aria.includes("닫기") || btn.querySelector("svg");
        });
        if (closeBtn) {
          closeBtn.click();
          return;
        }
      }

      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true }));

      const navBack = document.querySelector(
        'header button, nav button, button[aria-label*="Back" i], button[aria-label*="뒤로" i], [data-testid="back-button"]'
      );
      if (navBack && !navBack.closest("#spindle-char-lock-overlay")) {
        navBack.click();
      }
    });

    setTimeout(() => inputEl.focus(), 50);
  }

  function hideLockOverlay() {
    const overlay = document.getElementById("spindle-char-lock-overlay");
    if (overlay) {
      overlay.style.display = "none";
      const inputEl = overlay.querySelector("#spindle-lock-pin-input");
      const errorEl = overlay.querySelector("#spindle-lock-error");
      if (inputEl) inputEl.value = "";
      if (errorEl) errorEl.textContent = "";
    }
  }

  function isInsideHomeGrid() {
    return Boolean(document.querySelector('input[placeholder*="최근 채팅 검색"]'));
  }

  function detectActiveLockedCharacter() {
    const allTexts = document.querySelectorAll("h1, h2, h3, h4, span, div, p");

    // 1순위: "채팅 이어하기 · 2번" 형태의 채팅방 목록 팝업 제목 감지
    for (const el of allTexts) {
      if (el.closest("#spindle-char-lock-overlay")) continue;
      if (el.children.length > 0) continue;

      const text = (el.textContent || "").trim();
      if (!text || text.length > 40) continue;

      const resumeMatch = text.match(/^채팅\s*이어하기\s*[·•\-:|]\s*(.+)$/);
      if (resumeMatch) {
        const r = el.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) continue;
        const extractedName = resumeMatch[1].trim();
        if (LOCKED_CHARACTERS.includes(extractedName)) {
          return extractedName;
        }
      }
    }

    // 홈 화면("최근 채팅 검색" 입력창만 있고 팝업은 없는 상태)
    if (isInsideHomeGrid()) {
      return null;
    }

    // 2순위: 채팅방 내부 상단 헤더의 단독 캐릭터 이름 감지
    const headerCandidates = document.querySelectorAll(
      "header h1, header h2, header h3, header span, header div, nav span, nav div"
    );
    for (const el of headerCandidates) {
      if (el.closest("#spindle-char-lock-overlay")) continue;
      if (el.children.length > 0) continue;

      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0 || r.top > 60) continue;

      const text = (el.textContent || "").trim();
      if (LOCKED_CHARACTERS.includes(text)) {
        return text;
      }
    }

    // 3순위: 페이지 타이틀 감지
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
      // 화면 전환/리렌더링 순간(1.2초 이내)에는 잠금 해제 상태를 초기화하지 않고 유지
      if (!missingSince) {
        missingSince = Date.now();
      } else if (Date.now() - missingSince > 1200) {
        currentDetectedLockedChar = null;
        unlockedCharacter = null;
      }
      hideLockOverlay();
      return;
    }

    missingSince = 0;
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
    debounceTimer = setTimeout(evaluateLockState, 40);
  });

  const guardTimer = setInterval(evaluateLockState, 350);

  evaluateLockState();
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true
  });
  window.addEventListener("popstate", evaluateLockState);
  window.addEventListener("hashchange", evaluateLockState);

  window.__spindleCharLockCleanup = () => {
    clearTimeout(debounceTimer);
    clearInterval(guardTimer);
    observer.disconnect();
    window.removeEventListener("popstate", evaluateLockState);
    window.removeEventListener("hashchange", evaluateLockState);
    document.getElementById("spindle-char-lock-overlay")?.remove();
  };
}

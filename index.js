(function () {
  "use strict";

  // ==========================================
  // [설정 영역] 잠글 캐릭터 이름과 PIN 번호
  // ==========================================
  const LOCKED_CHARACTERS = ["밀크"]; // 여러 명 잠글 경우 ["밀크", "다른캐릭터"] 형태로 추가
  const PASSCODE = "8514";

  // 현재 세션에서 잠금 해제된 캐릭터 기록 (다른 캐릭터로 나갔다 돌아오면 초기화됨)
  let unlockedCharacter = null;
  let currentDetectedLockedChar = null;

  // 오버레이 DOM 생성 및 표시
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
      backgroundColor: "rgba(15, 14, 20, 0.94)",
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

    // 모바일에서 숫자 4자리 입력 즉시 자동 확인
    inputEl.addEventListener("input", () => {
      if (inputEl.value.length === PASSCODE.length) {
        verifyPin();
      }
    });

    // 뒤로 버튼 클릭 시 메인/목록으로 이동 시도
    backBtn.addEventListener("click", () => {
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

  // 현재 활성 채팅방의 캐릭터 이름 감지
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

  function init() {
    evaluateLockState();
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true
    });
    window.addEventListener("popstate", evaluateLockState);
    window.addEventListener("hashchange", evaluateLockState);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
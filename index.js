export function setup(ctx) {
  const LOCKED_CHARACTERS = ["1번", "2번"];
  const PASSCODE = "8514";

  let unlockedCharacter = null;
  let currentDetectedLockedChar = null;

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
      hideLockOverlay();

      // 1) 열려 있는 모달/시트의 닫기 버튼(✕) 또는 백드롭 클릭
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

      // 2) Escape 키로 모달/시트 닫기
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true }));

      // 3) 채팅방 내부라면 상단 좌측 뒤로가기 버튼 클릭 (앱 연결화면 이탈 방지를 위해 history.back 사용 안 함)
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

  // 홈 화면의 캐릭터 그리드 카드인지 판별 (홈 그리드 카드는 무시)
  function isHomeGridCard(el) {
    // 홈 화면에는 상단에 "Lumiverse" 로고와 "최근 채팅 검색" 입력창이 보임
    const hasSearchInput = Boolean(document.querySelector('input[placeholder*="최근 채팅 검색"]'));
    if (!hasSearchInput) return false;
    // 모달/드로어/다이얼로그([role="dialog"], fixed 오버레이) 안이 아니면 홈 그리드 카드임
    if (el.closest("[role='dialog'], [aria-modal='true']")) return false;
    let cur = el;
    while (cur && cur !== document.body) {
      const style = window.getComputedStyle(cur);
      if (style.position === "fixed" && parseInt(style.zIndex || "0", 10) >= 10) {
        return false; // 띄워진 팝업/시트 내부
      }
      cur = cur.parentElement;
    }
    return true;
  }

  function detectActiveLockedCharacter() {
    // 1. 캐릭터 클릭 시 띄워지는 채팅방 목록 모달/시트/팝업 내부 감지
    const allTexts = document.querySelectorAll("h1, h2, h3, h4, span, div, p");
    for (const el of allTexts) {
      if (el.closest("#spindle-char-lock-overlay")) continue;
      if (el.closest("textarea, input, [class*='message' i], [class*='chat-log' i]")) continue;
      if (el.children.length > 0) continue;

      const text = (el.textContent || "").trim();
      if (!text || text.length > 30) continue;
      if (!LOCKED_CHARACTERS.includes(text)) continue;

      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) continue;

      // 홈 그리드 카드의 이름표는 제외하고, 열린 팝업/시트 또는 채팅방 헤더의 이름만 감지
      if (!isHomeGridCard(el)) {
        return text;
      }
    }

    // 2. 페이지 타이틀 감지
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
    debounceTimer = setTimeout(evaluateLockState, 40);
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

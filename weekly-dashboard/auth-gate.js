(function () {
  "use strict";
  const STORAGE_KEY = "pb_dash_vault_pass_v1";
  const TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
  const currentScript = document.currentScript;
  const MODE = (currentScript && currentScript.getAttribute("data-mode")) || "main";
  const BUILD_TS = "1798680989495";

  const MAIN_DATA_FILES = [
    "data/weekly-data.enc.json",
    "data/full-details.enc.json",
    "data/game-images.enc.json",
    "data/game-links.enc.json",
    "data/growth-lab.enc.json",
    "data/classic-hits.enc.json",
    "data/archive/index.enc.json"
  ];
  const MAIN_APP_SCRIPTS = ["app.js", "growth-lab-ui.js"];
  const DISCORD_DATA_FILES = ["data/discord-activities.enc.json"];

  let activePassphrase = null;

  function b64ToBytes(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  async function decryptPayload(encObj, passphrase) {
    const enc = new TextEncoder();
    const baseKey = await crypto.subtle.importKey(
      "raw",
      enc.encode(passphrase),
      "PBKDF2",
      false,
      ["deriveKey"]
    );
    const aesKey = await crypto.subtle.deriveKey(
      {
        name: "PBKDF2",
        salt: b64ToBytes(encObj.salt),
        iterations: encObj.iter || 120000,
        hash: "SHA-256"
      },
      baseKey,
      { name: "AES-GCM", length: 256 },
      false,
      ["decrypt"]
    );
    const plainBuf = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: b64ToBytes(encObj.iv) },
      aesKey,
      b64ToBytes(encObj.ct)
    );
    return new TextDecoder().decode(plainBuf);
  }

  async function fetchAndDecrypt(url, passphrase) {
    const res = await fetch(url + "?v=" + BUILD_TS, { cache: "no-store" });
    if (!res.ok) throw new Error("HTTP " + res.status + " (" + url + ")");
    const encObj = await res.json();
    return await decryptPayload(encObj, passphrase);
  }

  function loadPlainScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src + "?v=" + BUILD_TS;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error("加载脚本失败: " + src));
      document.body.appendChild(s);
    });
  }

  // Expose archive decryptor for app.js week switcher
  window.DECRYPT_ARCHIVE_SCRIPT = async function (fileUrl) {
    if (!activePassphrase) throw new Error("未解锁，请刷新页面输入口令");
    const encUrl = fileUrl.replace(/\.js(\?.*)?$/i, ".enc.json");
    const code = await fetchAndDecrypt(encUrl, activePassphrase);
    (0, eval)(code);
  };

  window.LOCK_DASHBOARD = function () {
    try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
    location.reload();
  };

  function getSavedPassphrase() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const obj = JSON.parse(raw);
      if (!obj || !obj.p || Date.now() > (obj.exp || 0)) {
        localStorage.removeItem(STORAGE_KEY);
        return null;
      }
      return obj.p;
    } catch (_) {
      return null;
    }
  }

  function savePassphrase(pass) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ p: pass, exp: Date.now() + TTL_MS }));
    } catch (_) {}
  }

  function injectLockButton() {
    const footer = document.querySelector(".sidebar-footer") || document.querySelector(".header-actions");
    if (!footer || document.getElementById("vaultLockBtn")) return;
    const btn = document.createElement("button");
    btn.id = "vaultLockBtn";
    btn.type = "button";
    btn.textContent = "🔒 锁定退出";
    btn.style.cssText = "margin-top:8px;width:100%;padding:6px 10px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:#475569;font-size:12px;font-weight:600;cursor:pointer;";
    btn.onclick = window.LOCK_DASHBOARD;
    footer.appendChild(btn);
  }

  function createOverlay() {
    const ov = document.createElement("div");
    ov.id = "vaultAuthOverlay";
    ov.style.cssText = [
      "position:fixed;inset:0;z-index:999999;",
      "background:linear-gradient(135deg,#0f172a 0%,#1e293b 55%,#1e1b4b 100%);",
      "display:flex;align-items:center;justify-content:center;padding:20px;",
      "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif;"
    ].join("");
    ov.innerHTML = `
      <div style="width:100%;max-width:400px;background:#ffffff;border-radius:16px;padding:30px 28px;box-shadow:0 24px 60px rgba(0,0,0,0.45);text-align:center;">
        <div style="width:52px;height:52px;margin:0 auto 14px;border-radius:14px;background:linear-gradient(135deg,#2563eb,#4f46e5);display:flex;align-items:center;justify-content:center;font-size:24px;color:#fff;box-shadow:0 8px 20px rgba(37,99,235,0.35);">🔒</div>
        <h2 style="margin:0 0 6px;font-size:19px;font-weight:800;color:#0f172a;">Playables 内部数据看板</h2>
        <p style="margin:0 0 20px;font-size:13px;color:#64748b;line-height:1.5;">全站业务数据已采用 AES-256-GCM 加密<br/>仅限内部人员输入口令解锁查看</p>
        <form id="vaultAuthForm" style="text-align:left;">
          <input id="vaultPassInput" type="password" autocomplete="current-password" placeholder="请输入内部访问口令..." required
            style="width:100%;box-sizing:border-box;padding:11px 14px;border:1.5px solid #cbd5e1;border-radius:10px;font-size:14px;outline:none;transition:border-color .15s;" />
          <label style="display:flex;align-items:center;gap:7px;margin:12px 0 16px;font-size:12.5px;color:#475569;cursor:pointer;user-select:none;">
            <input id="vaultRemember" type="checkbox" checked style="width:15px;height:15px;accent-color:#2563eb;" />
            在本设备记住口令 30 天（两页通用）
          </label>
          <button id="vaultSubmitBtn" type="submit"
            style="width:100%;padding:11px 16px;border:none;border-radius:10px;background:linear-gradient(135deg,#2563eb,#4f46e5);color:#fff;font-size:14.5px;font-weight:700;cursor:pointer;box-shadow:0 6px 16px rgba(37,99,235,0.3);">
            解锁进入看板
          </button>
          <div id="vaultErrorMsg" style="margin-top:12px;font-size:12.5px;color:#dc2626;text-align:center;min-height:18px;"></div>
        </form>
      </div>
    `;
    document.body.appendChild(ov);
    return ov;
  }

  async function unlockWithPassphrase(passphrase, remember, overlay) {
    const errEl = overlay.querySelector("#vaultErrorMsg");
    const btnEl = overlay.querySelector("#vaultSubmitBtn");
    if (errEl) errEl.textContent = "";
    if (btnEl) {
      btnEl.disabled = true;
      btnEl.textContent = "正在解密数据...";
    }
    try {
      const files = MODE === "discord" ? DISCORD_DATA_FILES : MAIN_DATA_FILES;
      // Decrypt first file first to verify passphrase fast
      const firstCode = await fetchAndDecrypt(files[0], passphrase);
      const restCodes = await Promise.all(files.slice(1).map((f) => fetchAndDecrypt(f, passphrase)));
      const allCodes = [firstCode, ...restCodes];
      activePassphrase = passphrase;
      if (remember) savePassphrase(passphrase);

      for (const code of allCodes) {
        (0, eval)(code);
      }

      if (MODE === "discord") {
        if (typeof window.__INIT_DISCORD_PAGE__ === "function") {
          window.__INIT_DISCORD_PAGE__();
        }
      } else {
        for (const s of MAIN_APP_SCRIPTS) {
          await loadPlainScript(s);
        }
      }

      injectLockButton();
      overlay.style.transition = "opacity 0.22s ease";
      overlay.style.opacity = "0";
      setTimeout(() => overlay.remove(), 240);
      return true;
    } catch (err) {
      console.warn("[vault] unlock failed:", err);
      if (errEl) {
        errEl.textContent = err && String(err.message || "").startsWith("HTTP")
          ? "数据文件加载失败：" + err.message
          : "口令错误，请检查后重试";
      }
      if (btnEl) {
        btnEl.disabled = false;
        btnEl.textContent = "解锁进入看板";
      }
      try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
      return false;
    }
  }

  function boot() {
    const overlay = createOverlay();
    const form = overlay.querySelector("#vaultAuthForm");
    const input = overlay.querySelector("#vaultPassInput");
    const rem = overlay.querySelector("#vaultRemember");

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const val = (input.value || "").trim();
      if (!val) return;
      await unlockWithPassphrase(val, !!rem.checked, overlay);
    });

    const saved = getSavedPassphrase();
    if (saved) {
      input.value = saved;
      unlockWithPassphrase(saved, true, overlay);
    } else {
      setTimeout(() => input.focus(), 50);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();

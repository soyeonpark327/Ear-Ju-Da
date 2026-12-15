import { MODES, saveMode } from "./mode.js";

const next = new URLSearchParams(location.search).get("next");
document.querySelectorAll("[data-mode]").forEach((link) => {
  const url = new URL(link.href);
  if (next) url.searchParams.set("next", next);
  link.href = url.href;
  link.addEventListener("click", () => saveMode(link.dataset.mode));
});

// 이미 로그인했으면 고르지 않고 자기 화면으로
(async () => {
  try {
    const me = await (await import("../api/auth.js")).getMyProfile();
    if (!me || me.role_confirmed === false) return;
    // 오프닝 중이면 역할 선택 화면을 비추지 않고 바로 넘어간다
    document.documentElement.classList.add("splash-hold");
    await window.splashDone;
    location.replace((MODES[me.role] ?? MODES.youth).home);
  } catch {
    // 확인하지 못하면 선택 화면을 그대로 둔다
  }
})();

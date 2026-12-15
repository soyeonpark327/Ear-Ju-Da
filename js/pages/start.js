import { MODES } from "./mode.js";

// 오프닝이 끝나면 로그인한 사람은 자기 홈으로, 아니면 로그인 화면으로 보낸다
const next = new URLSearchParams(location.search).get("next");
const login = `login.html?mode=youth${next ? `&next=${encodeURIComponent(next)}` : ""}`;
async function destination() {
  try {
    const me = await (await import("../api/auth.js")).getMyProfile();
    return me && me.role_confirmed !== false ? (MODES[me.role] ?? MODES.youth).home : login;
  } catch {
    return login;
  }
}
// 서버 응답이 늦어도 첫 화면에 갇히지 않게 한다
const limit = new Promise((done) => setTimeout(done, 5000, login));
const [target] = await Promise.all([Promise.race([destination(), limit]), window.splashDone]);
location.replace(target);

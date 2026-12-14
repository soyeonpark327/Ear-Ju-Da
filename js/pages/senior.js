// 큰 글씨 모드: 새 디자인 화면(.r-app, .v-app)은 화면 전체를 확대해서 크게 보여준다.
// 설정은 이 기기(localStorage)와 계정(profiles.senior_mode)에 같이 저장된다.
const KEY = "earjuda-senior";
const demo = new URLSearchParams(location.search).get("demo") === "1";
export const isSenior = () => document.documentElement.classList.contains("senior-zoom");
export function applySenior(on) {
  document.documentElement.classList.toggle("senior-zoom", !!on);
  try {
    localStorage.setItem(KEY, on ? "1" : "0");
  } catch {
    // 저장하지 못해도 지금 화면에는 적용한다
  }
}
try {
  if (["1", "true"].includes(localStorage.getItem(KEY))) document.documentElement.classList.add("senior-zoom");
} catch {}
const style = document.createElement("style");
style.textContent = "html.senior-zoom :is(.r-app, .v-app) { zoom: 1.16; }";
document.head.append(style);
// 다른 기기에서 켠 설정도 따라온다
if (!demo)
  import("../api/auth.js")
    .then((api) => api.getMyProfile())
    .then((me) => me && applySenior(me.senior_mode))
    .catch(() => {});

// 이용 모드: youth = 신입(청년 창업가), veteran = 경력자(베테랑)
// 실제 권한은 계정의 역할(profiles.role)로 정해지고, 여기 값은 로그인 화면을 고르는 데만 쓴다.
const KEY = "earjuda-mode";
export const MODES = {
  youth: { name: "신입", role: "청년 창업가", home: "home.html" },
  veteran: { name: "경력자", role: "베테랑", home: "veteran-preview.html" },
};
export const isMode = (value) => Object.hasOwn(MODES, value ?? "");
export function savedMode() {
  try {
    const value = localStorage.getItem(KEY);
    return isMode(value) ? value : null;
  } catch {
    return null;
  }
}
export function saveMode(value) {
  if (!isMode(value)) return;
  try {
    localStorage.setItem(KEY, value);
  } catch {
    // 저장이 막힌 브라우저에서는 다음에 다시 고르면 된다
  }
}
/** 주소 끝 화면 이름 (실제 사이트는 .html 없이 /pages/points 로 열린다) */
export const pageName = (path = location.pathname) => path.split("/").pop().replace(/\.html$/, "");

import { status } from "./ui.js";
import { MODES, isMode, pageName, saveMode, savedMode } from "./mode.js";
import {
  signInWithId,
  signUpWithId,
  signOut,
  getMyProfile,
  normalizePhone,
  getAuthProviders,
  signInWithSocial,
  isFunctionLoginEnabled,
  signInWithFunction,
  completeFunctionLogin,
  chooseMyRole,
} from "../api/auth.js";

const $ = (id) => document.getElementById(id);
let mode = "login";
let busy = false;

// ---------- 이용 모드 (신입 / 경력자) ----------
const query = new URLSearchParams(location.search);
const returning = /access_token|error_description|_token_hash|_error/.test(location.hash + location.search);
const userMode = isMode(query.get("mode")) ? query.get("mode") : savedMode();
if (!userMode && !returning) {
  // 처음 온 사람은 먼저 신입/경력자를 고른다
  const start = new URL("start.html", location.href);
  if (query.get("next")) start.searchParams.set("next", query.get("next"));
  location.replace(start.href);
}
const appMode = userMode ?? "youth";
saveMode(appMode);
if (query.get("mode") !== appMode) {
  // 소셜 로그인에서 돌아와도 같은 모드가 유지되도록 주소에 남긴다
  const url = new URL(location.href);
  url.searchParams.set("mode", appMode);
  history.replaceState(null, "", url);
}
const MODE_TEXT = {
  youth: ["수십 년 현장 경험을 가진 베테랑과\n지금 바로 연결해 보세요", "베테랑에게 상담받고 오답노트를 읽을 수 있어요."],
  veteran: ["현장에서 쌓은 경험을 나누고\n다음 세대 창업을 이어 주세요", "가입한 뒤 경력 증명서를 올리면 관리자가 확인해요."],
};
document.body.dataset.mode = appMode;
$("mode-name").textContent = MODES[appMode].name;
// 시안의 신입 로그인에는 표시가 없다. 경력자 로그인일 때만 알려 준다
$("mode-name").hidden = appMode === "youth";
$("mode-desc").textContent = MODE_TEXT[appMode][0];
$("signup-note").textContent = MODE_TEXT[appMode][1];
document.querySelectorAll("[data-for]").forEach((button) => (button.hidden = button.dataset.for !== appMode));
document.querySelector(`input[name="first-role"][value="${appMode}"]`).checked = true;

// 로그인 후 돌아갈 곳. 같은 사이트 주소만 허용한다. 예) login.html?next=/pages/booking.html?expert=...
const next = (() => {
  try {
    const url = new URL(query.get("next"), location.href);
    if (!query.get("next") || url.origin !== location.origin) return null;
    return ["login", "start"].includes(pageName(url.pathname)) ? null : url;
  } catch {
    return null;
  }
})();
// 역할에 맞는 첫 화면. 원래 보던 화면이 있으면 그리로 (베테랑이 청년 홈·마이로 가지는 않게)
function destination(role) {
  const home = (MODES[role] ?? MODES.youth).home;
  if (!next) return home;
  const page = pageName(next.pathname);
  if (role === "veteran" ? ["home", "mypage"].includes(page) : page === "veteran-preview") return home;
  return next.href;
}
async function goAfterLogin() {
  let role = appMode;
  try {
    role = (await getMyProfile())?.role ?? appMode;
  } catch {
    /* 확인 못 하면 고른 모드로 */
  }
  saveMode(role);
  if (role !== appMode) {
    // 고른 모드와 계정이 다르면 이유를 알려 주고 계정에 맞는 화면으로
    $("auth-status").classList.add("ok");
    status("auth-status", `${MODES[role].name}(${MODES[role].role}) 계정이에요. ${MODES[role].name} 화면으로 이동할게요.`);
    await new Promise((done) => setTimeout(done, 1600));
  }
  location.replace(destination(role));
}
{
  const start = new URL("start.html", location.href);
  if (query.get("next")) start.searchParams.set("next", query.get("next"));
  $("back").href = start.href;
  // 아래 카드: 신입 로그인에서는 경력자로, 경력자 로그인에서는 신입으로 바꾼다
  const other = appMode === "youth" ? "veteran" : "youth";
  const change = new URL(location.href.split("#")[0]);
  change.searchParams.set("mode", other);
  $("mode-change").href = change.href;
  if (other === "youth") {
    $("mode-change-title").textContent = "창업을 준비 중이신가요?";
    $("mode-change-text").textContent = "베테랑의 오답노트와 상담을 만나 보세요";
  }
}

// Supabase 에러 메시지를 한국어로
function friendly(message = "") {
  if (/Invalid login credentials/i.test(message)) return "이메일·휴대폰 번호 또는 비밀번호가 맞지 않아요.";
  if (/already registered/i.test(message)) return "이미 가입된 이메일 또는 휴대폰 번호예요. 로그인해주세요.";
  if (/provider is not enabled|Unsupported provider/i.test(message)) return "아직 준비 중인 로그인 방식이에요.";
  if (/at least 6 characters/i.test(message)) return "비밀번호는 6자 이상 입력해주세요.";
  if (/invalid format|valid email/i.test(message)) return "이메일 형식을 확인해주세요.";
  if (/Email not confirmed/i.test(message)) return "메일함에서 인증을 먼저 완료해주세요.";
  if (/rate limit|security purposes/i.test(message)) return "요청이 너무 많아요. 잠시 후 다시 시도해주세요.";
  return message || "다시 시도해주세요.";
}

function setMode(value) {
  mode = value;
  const signup = mode === "signup";
  document.body.dataset.form = mode;
  $("tab-login").hidden = !signup;
  $("find-password").hidden = signup;
  $("tab-signup").hidden = signup;
  $("signup-fields").hidden = !signup;
  $("password-hint").hidden = !signup;
  $("confirm-wrap").hidden = !signup;
  $("password-confirm").value = "";
  updateConfirmHint();
  $("demo-box").hidden = signup;
  $("password").autocomplete = signup ? "new-password" : "current-password";
  $("page-title").textContent = `${MODES[appMode].name} ${signup ? "회원가입" : "로그인"}`;
  $("submit").textContent = signup ? "가입하고 시작하기" : "로그인";
  document.title = `${$("page-title").textContent} | 이어주다`;
  status("auth-status", "");
}
$("tab-login").onclick = () => setMode("login");
$("find-password").onclick = () => {
  $("auth-status").classList.add("ok");
  status("auth-status", "비밀번호 찾기는 아직 준비 중이에요.");
};
$("show-password").onclick = () => {
  const show = $("password").type === "password";
  $("password").type = show ? "text" : "password";
  $("show-password").setAttribute("aria-pressed", String(show));
};
$("tab-signup").onclick = () => setMode("signup");
$("page-title").textContent = `${MODES[appMode].name} 로그인`;
document.title = `${MODES[appMode].name} 로그인 | 이어주다`;

// 회원가입: 비밀번호 확인 칸 아래에 일치 여부를 바로 보여준다
function updateConfirmHint() {
  const hint = $("confirm-hint");
  const confirm = $("password-confirm").value;
  const same = confirm && confirm === $("password").value;
  hint.className = "hint" + (confirm ? (same ? " confirm-ok" : " confirm-bad") : "");
  hint.textContent = confirm ? (same ? "비밀번호가 일치해요." : "비밀번호가 일치하지 않아요.") : "";
}
$("password").addEventListener("input", updateConfirmHint);
$("password-confirm").addEventListener("input", updateConfirmHint);

// 칸별 문제. 문제가 없으면 null
function problem(input) {
  const value = input.value.trim();
  const signup = mode === "signup";
  const labels = { name: "이름을", email: "이메일 또는 휴대폰 번호를", password: "비밀번호를", "password-confirm": "비밀번호를 한 번 더" };
  if (!value) return `${labels[input.id]} 입력해주세요.`;
  if (input.id === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && !normalizePhone(value))
    return "이메일 또는 휴대폰 번호를 확인해주세요.";
  if (input.id === "password" && signup && value.length < 6) return "비밀번호는 6자 이상 입력해주세요.";
  if (input.id === "password-confirm" && input.value !== $("password").value) return "비밀번호가 일치하지 않아요.";
  return null;
}

function validate() {
  const fields =
    mode === "signup"
      ? [$("name"), $("email"), $("password"), $("password-confirm")]
      : [$("email"), $("password")];
  let first = null;
  for (const input of fields) {
    const message = problem(input);
    input.setAttribute("aria-invalid", String(Boolean(message)));
    if (message && !first) first = { input, message };
  }
  if (first) {
    first.input.focus();
    status("auth-status", first.message);
  }
  return !first;
}

$("auth-form").onsubmit = async (e) => {
  e.preventDefault();
  if (busy || !validate()) return;
  busy = true;
  $("submit").disabled = true;
  $("auth-status").classList.remove("ok");
  status("auth-status", mode === "signup" ? "가입하고 있어요…" : "로그인하고 있어요…");
  try {
    const id = $("email").value.trim();
    const password = $("password").value;
    if (mode === "signup") {
      const { session } = await signUpWithId({ id, password, name: $("name").value.trim(), role: appMode });
      if (!session) {
        $("auth-status").classList.add("ok");
        status("auth-status", "가입 확인 메일을 보냈어요. 메일의 링크를 누른 뒤 로그인해주세요.");
        setTimeout(() => setMode("login"), 0);
        return;
      }
    } else {
      await signInWithId(id, password);
    }
    await goAfterLogin();
  } catch (err) {
    status("auth-status", friendly(err.message));
  } finally {
    busy = false;
    $("submit").disabled = false;
  }
};

// 데모 계정 버튼: 입력칸을 채우고 바로 로그인
document.querySelectorAll("[data-email]").forEach((button) => {
  button.onclick = () => {
    setMode("login");
    $("email").value = button.dataset.email;
    $("password").value = "demo1234!";
    $("auth-form").requestSubmit();
  };
});

$("logout").onclick = async () => {
  $("logout").disabled = true;
  try {
    await signOut();
    location.replace("start.html");
  } catch (err) {
    status("auth-status", friendly(err.message));
    $("logout").disabled = false;
  }
};

// ---------- 간편 로그인 (카카오·네이버·구글) ----------
// 구글은 Supabase 설정, 네이버·카카오는 Edge Function이 배포·설정됐는지 확인해서 버튼을 활성화한다.
(async () => {
  let enabled = {};
  const [providers, naver, kakao] = await Promise.all([
    getAuthProviders().catch(() => ({})),
    isFunctionLoginEnabled("naver"),
    isFunctionLoginEnabled("kakao"),
  ]);
  enabled = { google: providers.google === true, naver, kakao };
  const off = [];
  document.querySelectorAll("[data-provider]").forEach((button) => {
    const provider = button.dataset.provider;
    const on = enabled[provider] === true;
    button.disabled = !on;
    if (!on) off.push(button.dataset.label);
    button.onclick = async () => {
      if (busy) return;
      busy = true;
      status("social-status", "로그인 화면으로 이동하고 있어요…");
      try {
        // 로그인 후 이 화면으로 돌아와서(next 유지) 원래 보던 곳으로 보낸다
        const back = location.href.split("#")[0];
        if (provider === "naver" || provider === "kakao") signInWithFunction(provider, back);
        else await signInWithSocial(provider, back);
      } catch (err) {
        status("social-status", friendly(err.message));
        busy = false;
      }
    };
  });
  // 로그인에서 돌아온 결과(오류·진행 안내)가 이미 표시돼 있으면 덮어쓰지 않는다
  if (off.length && !$("social-status").textContent) {
    status("social-status", `${off.join(", ")} 로그인은 준비 중이에요.`);
  }
})();

// ---------- 역할 선택 (소셜 가입자가 처음 로그인했을 때) ----------
function showChooseRole() {
  ["auth-form", "demo-box", "social", "signed-in", "mode-card", "mode-change"].forEach((id) => ($(id).hidden = true));
  document.querySelector(".tabs").hidden = true;
  document.body.dataset.form = "other";
  $("choose-role").hidden = false;
  $("page-title").textContent = "가입 마무리";
  document.title = "가입 마무리 | 이어주다";
}
$("choose-submit").onclick = async () => {
  $("choose-submit").disabled = true;
  try {
    const role = document.querySelector('input[name="first-role"]:checked').value;
    await chooseMyRole(role);
    await goAfterLogin();
  } catch (err) {
    status("choose-status", friendly(err.message));
    $("choose-submit").disabled = false;
  }
};
// 로그인 직후: 역할을 아직 안 골랐으면 선택 화면, 아니면 원래 보던 곳으로
async function afterSocialLogin() {
  const me = await getMyProfile();
  if (me?.role_confirmed === false) showChooseRole();
  else await goAfterLogin();
}

// 소셜 로그인에서 돌아왔을 때: 성공이면 원래 화면으로, 실패면 이유를 보여준다
const returnParams = new URLSearchParams(location.hash.slice(1) || location.search);
const fromSocial = returnParams.has("access_token") || returnParams.has("error_description");
if (returnParams.has("error_description")) {
  status("social-status", friendly(returnParams.get("error_description")));
}
const fnError = returnParams.get("naver_error") || returnParams.get("kakao_error");
if (fnError) {
  status("social-status", fnError);
  history.replaceState(null, "", location.pathname + location.search);
}
// 네이버·카카오: Edge Function이 준 일회용 토큰으로 로그인을 마친다
const fnTokenHash = returnParams.get("naver_token_hash") || returnParams.get("kakao_token_hash");
if (fnTokenHash) {
  const tokenHash = fnTokenHash;
  history.replaceState(null, "", location.pathname + location.search);
  status("social-status", "로그인을 마무리하고 있어요…");
  completeFunctionLogin(tokenHash)
    .then(afterSocialLogin)
    .catch((err) => status("social-status", friendly(err.message)));
}

// 이미 로그인한 상태면 안내만 보여준다
(async () => {
  try {
    const me = await getMyProfile();
    if (!me) return;
    if (fromSocial) {
      await afterSocialLogin();
      return;
    }
    if (me.role_confirmed === false) {
      showChooseRole();
      return;
    }
    $("auth-form").hidden = true;
    document.querySelector(".tabs").hidden = true;
    $("demo-box").hidden = true;
    $("social").hidden = true;
    $("mode-card").hidden = $("mode-change").hidden = true;
    document.body.dataset.form = "other";
    $("signed-in").hidden = false;
    $("continue").href = destination(me.role);
    $("back").href = destination(me.role);
    $("page-title").textContent = "내 계정";
    $("signed-in-text").textContent =
      `${me.name}님(${MODES[me.role]?.role ?? "회원"})으로 로그인되어 있어요.\n보유 포인트 ${Number(me.points).toLocaleString("ko-KR")}P`;
  } catch {
    // 서버 연결 실패 시 로그인 폼을 그대로 보여준다
  }
})();

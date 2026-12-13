import { veteranRoute } from "./veteran-navigation.js?v=1";

// 베테랑 앱(veteran-preview.html)을 실제 데이터로 채운다. ?demo=1이면 시안 그대로 둔다.
const demo = new URLSearchParams(location.search).get("demo") === "1";
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const WEEK = ["일", "월", "화", "수", "목", "금", "토"];
const money = (n) => Number(n || 0).toLocaleString("ko-KR");
const kst = (v, o) => new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", ...o }).format(new Date(v));
const dayKey = (v) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date(v));
const hm = (v) => kst(v, { hour: "2-digit", minute: "2-digit", hour12: false });
const monthNow = Number(kst(Date.now(), { month: "numeric" }).replace(/\D/g, ""));
const icon = (name) => `../assets/veteran/icons/${name}.svg`;

let api;
let toastTimer;
function toast(message) {
  const t = $(".v-toast");
  t.textContent = message;
  t.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("is-visible"), 2200);
}
// 시안 스크립트가 붙인 동작을 떼고 새 동작을 단다
function rebind(el, onClick) {
  if (!el) return null;
  const fresh = el.cloneNode(true);
  fresh.removeAttribute("data-go");
  fresh.removeAttribute("data-notice");
  fresh.addEventListener("click", onClick);
  el.replaceWith(fresh);
  return fresh;
}
const go = (page, values) => () => (location.href = veteranRoute(page, values));
function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}
function portrait(name) {
  const key = { "이승호 위원": "lee", "박정미 대표": "park", "정광일 노무사": "jung" }[name];
  return key ? `../assets/home/expert-${key}.png?v=portraits-1` : null;
}

// ---------- 홈 ----------
async function fillHome(d) {
  const card = $(".v-next-card");
  const enter = $('[data-screen="home"] .v-primary[data-go="chat"]');
  const next = d.next_booking;
  if (next) {
    const b = await api.getBooking(next.id);
    const today = dayKey(next.start_at) === dayKey(Date.now());
    $("h2", card).innerHTML = "";
    if (today) $("h2", card).append(el("span", "v-today", "오늘"), " ");
    $("h2", card).append(`${kst(next.start_at, { month: "long", day: "numeric", weekday: "long" })} ${hm(next.start_at)}`);
    $(".v-next-person b", card).textContent = next.youth_name;
    $(".v-next-person p", card).textContent = next.topic;
    $(".v-next-person strong", card).textContent = `${money(b?.price_points)}P`;
    rebind(enter, go("chat.html", { id: next.id }));
  } else {
    $("h2", card).textContent = "예정된 상담이 없어요";
    $(".v-next-person", card).hidden = true;
    $(".v-hint", card).lastChild.textContent = "상담 가능 시간을 열면 청년이 예약할 수 있어요";
    const btn = rebind(enter, () => $('.v-bottom-nav [data-go="schedule"]').click());
    btn.textContent = "상담 가능 시간 열기";
  }
  rebind($('.v-shortcuts [data-go="editor"]'), go("note-editor.html"));
  rebind($(".v-home-head .v-icon-button"), go("notifications.html"));
  for (const box of [$(".v-income-banner"), $(".v-income-total")]) {
    $("header b", box).textContent = `${monthNow}월 수익`;
    $("strong", box).textContent = `${money(d.points.earned_this_month)}P`;
    $("p", box).lastChild.textContent = `보관 중 ${money(d.points.pending)}P | 상담 완료 후 정산`;
  }
}

// ---------- 수익 ----------
async function fillIncome(d) {
  rebind($(".v-income-total header button"), go("points.html"));
  const history = await api.getPointHistory({ limit: 100 });
  const thisMonth = (r) => kst(r.created_at, { year: "numeric", month: "numeric" }) === kst(Date.now(), { year: "numeric", month: "numeric" });
  const earned = history.filter((r) => ["booking_payout", "note_sale"].includes(r.type));
  const stats = $$(".v-income-stats article");
  $("span", stats[0]).textContent = `${monthNow}월 상담`;
  $("b", stats[0]).textContent = `${earned.filter((r) => r.type === "booking_payout" && thisMonth(r)).length}회`;
  $("b", stats[1]).lastChild.textContent = ` ${d.profile.review_count ? d.profile.rating : "-"}`;
  const list = $(".v-earnings");
  list.replaceChildren(
    ...earned.slice(0, 5).map((r) => {
      const li = el("li");
      const note = r.type === "note_sale";
      const ic = el("span", `v-round-icon${note ? " v-doc" : ""}`);
      const img = el("img");
      img.src = icon(note ? "income-note" : "income-person");
      img.alt = "";
      ic.append(img);
      const body = el("div");
      body.append(el("b", null, note ? "오답노트 판매" : "상담 수익"), el("p", null, kst(r.created_at, { month: "long", day: "numeric" })));
      li.append(ic, body, el("strong", null, `+${money(r.amount)}P`));
      return li;
    }),
  );
  if (!earned.length) list.append(el("li", null, "아직 수익이 없어요. 상담을 마치거나 오답노트가 팔리면 여기에 보여요."));
}

// ---------- 마이페이지 ----------
async function fillMypage(d, me) {
  const p = d.profile;
  const prof = rebind($(".v-profile"), go("expert-setup.html"));
  const img = $("img", prof);
  const photo = portrait(p.name) || me.avatar_url;
  if (photo) img.src = photo;
  else img.src = icon("person");
  img.alt = `${p.name} 프로필`;
  $("span b", prof).textContent = p.name;
  $("span p", prof).textContent = p.headline;
  const v = $(".v-verified");
  $("header span", v).textContent = p.verification === "approved" ? "인증 완료" : p.verification === "pending" ? "승인 대기" : "다시 확인 필요";
  const trust = $("p", v);
  trust.replaceChildren("신뢰 등급 ", el("em", null, p.trust_label || "확인 중"));
  $(".v-badges", v).replaceChildren(...(p.badges || []).map((b) => el("b", null, b)));
  const menu = $$(".v-my-menu button");
  rebind(menu[0], go("my-notes.html"));
  const size = rebind(menu[2], async () => {
    const on = !document.documentElement.classList.contains("senior-mode");
    document.documentElement.classList.toggle("senior-mode", on);
    $("b", size).textContent = on ? "크게" : "보통";
    try {
      localStorage.setItem("earjuda-senior", on ? "1" : "0");
    } catch {}
    api.updateMyProfile({ senior_mode: on }).catch(() => {});
  });
  $("b", size).textContent = me.senior_mode ? "크게" : "보통";
  document.documentElement.classList.toggle("senior-mode", !!me.senior_mode);
  rebind(menu[3], go("notifications.html"));
  rebind(menu[4], () => toast("문의: 앱 안 신고하기 또는 관리자에게 알려 주세요."));
  rebind($(".v-my-menu .v-logout"), async () => {
    await api.signOut();
    location.href = "login.html";
  });
}

// ---------- 상담 일정 ----------
const days = Array.from({ length: 7 }, (_, i) => dayKey(Date.now() + i * 864e5));
let selected = days[0];
let byDay = {};

async function loadSchedule() {
  const from = new Date(`${days[0]}T00:00:00+09:00`);
  const to = new Date(`${days[6]}T23:59:59+09:00`);
  byDay = api.groupByDay(await api.getMyCalendar(from, to));
  renderStrip();
  renderDay();
}
function renderStrip() {
  const strip = $(".v-date-strip");
  strip.replaceChildren(
    ...days.map((k) => {
      const d = new Date(`${k}T00:00:00Z`);
      const b = el("button");
      b.type = "button";
      b.append(el("small", null, WEEK[d.getUTCDay()]), el("b", null, String(d.getUTCDate())));
      if ((byDay[k] || []).some((s) => s.state === "confirmed")) b.append(el("i"));
      b.classList.toggle("is-selected", k === selected);
      b.onclick = () => {
        selected = k;
        renderStrip();
        renderDay();
      };
      return b;
    }),
  );
}
function renderDay() {
  const box = $(".v-schedule-content");
  const dow = WEEK[new Date(`${selected}T00:00:00Z`).getUTCDay()];
  const slots = byDay[selected] || [];
  const booked = slots.filter((s) => s.state !== "open");
  $$(".v-appointment", box).forEach((a) => a.remove());
  const h2 = $("h2", box);
  h2.textContent = `${dow}요일 상담 ${booked.length}건`;
  let after = h2;
  for (const s of booked) {
    const a = el("article", "v-appointment");
    const ic = el("span", "v-round-icon v-gray");
    const img = el("img");
    img.src = icon("bubble");
    img.alt = "";
    ic.append(img);
    const body = el("div");
    body.append(el("b", null, `${hm(s.start_at)} · ${s.youth_name} 님`), el("p", null, s.topic || "1:1 채팅 상담"));
    a.append(ic, body);
    if (s.booking_id) {
      a.setAttribute("role", "button");
      a.tabIndex = 0;
      a.onclick = go("chat.html", { id: s.booking_id });
    }
    after.after(a);
    after = a;
  }
  // 9~20시, 1시간 단위. 누르면 바로 열고 닫는다
  const times = $(".v-time-options");
  times.replaceChildren(
    ...Array.from({ length: 12 }, (_, i) => 9 + i).map((h) => {
      const t = `${String(h).padStart(2, "0")}:00`;
      const start = new Date(`${selected}T${t}:00+09:00`);
      const slot = slots.find((s) => hm(s.start_at) === t);
      const b = el("button", null, t);
      b.type = "button";
      const open = slot?.state === "open";
      b.classList.toggle("selected", open);
      b.setAttribute("aria-pressed", String(open));
      b.disabled = (slot && slot.state !== "open") || start <= new Date();
      if (slot && slot.state !== "open") b.title = "예약된 시간";
      b.onclick = async () => {
        b.disabled = true;
        try {
          if (open) await api.deleteSlot(slot.slot_id);
          else await api.addSlot(start, new Date(start.getTime() + 36e5));
          await loadSchedule();
        } catch (e) {
          toast(e.message || "바꾸지 못했어요.");
          b.disabled = false;
        }
      };
      return b;
    }),
  );
  $(".v-repeat span").textContent = `매주 ${dow}요일 반복 (4주)`;
}
function bindScheduleSave() {
  const repeat = $(".v-repeat input");
  repeat.checked = false;
  repeat.setAttribute("aria-label", "매주 같은 요일 반복");
  rebind($('[data-screen="schedule"] .v-primary'), async () => {
    const hours = (byDay[selected] || []).filter((s) => s.state === "open").map((s) => hm(s.start_at));
    if (!repeat.checked) return toast(hours.length ? "상담 가능 시간을 저장했어요." : "먼저 시간을 눌러 열어 주세요.");
    if (!hours.length) return toast("반복할 시간을 먼저 눌러 열어 주세요.");
    const dow = new Date(`${selected}T00:00:00Z`).getUTCDay();
    let created = 0;
    for (const t of hours) {
      const end = `${String(Number(t.slice(0, 2)) + 1).padStart(2, "0")}:00`;
      const r = await api.addWeeklySlots({ weekdays: [dow], start: t, end, weeks: 4, from: selected });
      created += r.created;
    }
    toast(`매주 ${WEEK[dow]}요일 시간을 ${created}개 더 열었어요.`);
    await loadSchedule();
  });
}

// ---------- 시작 ----------
async function start() {
  if (demo) return;
  const [auth, experts, bookings, points] = await Promise.all([
    import("../api/auth.js"),
    import("../api/experts.js"),
    import("../api/bookings.js"),
    import("../api/points.js"),
  ]);
  api = { ...auth, ...experts, ...bookings, ...points };
  const me = await api.getMyProfile();
  if (!me) return location.replace(`login.html?next=${encodeURIComponent(location.pathname + location.search)}`);
  if (me.role !== "veteran") return location.replace("home.html");
  const d = await api.getMyDashboard();
  if (!d.registered) return location.replace(veteranRoute("expert-setup.html"));
  document.title = "베테랑 | 이어주다";
  await Promise.all([fillHome(d), fillIncome(d), fillMypage(d, me), loadSchedule()]);
  bindScheduleSave();
  $(".v-app").hidden = false;
  $(".v-load-state").hidden = true;
}
start().catch(() => {
  const state = $(".v-load-state");
  const retry = el("button", "v-primary", "다시 불러오기");
  retry.onclick = () => location.reload();
  state.replaceChildren("베테랑 정보를 불러오지 못했어요.", retry);
});

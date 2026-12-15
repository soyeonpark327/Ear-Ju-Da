import { inVeteranFlow, veteranRoute } from "./veteran-navigation.js";
// The actual application uses the same screen components as the supplied design.
// API values replace only data fields; preview data never reaches live actions.
import { renderNoteSummary, roomIcon } from "./mobile-views.js";
import { art, bars } from "./art.js";
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const params = new URLSearchParams(location.search);
const page = location.pathname.split("/").pop().replace(".html", "");
const href = (p, values = {}) => {
  const url = new URL(p + ".html", location.href);
  Object.entries(values).forEach(
    ([k, v]) => v != null && url.searchParams.set(k, v),
  );
  return url.href;
};
const money = (x) => Number(x || 0).toLocaleString("ko-KR");
const text = (tag, value, cls) => {
  const e = document.createElement(tag);
  e.textContent = value ?? "";
  if (cls) e.className = cls;
  return e;
};
const dateKey = (d) =>
  new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(d));
const clock = (d) =>
  new Date(d).toLocaleTimeString("ko-KR", {
    timeZone: "Asia/Seoul",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
const week = (d) =>
  new Date(d + "T12:00:00+09:00").toLocaleDateString("ko-KR", {
    timeZone: "Asia/Seoul",
    weekday: "long",
  });
const say = (message) => {
  $("#r-notice-text").textContent = message;
  $("#r-notice").showModal();
};
async function confirmAction(message, label = "확인") {
  const dialog = $("#r-notice");
  $("#r-notice-text").textContent = message;
  const form = dialog.querySelector("form");
  form.replaceChildren();
  const cancel = text("button", "취소");
  cancel.value = "cancel";
  const ok = text("button", label, "r-primary");
  ok.value = "confirm";
  form.append(cancel, ok);
  dialog.returnValue = "";
  dialog.showModal();
  return new Promise((resolve) =>
    dialog.addEventListener(
      "close",
      () => {
        const approved = dialog.returnValue === "confirm";
        form.replaceChildren(text("button", "확인", "r-primary"));
        resolve(approved);
      },
      { once: true },
    ),
  );
}
function expertPortrait(e) {
  const supplied = {
    "이승호 위원": "lee",
    이승호: "lee",
    이정훈: "lee",
    "박정미 대표": "park",
    박정미: "park",
    박미경: "park",
    "정광일 노무사": "jung",
    정광일: "jung",
  }[e.name];
  // 데모 인물용 AI 예시 사진. 실제 회원은 올린 사진이 없으면 사람 아이콘으로 보인다
  const example = { 최동수: "senior-v1", 정성호: "man-v1" }[e.name];
  const file = supplied
    ? `expert-${supplied}.png?v=portraits-1`
    : example && `ai-portraits/${example}.jpg`;
  return (
    e.avatar_url ||
    (file ? new URL(`../assets/home/${file}`, location.href).href : null)
  );
}
const PERSON =
  '<svg class="r-portrait-empty" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4.2" fill="currentColor"/><path d="M4 21a8 7 0 0 1 16 0Z" fill="currentColor"/></svg>';
function image(url, cls = "") {
  const host = document.createElement("span");
  host.className = cls || "r-avatar";
  let safe;
  try {
    const u = new URL(url);
    if (
      u.protocol === "https:" ||
      (u.origin === location.origin &&
        u.pathname.includes("/assets/home/"))
    )
      safe = u.href;
  } catch {}
  if (safe) {
    const img = document.createElement("img");
    img.src = safe;
    img.alt = "";
    img.onerror = () => {
      host.innerHTML = PERSON;
    };
    host.append(img);
  } else host.innerHTML = PERSON;
  return host;
}
function changeImage(target, url) {
  const node = image(url);
  if (target) target.replaceWith(node);
  return node;
}
function errorPanel(host, message, retry) {
  host.replaceChildren();
  const panel = text("div", message, "r-app-message");
  panel.setAttribute("role", "status");
  if (retry) {
    const button = text("button", "다시 시도", "r-primary");
    button.onclick = retry;
    panel.append(button);
  }
  host.append(panel);
}
async function requireUser() {
  const auth = await import("../api/auth.js");
  const user = await auth.getCurrentUser();
  if (!user) {
    const main = $("#main");
    if (main) errorPanel(main, "로그인 화면으로 이동하고 있어요.");
    location.href = href("login", {
      next: location.pathname + location.search,
    });
    return null;
  }
  return { auth, user };
}
// 베테랑 계정이 신입용 홈·마이를 열면 베테랑 앱의 같은 화면으로 보낸다
async function sendVeteranHome(screen) {
  const me = await import("../api/auth.js")
    .then((auth) => auth.getMyProfile())
    .catch(() => null);
  if (me?.role !== "veteran") return me;
  location.replace(`veteran-preview.html?screen=${screen}`);
  return new Promise(() => {});
}
// 선택 없이 열린 화면은 고를 수 있는 목록으로 보낸다
function chooseFirst(target) {
  location.replace(href(target));
  return new Promise(() => {});
}
// 찜·신고·차단 버튼
async function mountSocial(type, before) {
  const box = document.createElement("div");
  box.id = "social-actions";
  box.dataset.type = type;
  before(box);
  await import("./social-actions.js").catch(() => box.remove());
}
function expertCard(e, i = 0) {
  const a = document.createElement("a");
  a.className = "r-expert";
  a.href = href("expert-booking", { id: e.id });
  a.append(image(expertPortrait(e), "r-live-portrait"));
  const info = document.createElement("div");
  info.className = "r-expert-info";
  info.append(text("h3", e.name), text("p", e.headline, "r-sub"));
  const career = document.createElement("div");
  career.className = "r-career";
  career.innerHTML = bars(["long", "short", "short2"][i % 3]);
  career.append(text("b", (e.career_years || 0) + "년"));
  info.append(
    career,
    text(
      "p",
      e.career_summary || (e.keywords || []).join(" · "),
      "r-career-summary",
    ),
  );
  a.append(info);
  const score = document.createElement("div");
  score.className = "r-score";
  // 후기가 없는 베테랑은 0점 대신 "신규"
  if (Number(e.rating) > 0)
    score.append(text("strong", e.rating), text("small", "평점"));
  else score.append(text("strong", "신규"));
  a.append(score);
  return a;
}
function remember(e) {
  try {
    const rows = JSON.parse(localStorage.getItem("earjuda-recent") || "[]");
    localStorage.setItem(
      "earjuda-recent",
      JSON.stringify(
        [
          { id: e.id, name: e.name, keywords: e.keywords },
          ...rows.filter((x) => x.id !== e.id),
        ].slice(0, 7),
      ),
    );
  } catch {}
}
async function home() {
  const me = await sendVeteranHome("home");
  if (me)
    import("../api/notifications.js")
      .then((api) => api.getUnreadCount())
      .then((n) => {
        const bell = $('.r-home-header a[aria-label="알림"]');
        bell.classList.toggle("has-unread", n > 0);
        if (n > 0) bell.setAttribute("aria-label", `알림, 안 읽은 알림 ${n}개`);
      })
      .catch(() => {});
  // 내가 둘러본 베테랑: 이 기기에서 실제로 열어 본 프로필만 보여준다
  const recent = $(".r-recent");
  let seen = [];
  try {
    seen = JSON.parse(localStorage.getItem("earjuda-recent") || "[]").filter((x) => x?.id && x?.name);
  } catch {}
  recent.hidden = !seen.length;
  recent.querySelector("div").replaceChildren(
    ...seen.map((x) => {
      const a = text("a", x.name);
      a.href = href("expert-booking", { id: x.id });
      return a;
    }),
  );
  $('.r-search input[name="demo"]')?.remove();
  $(".r-search").onsubmit = (event) => {
    event.preventDefault();
    location.href = href("matching", {
      keyword: $('.r-search input[name="keyword"]').value.trim(),
    });
  };
  // 시안 카드 자리를 실제 DB의 승인된 베테랑·인기 오답노트로 채운다 (실패하면 시안 그대로)
  try {
    const experts = await (await import("../api/experts.js")).getExperts();
    const box = $(".r-expert")?.parentElement;
    if (box && experts.length) {
      const cards = experts.map(expertCard);
      box.replaceChildren(...cards.slice(0, 3));
      // 시안처럼 3명만 먼저 보여주고, 더보기를 누르면 이어서 펼친다
      const more = $(".r-more");
      more.onclick = (event) => {
        if (box.children.length >= cards.length) return; // 다 펼쳤으면 베테랑 찾기로 이동
        event.preventDefault();
        box.append(...cards.slice(box.children.length, box.children.length + 3));
      };
    }
  } catch {
    /* 연결 실패 시 시안 카드 유지 */
  }
  try {
    const notes = await (await import("../api/notes.js")).getNotes({ sort: "popular" });
    $$(".r-popular li").forEach((li, i) => {
      const n = notes[i];
      if (!n) return (li.hidden = true);
      li.querySelector("strong").textContent = n.author?.profiles?.name ?? "";
      li.querySelector("p").textContent = n.title;
      li.querySelector("small").textContent = `총 ${n.purchase_count ?? 0}명 열람`;
      li.querySelector("a").href = href("note-detail", { id: n.id });
    });
  } catch {
    /* 연결 실패 시 시안 노트 유지 */
  }
}
async function loadExpert() {
  const api = await import("../api/experts.js");
  const id = params.get("id");
  if (!id) return chooseFirst("experts");
  const e = await api.getExpert(id);
  if (!e) throw Error("선택한 베테랑을 찾을 수 없어요.");
  return { api, e, id };
}
function fillProfile(e) {
  $(".r-profile-intro h2").textContent = e.name;
  $(".r-profile-intro p").textContent = e.headline;
  changeImage($(".r-profile-intro>img"), expertPortrait(e));
  const years = Number(e.career_years || 0);
  const current = new Date().getFullYear();
  const axis = $(".r-experience>div");
  axis.replaceChildren(text("span", current - years), text("span", current));
  const tags = $(".r-tags");
  tags.replaceChildren(
    ...[e.trust_label, ...(e.keywords || []).slice(0, 3)]
      .filter(Boolean)
      .map((n) => text("span", n)),
  );
}
async function profile() {
  if (params.get("id") === "preview-lee") {
    document.body.classList.add("r-profile-preview");
    if (params.get("calendar") === "1") {
      const { bindReferenceCalendar } = await import(
        "./mobile-views.js"
      );
      bindReferenceCalendar();
    }
    $(".r-tip-count").onclick = () => say("현재 공개된 답변을 보고 있어요.");
    const reviews = $(".r-profile-actions a:last-child");
    if (reviews) reviews.href = "veteran-reviews.html";
    return;
  }

  const { api, e, id } = await loadExpert();
  fillProfile(e);
  remember(e);
  const results = await Promise.allSettled([api.getTips(id), api.getSlots(id)]);
  const tips = results[0].status === "fulfilled" ? results[0].value : [];
  const content = $(".r-tip");
  const tipLabel = $(".r-tip-count");
  let expanded = false;
  function renderTips() {
    content.replaceChildren();
    const shown = expanded ? tips : tips.slice(0, 1);
    for (const t of shown) content.append(text("p", "“" + t.content + "”"));
    if (!shown.length)
      content.append(
        text(
          "p",
          results[0].status === "rejected"
            ? "조언을 불러오지 못했어요."
            : "등록된 조언이 없어요.",
        ),
      );
    tipLabel.innerHTML = expanded ? "접기" : tips.length + "개" + art("count-chevron");
    tipLabel.hidden = false;
    tipLabel.disabled = tips.length < 2;
  }
  renderTips();
  tipLabel.onclick = () => {
    expanded = !expanded;
    renderTips();
  };
  const actions = $(".r-profile-actions");
  if (actions) {
    actions.querySelector("a").href = href("expert-booking", {
      id,
      calendar: 1,
    });
    const reviews = actions.querySelectorAll("a")[1];
    reviews.href = href("reviews", { expert: id });
    reviews.lastElementChild.textContent = `후기 ${e.review_count || 0}개`;
    await profileDetail(e, id, actions);
  }
  if (!$("#r-calendar")) return;
  const slots = (
    results[1].status === "fulfilled" ? results[1].value : []
  ).filter((s) => new Date(s.start_at) > new Date());
  if (results[1].status === "rejected")
    throw Error("상담 가능한 시간을 불러오지 못했어요. 다시 시도해주세요.");
  let selected = "",
    month = new Date();
  if (slots.length) {
    month = new Date(slots[0].start_at);
    selected = dateKey(month);
  }
  const available = new Set(slots.map((s) => dateKey(s.start_at)));
  const reserve = $("#r-reserve");
  $(".r-calendar-section .r-weekdays").before(
    text(
      "p",
      slots.length
        ? "파란 점이 있는 날짜만 예약할 수 있어요."
        : "지금은 이 베테랑이 열어 둔 시간이 없어요.",
      "r-calendar-hint",
    ),
  );
  function draw() {
    const year = month.getFullYear(),
      m = month.getMonth();
    $("#r-month-label").textContent = `${year}년 ${m + 1}월`;
    const start = new Date(year, m, 1).getDay(),
      count = new Date(year, m + 1, 0).getDate(),
      prev = new Date(year, m, 0).getDate();
    const host = $("#r-calendar");
    host.replaceChildren();
    for (let i = 0; i < Math.ceil((start + count) / 7) * 7; i++) {
      const d = i - start + 1,
        key = `${year}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const button = text(
        "button",
        d < 1 ? prev + d : d > count ? d - count : d,
      );
      button.disabled = d < 1 || d > count || !available.has(key);
      button.classList.toggle("selected", key === selected);
      button.setAttribute("aria-pressed", String(key === selected));
      if (key === dateKey(new Date())) {
        button.classList.add("today");
        button.append(text("small", "오늘"));
      }
      button.onclick = () => {
        selected = key;
        draw();
      };
      host.append(button);
    }
    reserve.href = selected ? href("booking", { id, date: selected }) : "#";
    reserve.setAttribute("aria-disabled", String(!selected));
    reserve.onclick = (event) => {
      if (!selected) {
        event.preventDefault();
        say("현재 예약 가능한 시간이 없어요.");
      }
    };
  }
  draw();
  $("#r-prev-month").onclick = () => {
    month = new Date(month.getFullYear(), month.getMonth() - 1, 1);
    draw();
  };
  $("#r-next-month").onclick = () => {
    month = new Date(month.getFullYear(), month.getMonth() + 1, 1);
    draw();
  };
}
// 프로필 아래쪽: 가격·상담 기록, 경력 소개, 이 베테랑의 오답노트, 찜·신고·차단
async function profileDetail(e, id, after) {
  const more = document.createElement("section");
  more.className = "r-profile-more";
  const facts = document.createElement("dl");
  for (const [k, v] of [
    ["상담 1회", money(e.price_points) + "P"],
    ["평점", Number(e.rating) > 0 ? `★ ${e.rating}` : "신규"],
    ["완료 상담", `${e.completed_count || 0}회`],
  ]) {
    const item = document.createElement("div");
    item.append(text("dt", k), text("dd", v));
    facts.append(item);
  }
  more.append(facts);
  if (e.career_summary)
    more.append(text("h2", "경력 소개"), text("p", e.career_summary, "r-career-text"));
  try {
    const all = await (await import("../api/notes.js")).getNotes();
    const mine = all.filter((n) => n.author_id === id);
    if (mine.length) {
      const heading = text("h2", "이 베테랑의 오답노트");
      heading.id = "expert-notes";
      more.append(heading, ...mine.slice(0, 3).map(noteCard));
    }
  } catch {
    /* 노트를 못 불러와도 프로필은 보여준다 */
  }
  after.after(more);
  await mountSocial("expert", (box) => more.append(box));
  if (location.hash === "#expert-notes")
    requestAnimationFrame(() => $("#expert-notes")?.scrollIntoView({ block: "center" }));
}
// 베테랑 찾기: 승인된 베테랑 전체 + 검색
async function experts() {
  const api = await import("../api/experts.js");
  const input = $("#r-expert-keyword"),
    box = $("#r-experts"),
    count = $("#r-expert-count");
  let turn = 0,
    timer;
  async function search() {
    const mine = ++turn;
    const keyword = input.value.trim();
    count.textContent = "찾고 있어요…";
    try {
      const rows = await api.getExperts({ keyword });
      if (mine !== turn) return;
      box.replaceChildren(...rows.map(expertCard));
      count.textContent = rows.length
        ? `베테랑 ${rows.length}명`
        : "찾는 베테랑이 없어요. 다른 단어로 찾거나 AI 매칭에 고민을 적어 보세요.";
    } catch (error) {
      if (mine !== turn) return;
      errorPanel(box, error.message || "베테랑을 불러오지 못했어요.", search);
      count.textContent = "";
    }
  }
  input.value = params.get("keyword") || "";
  input.oninput = () => {
    clearTimeout(timer);
    timer = setTimeout(search, 300);
  };
  $(".r-expert-search").onsubmit = (event) => {
    event.preventDefault();
    clearTimeout(timer);
    search();
  };
  await search();
}
async function booking() {
  if (["preview-lee", "demo-lee"].includes(params.get("id"))) {
    const { bindBookingSelection } = await import(
      "./mobile-views.js"
    );
    bindBookingSelection(() => say("예약 내용을 확인해주세요."));
    const selected = params.get("date");
    if (selected) {
      const date = new Date(selected + "T12:00:00+09:00");
      const day = date.getDate();
      const strip = $$(".r-date-strip button");
      if (!strip.some((button) => Number(button.dataset.date) === day)) {
        strip.forEach((button, i) => {
          const d = new Date(date);
          d.setDate(day + i);
          button.dataset.date = String(d.getDate());
          button.querySelector("span").textContent = "일월화수목금토"[
            d.getDay()
          ];
          button.querySelector("b").textContent = d.getDate();
        });
      }
      const button = strip.find(
        (button) => Number(button.dataset.date) === day,
      );
      if (button) button.click();
    }
    $("#r-book-submit").onclick = () =>
      say(
        "선택한 날짜·시간·상담 방식을 확인했어요. 이 프로필은 미리보기이므로 실제 예약이나 포인트 결제는 실행하지 않아요.",
      );
    return;
  }

  const { api, e, id } = await loadExpert();
  const [slots, auth] = await Promise.all([
    api.getSlots(id),
    import("../api/auth.js"),
  ]);
  const user = await auth.getMyProfile();
  const upcoming = slots.filter((s) => new Date(s.start_at) > new Date());
  let selectedDate = params.get("date"),
    slot = null,
    busy = false;
  if (!upcoming.some((s) => dateKey(s.start_at) === selectedDate))
    selectedDate = upcoming.length ? dateKey(upcoming[0].start_at) : "";
  // 베테랑이 시간을 열어 둔 날짜만 보여준다 (눌러도 반응 없는 날짜가 없게)
  const openDays = () =>
    [...new Set(upcoming.map((s) => dateKey(s.start_at)))].sort();
  const button = $("#r-book-submit");
  const balance = $(".r-booking-footer>p");
  balance.textContent = user
    ? "보유 포인트 " + money(user.points) + "P"
    : "로그인 후 보유 포인트를 확인할 수 있어요.";
  // 실제 상담은 채팅만 있으므로 시안의 통화 선택지는 빼고 보여준다
  $('[data-mode="call"]').remove();
  const chat = $('[data-mode="chat"]');
  const topic = $("#r-topic");
  topic.value = (sessionStorage.getItem("earjuda-concern") || "").slice(0, 300);
  chat.classList.add("selected");
  chat.setAttribute("aria-pressed", "true");
  chat.querySelector("strong").textContent = money(e.price_points) + "P";
  chat.onclick = () => {};
  function update() {
    if (slot) {
      const minutes = Math.round((new Date(slot.end_at) - new Date(slot.start_at)) / 60000);
      chat.querySelector("b").textContent = `${minutes % 60 ? minutes + "분" : minutes / 60 + "시간"} 1:1 채팅 상담`;
    }
    topic.disabled = busy;
    button.disabled = busy || !slot;
    button.textContent = busy
      ? "예약 중…"
      : slot
        ? `${week(selectedDate)} ${clock(slot.start_at)}으로 예약하기`
        : "시간을 선택해주세요";
  }
  function draw() {
    const strip = $(".r-date-strip");
    const scrolled = strip.scrollLeft;
    strip.replaceChildren();
    for (const d of openDays()) {
      const b = document.createElement("button");
      b.append(
        text("span", week(d).slice(0, 1)),
        text("b", Number(d.slice(-2))),
      );
      b.classList.toggle("selected", d === selectedDate);
      b.setAttribute("aria-pressed", String(d === selectedDate));
      b.disabled = busy;
      b.onclick = () => {
        selectedDate = d;
        slot = null; // 시간은 직접 고른다 (모르는 사이에 다른 시간을 예약하지 않게)
        draw();
      };
      strip.append(b);
    }
    strip.scrollLeft = scrolled;
    $("#r-day-heading").textContent = selectedDate
      ? `${Number(selectedDate.slice(5, 7))}월 ${Number(selectedDate.slice(8))}일 ${week(selectedDate)}`
      : "예약 가능한 시간이 없어요.";
    const times = $(".r-times");
    times.replaceChildren();
    for (const s of upcoming.filter(
      (s) => dateKey(s.start_at) === selectedDate,
    )) {
      const b = text("button", clock(s.start_at));
      b.setAttribute("aria-pressed", String(slot?.id === s.id));
      b.disabled = busy;
      b.onclick = () => {
        slot = s;
        draw();
      };
      times.append(b);
    }
    update();
  }
  draw();
  $(".r-date-strip .selected")?.scrollIntoView({ block: "nearest", inline: "center" });
  const policy = $(".r-policies p:last-child>span:last-child");
  policy.textContent =
    "상담 시작 전에 취소하면 전액 환불돼요. 예약하고 오지 않으면 환불되지 않아요.";
  if (!upcoming.length) {
    const other = text("a", "다른 베테랑 찾기", "r-primary");
    other.href = href("experts");
    button.replaceWith(other);
  }
  button.onclick = async () => {
    if (busy || !slot) return;
    const about = topic.value.trim();
    if (!about) {
      topic.focus();
      topic.scrollIntoView({ block: "center", behavior: "smooth" });
      return say("상담받고 싶은 내용을 적어 주세요. 베테랑이 미리 읽고 준비해요.");
    }
    try {
      sessionStorage.setItem("earjuda-concern", about); // 로그인하고 돌아와도 유지
    } catch {}
    const who = await requireUser();
    if (!who) return;
    const chosen = slot;
    if (
      !(await confirmAction(
        `${e.name} · ${selectedDate} ${clock(chosen.start_at)} · ${money(e.price_points)}P로 채팅 상담을 예약할까요?`,
        "예약 확정",
      ))
    )
      return;
    busy = true;
    draw();
    try {
      const { createBooking } = await import("../api/bookings.js");
      const bookingId = await createBooking(chosen.id, about);
      try {
        sessionStorage.removeItem("earjuda-concern");
      } catch {}
      location.href = href("chat", { id: bookingId });
    } catch (error) {
      say(
        /이미 예약된/.test(error.message)
          ? "방금 다른 분이 먼저 예약한 시간이에요. 포인트는 빠지지 않았어요. 다른 시간을 골라 주세요."
          : error.message,
      );
      try {
        // 바깥의 api(베테랑)로 다시 조회한다. 이 안에서 api를 다시 선언하면 안 된다
        const fresh = await api.getSlots(id);
        upcoming.splice(
          0,
          upcoming.length,
          ...fresh.filter((s) => new Date(s.start_at) > new Date()),
        );
      } catch {}
      slot = null;
      if (!openDays().includes(selectedDate)) selectedDate = openDays()[0] || "";
    } finally {
      busy = false;
      draw();
    }
  };
}
function matchCard(e) {
  const card = document.createElement("article");
  card.className = "r-match-card";
  const person = document.createElement("div");
  person.className = "r-match-person";
  person.append(image(expertPortrait(e)));
  const info = document.createElement("div");
  info.append(text("h2", e.name), text("small", e.headline));
  person.append(info);
  if (Number(e.rating) > 0) {
    const score = document.createElement("span");
    score.append(text("b", e.rating), text("small", "평점"));
    person.append(score);
  }
  card.append(
    person,
    text(
      "p",
      e.reason || e.career_summary || "프로필에서 경력을 확인해주세요.",
    ),
  );
  const actions = document.createElement("div");
  actions.className = "r-match-actions";
  for (const [label, p] of [
    ["프로필 보기", "expert-booking"],
    ["상담 예약", "expert-booking"],
  ]) {
    const a = text("a", label);
    a.href = href(p, {
      id: e.expert_id || e.id,
      ...(label === "상담 예약" ? { calendar: 1 } : { ai: 1 }),
    });
    actions.append(a);
  }
  card.append(actions);
  return card;
}
async function preparePhoto(file) {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 5 * 1024 * 1024
  )
    throw Error("JPG, PNG, WebP 사진을 5MB 이하로 선택해주세요.");
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(
      1,
      1600 / Math.max(img.naturalWidth, img.naturalHeight),
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const data = canvas.toDataURL("image/jpeg", 0.8).split(",")[1];
    if (data.length > 2_000_000)
      throw Error("더 작은 사진으로 다시 선택해주세요.");
    return { mimeType: "image/jpeg", data };
  } finally {
    URL.revokeObjectURL(url);
  }
}
async function matching() {
  const input = $("#r-message"),
    form = $("#r-compose"),
    send = form.querySelector("[type=submit]"),
    attach = $("#r-attach"),
    file = $("#r-photo");
  let photo = null,
    busy = false,
    preparing = false;
  const update = () => {
    send.disabled = busy || preparing || (!input.value.trim() && !photo);
    attach.disabled = busy || preparing;
    input.readOnly = busy;
    const remove = $("#r-photo-preview button");
    if (remove) remove.disabled = busy || preparing;
  };
  const status = text("p", "", "r-match-status");
  status.setAttribute("role", "status");
  form.before(status);
  const supplied = params.get("keyword");
  if (supplied) input.value = supplied.slice(0, 1000);
  input.oninput = update;
  $$(".r-suggestions button").forEach(
    (b) =>
      (b.onclick = () => {
        input.value = b.textContent;
        update();
        input.focus();
      }),
  );
  attach.onclick = () => file.click();
  file.onchange = async () => {
    const selected = file.files[0];
    if (!selected) return;
    preparing = true;
    update();
    try {
      const data = await preparePhoto(selected);
      photo = data;
      const host = $("#r-photo-preview");
      host.replaceChildren();
      const img = new Image();
      img.src = "data:" + photo.mimeType + ";base64," + photo.data;
      img.alt = "첨부 사진 미리보기";
      const remove = text("button", "삭제");
      remove.type = "button";
      remove.onclick = () => {
        photo = null;
        host.replaceChildren();
        host.hidden = true;
        file.value = "";
        update();
      };
      host.append(img, remove);
      host.hidden = false;
    } catch (error) {
      say(error.message);
    } finally {
      file.value = "";
      preparing = false;
      update();
    }
  };
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (busy || preparing || (!input.value.trim() && !photo)) return;
    const concern =
      input.value.trim() ||
      "첨부 사진의 창업 관련 고민을 확인하고 맞는 베테랑을 추천해주세요.";
    busy = true;
    update();
    status.textContent = "고민을 확인하고 있어요…";
    try {
      let result,
        source = "ai";
      try {
        const api = await import("../api/ai.js");
        result = await api.aiMatch(concern, {}, photo ? [photo] : []);
      } catch (error) {
        if (photo)
          throw Error(
            "사진 분석을 완료하지 못했어요. 사진과 입력을 유지했으니 다시 시도해주세요.",
          );
        const api = await import("../api/experts.js");
        const patterns = [
          [/노무|채용|직원|근로|급여|퇴직/, "노무"],
          [/납품|단가|거래처/, "납품"],
          [/계약/, "계약"],
          [/지원금|지원사업|보조금/, "지원금"],
          [/세무|세금|부가세/, "세무"],
          [/마케팅|광고|홍보/, "마케팅"],
          [/수출|해외|무역/, "무역"],
        ];
        const keyword = patterns.find(([r]) => r.test(concern))?.[1] || concern;
        result = { matches: await api.getExperts({ keyword }) };
        source = "keyword";
      }
      if (!result.matches?.length) {
        status.textContent =
          "고민에 맞는 베테랑을 찾지 못했어요. 설명을 추가해 다시 보내주세요.";
        return;
      }
      const body = $("#r-match-body");
      const section = document.createElement("section");
      section.className = "r-match-thread";
      section.append(text("p", concern, "r-user-bubble"));
      const reply = document.createElement("div");
      reply.className = "r-ai-reply";
      const avatar = text("span", "", "r-ai-avatar");
      avatar.innerHTML = art("sparkle-20");
      reply.append(avatar);
      const content = document.createElement("div");
      content.append(
        text("small", "이어주다 Ai"),
        text(
          "p",
          source === "ai"
            ? "고민과 관련된 베테랑을 찾았어요."
            : "키워드가 일치하는 베테랑을 찾았어요.",
        ),
      );
      for (const e of result.matches.slice(0, 3))
        content.append(matchCard(e));
      // AI가 함께 추천한 오답노트와 상담 질문
      if (result.notes?.length) {
        content.append(text("h3", "먼저 읽어 보세요", "r-match-sub"));
        for (const n of result.notes) {
          const a = document.createElement("a");
          a.className = "r-match-note";
          a.href = href("note-detail", { id: n.note_id });
          a.append(text("b", n.title), text("small", `${n.author_name || "베테랑"} · ${money(n.price_points)}P`));
          content.append(a);
        }
      }
      if (result.questions?.length) {
        const list = document.createElement("ol");
        list.className = "r-match-questions";
        list.append(...result.questions.map((q) => text("li", q)));
        content.append(text("h3", "상담 때 이렇게 물어보세요", "r-match-sub"), list);
      }
      if (source === "keyword")
        content.append(
          text("small", "AI 연결을 완료하지 못해 글의 키워드로 찾은 결과예요."),
        );
      reply.append(content);
      section.append(reply);
      if (!$(".has-result")) body.replaceChildren();
      body.append(section);
      $(".r-matching").classList.add("has-result");
      input.placeholder = "메세지를 입력해주세요.";
      status.textContent = "";
      try {
        sessionStorage.setItem("earjuda-concern", concern);
        if (source === "ai")
          sessionStorage.setItem(
            "ear-ju-da:ai-match",
            JSON.stringify({ concern, ...result, source }),
          );
        else sessionStorage.removeItem("ear-ju-da:ai-match");
      } catch {}
      input.value = "";
      photo = null;
      $("#r-photo-preview").replaceChildren();
      $("#r-photo-preview").hidden = true;
      section.scrollIntoView({ block: "nearest", behavior: "smooth" });
    } catch (error) {
      status.textContent = error.message;
    } finally {
      busy = false;
      update();
    }
  };
  update();
}
function noteCard(n) {
  const a = document.createElement("a");
  a.className = "r-note";
  a.href = href("note-detail", { id: n.id });
  const head = document.createElement("div");
  head.innerHTML = art("note-x");
  const content = document.createElement("section");
  content.append(text("h2", n.title));
  const author = text("p", n.author?.profiles?.name || "베테랑");
  author.append(text("span", " " + (n.author?.headline || "")));
  content.append(author);
  head.append(content);
  const footer = document.createElement("footer");
  footer.append(
    text("span", n.industry || ""),
    text("strong", n.price_points ? money(n.price_points) + " P" : "미리보기"),
  );
  a.append(head, footer);
  return a;
}
// 홈의 분야 아이콘과 노트를 잇는 말. 제목·소개·키워드·업종 중 하나라도 들어 있으면 그 분야로 본다
const CATEGORY_WORDS = {
  계약: ["계약", "납품", "단가"],
  노무: ["노무", "근로", "채용", "인사", "직원"],
  세무: ["세무", "세금", "부가세", "신고", "가산세"],
  자금: ["자금", "지원금", "지원사업", "정산", "투자", "대출"],
  판로: ["판로", "입점", "유통", "수출", "바이어"],
  마케팅: ["마케팅", "광고", "홍보", "브랜드"],
  인허가: ["인허가", "허가", "인증", "신고 절차"],
  해외진출: ["해외", "수출", "무역", "바이어"],
  데이터: ["데이터", "개인정보", "보안"],
  지식재산: ["지식재산", "특허", "상표", "저작권"],
};
async function notes() {
  const list = $(".r-note-list"),
    bar = $(".r-note-filters");
  const api = await import("../api/notes.js");
  const published = await api.getNotes();
  const searchable = published.map((n) =>
    [n.title, n.summary, n.industry, ...(n.keywords || [])].join(" "),
  );
  const cards = published.map(noteCard);
  const empty = text("div", "", "r-app-message");
  empty.append(text("p", "이 분야의 오답노트가 아직 없어요."));
  const ask = text("a", "AI 매칭으로 베테랑 찾기", "r-primary");
  empty.append(ask);
  list.replaceChildren(...cards, empty);
  const names = ["전체", "계약", "노무", "세무", "자금", "판로"];
  const wanted = params.get("category");
  if (wanted && !names.includes(wanted)) names.push(wanted);
  function filter(category) {
    const words = CATEGORY_WORDS[category] || [category];
    let shown = 0;
    cards.forEach((card, i) => {
      const match =
        category === "전체" || words.some((w) => searchable[i].includes(w));
      card.hidden = !match;
      shown += match;
    });
    empty.hidden = shown > 0;
    ask.href = href("matching", { keyword: category === "전체" ? null : `${category} 관련 고민이 있어요.` });
    bar.querySelectorAll("button").forEach((b) =>
      b.setAttribute("aria-pressed", String(b.textContent === category)),
    );
    const url = new URL(location.href);
    if (category === "전체") url.searchParams.delete("category");
    else url.searchParams.set("category", category);
    history.replaceState(null, "", url);
  }
  bar.replaceChildren(
    ...names.map((name) => {
      const b = text("button", name);
      b.type = "button";
      b.onclick = () => filter(name);
      return b;
    }),
  );
  filter(wanted || "전체");
}
async function detail() {
  const id = params.get("id");
  if (!id) return chooseFirst("notes");
  if (id.startsWith("preview-")) {
    document.body.classList.add("r-editorial-preview");
    const key = id.replace("preview-", "demo-");
    const { notes: previews } = await import("./demo-data.js");
    const preview = previews.find((n) => n.id === key);
    if (!preview) throw Error("오답노트를 찾을 수 없어요.");
    if (key !== "demo-contract") renderNoteSummary(preview);
    const me = await import("../api/auth.js")
      .then((auth) => auth.getMyProfile())
      .catch(() => null);
    $(".r-purchase small").textContent = me
      ? "보유 " + money(me.points) + "P"
      : "로그인 후 확인";
    $("#r-purchase").onclick = () =>
      say(
        "이 노트는 공개 미리보기입니다. 전체 열람은 판매 등록 후 이용할 수 있어요.",
      );
    return;
  }
  const api = await import("../api/notes.js");
  const note = await api.getNote(id);
  if (!note) throw Error("오답노트를 찾을 수 없어요.");
  renderNoteSummary(note, { locked: true });
  const locked = $(".r-locked");
  // 작성자를 누르면 그 베테랑 프로필로
  const author = $(".r-author");
  if (note.author_id) {
    const a = document.createElement("a");
    a.href = href("expert-booking", { id: note.author_id });
    a.append(...author.childNodes);
    author.append(a);
  }
  await mountSocial("note", (box) => locked.after(box));
  const auth = await import("../api/auth.js");
  const me = await auth.getMyProfile();
  $(".r-purchase small").textContent = me
    ? "보유 " + money(me.points) + "P"
    : "로그인 후 확인";
  const button = $("#r-purchase");
  let busy = false;
  async function owned() {
    const body = await api.getNoteBody(id);
    if (body === null) return false;
    locked.replaceChildren(
      text("h2", "전체 오답노트"),
      text("div", body, "r-owned-note"),
    );
    $(".r-purchase").hidden = true;
    return true;
  }
  if (me && (await owned())) return;
  let purchaseCompleted = false;
  button.onclick = async () => {
    if (busy) return;
    busy = true;
    button.disabled = true;
    try {
      if (!(await requireUser()) || await owned()) return;
      if (purchaseCompleted) throw Error("본문을 아직 불러오지 못했어요. 잠시 후 다시 시도해주세요.");
      const price = Number(note.price_points ?? 0);
      if (price > 0 && !(await confirmAction(
        `${note.title}\n${money(price)}P로 전체 열람할까요?`,
        "포인트로 구매",
      ))) return;
      await api.purchaseNote(id);
      purchaseCompleted = true;
      if (!(await owned())) throw Error("열람 권한을 받았어요. 본문을 다시 불러와 주세요.");
    } catch (error) {
      if (purchaseCompleted) button.textContent = "본문 다시 불러오기";
      say(error.message);
    } finally {
      busy = false;
      button.disabled = false;
    }
  };
}
async function mypage() {
  await sendVeteranHome("mypage");
  const session = await requireUser();
  if (!session) return;
  const me = await session.auth.getMyProfile();
  if (!me) throw Error("내 정보를 불러오지 못했어요.");
  const who = $(".r-my-profile");
  who
    .querySelector("h2")
    .replaceChildren(
      text("span", me.name),
      text("small", me.role === "veteran" ? "베테랑" : "신입"),
    );
  who.querySelector("p").textContent =
    me.role === "veteran" ? "베테랑 프로필 관리" : "내 프로필 관리";
  const wallet = $(".r-my-points");
  wallet.querySelector(":scope>b").textContent = money(me.points) + "P";
  const results = await Promise.allSettled([
    import("../api/bookings.js").then((a) => a.getMyBookings()),
    import("../api/notes.js").then((a) => a.getMyPurchasedNotes()),
  ]);
  const bookings = results[0].status === "fulfilled" ? results[0].value : [];
  const held = bookings
    .filter((b) => b.status === "confirmed" && b.youth_id === me.id)
    .reduce((s, b) => s + Number(b.price_points || 0), 0);
  wallet.querySelector(":scope>p").replaceChildren();
  wallet
    .querySelector(":scope>p")
    .insertAdjacentHTML("afterbegin", art("my-lock"));
  wallet
    .querySelector(":scope>p")
    .append(
      document.createTextNode(
        " 보관 중 " + money(held) + "P | 상담 완료 후 베테랑에게 전달",
      ),
    );
  const upcoming = $(".r-my-upcoming");
  upcoming.replaceChildren(text("h2", "다가오는 예약"));
  const next = bookings
    .filter(
      (b) =>
        b.status === "confirmed" && new Date(b.slot?.start_at) > new Date(),
    )
    .sort((a, b) => new Date(a.slot.start_at) - new Date(b.slot.start_at))[0];
  if (next) {
    const a = document.createElement("a");
    a.className = "r-upcoming-card";
    a.href = href("chat", { id: next.id });
    const when = new Date(next.slot.start_at);
    const h = text(
      "h3",
      when.toLocaleString("ko-KR", {
        timeZone: "Asia/Seoul",
        month: "long",
        day: "numeric",
        weekday: "long",
        hour: "2-digit",
        minute: "2-digit",
      }),
    );
    const daysAway = Math.max(
      0,
      Math.ceil(
        (new Date(dateKey(when) + "T00:00:00+09:00") -
          new Date(dateKey(new Date()) + "T00:00:00+09:00")) /
          86400000,
      ),
    );
    h.prepend(text("span", daysAway ? "D-" + daysAway : "D-day"));
    a.append(h);
    const row = document.createElement("div");
    const info = document.createElement("section");
    info.append(
      text(
        "h3",
        next.youth_id === me.id
          ? next.expert?.profiles?.name
          : next.youth?.name,
      ),
      text("p", "1:1 채팅 상담"),
    );
    row.append(image(null), info, text("b", money(next.price_points) + "P"));
    const footer = text("footer", "상담방은 예약 시간에 열려요");
    footer.insertAdjacentHTML("afterbegin", roomIcon());
    a.append(row, footer);
    upcoming.append(a);
  } else
    upcoming.append(
      text(
        "p",
        results[0].status === "fulfilled"
          ? "다가오는 예약이 없어요."
          : "예약을 불러오지 못했어요. 내 상담에서 다시 확인해주세요.",
      ),
    );
  const purchased = $(".r-my-purchased");
  purchased.replaceChildren(text("h2", "구매한 오답노트"));
  if (results[1].status === "fulfilled" && results[1].value.length) {
    const n = results[1].value[0],
      a = document.createElement("a");
    a.href = href("note-detail", { id: n.id });
    a.innerHTML = "<span>" + art("my-clipboard") + "</span>";
    const content = document.createElement("div");
    content.append(text("p", n.author?.profiles?.name), text("h3", n.title));
    a.append(content);
    purchased.append(a);
  } else
    purchased.append(
      text(
        "p",
        results[1].status === "fulfilled"
          ? "구매한 오답노트가 없어요."
          : "구매 내역을 불러오지 못했어요.",
      ),
    );
  who.onclick = () => {
    location.href = href("account-settings", { edit: "name" });
  };
  $('[data-action="support"]').onclick = () =>
    say("서비스 문의는 프로젝트 운영자에게 알려주세요.");
  $('[data-action="logout"]').onclick = async () => {
    if (await confirmAction("로그아웃할까요?", "로그아웃")) {
      await session.auth.signOut();
      location.href = href("start");
    }
  };
}
async function chat() {
  const id = params.get("id");
  if (!id) return chooseFirst("consultations");
  const session = await requireUser();
  if (!session) return;
  const [bookingsApi, api] = await Promise.all([
    import("../api/bookings.js"),
    import("../api/chat.js"),
  ]);
  let booking = await bookingsApi.getBooking(id);
  if (
    !booking ||
    ![booking.youth_id, booking.expert_id].includes(session.user.id)
  )
    throw Error("이 상담방에 접근할 수 없어요.");
  const name =
    booking.youth_id === session.user.id
      ? booking.expert?.profiles?.name
      : booking.youth?.name;
  $(".r-header h1").textContent = name || "상담";
  if (!inVeteranFlow) $(".r-header > a").href = href("consultations");
  $(".r-chat-subtitle").textContent = booking.youth_id === session.user.id ? booking.expert?.headline || "" : "청년 창업가와의 상담";
  $(".r-chat-date").textContent = new Date(
    booking.slot.start_at,
  ).toLocaleString("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "long",
    day: "numeric",
    weekday: "long",
    hour: "numeric",
    minute: "2-digit",
  });
  const host = $("#r-chat-log");
  host.replaceChildren();
  const form = $("#r-compose"),
    input = $("#r-message"),
    send = form.querySelector("[type=submit]");
  let sending = false,
    uncertain = false,
    refreshing = false;
  const seen = new Map();
  const status = text("p", "", "r-chat-status");
  status.setAttribute("role", "status");
  form.before(status);
  const actions = document.createElement("div");
  actions.className = "r-chat-actions";
  const refresh = text("button", "새로고침");
  const complete = text("button", "상담 완료");
  const report = text("a", "보고서 보기");
  report.href = inVeteranFlow ? veteranRoute("report.html", { id }) : href("report", { id });
  actions.append(refresh, complete, report);
  form.before(actions);
  function allowed() {
    return (
      booking.status === "confirmed" &&
      api.getChatWindow(booking).state === "open"
    );
  }
  function update() {
    const window = api.getChatWindow(booking);
    send.disabled = sending || uncertain || !allowed() || !input.value.trim();
    input.disabled = sending || !allowed();
    const seconds = Math.max(
      0,
      Math.floor((new Date(booking.slot.end_at) - Date.now()) / 1000),
    );
    const before = Date.now() < new Date(booking.slot.start_at);
    const state = { completed: "완료", cancelled: "취소", no_show: "불참" }[booking.status];
    $(".r-time-left b").textContent =
      state ??
      (before
        ? "대기"
        : seconds
          ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`
          : "종료");
    $(".r-time-left span").textContent =
      !state && !before && seconds ? "남은 시간" : "상담 상태";
    if (!sending && !uncertain)
      status.textContent = window.state === "open" ? "" : window.message;
    complete.hidden =
      booking.status !== "confirmed" || booking.youth_id !== session.user.id;
    complete.disabled =
      sending || uncertain || Date.now() < new Date(booking.slot.start_at);
    report.hidden = booking.status !== "completed";
  }
  // 줄이 바뀐 말풍선은 오른쪽이 비어 보여서, 가장 긴 줄에 맞춰 폭을 줄인다
  function fitBubbles() {
    const bubbles = [...host.querySelectorAll(".r-chat-line p")];
    bubbles.forEach((bubble) => (bubble.style.width = ""));
    const widths = bubbles.map((bubble) => {
      const range = document.createRange();
      range.selectNodeContents(bubble);
      const lines = [...range.getClientRects()];
      if (!lines.length) return "";
      const style = getComputedStyle(bubble);
      const longest = Math.max(...lines.map((l) => l.right)) - Math.min(...lines.map((l) => l.left));
      return `${Math.ceil(longest + parseFloat(style.paddingLeft) + parseFloat(style.paddingRight)) + 1}px`;
    });
    bubbles.forEach((bubble, i) => (bubble.style.width = widths[i]));
  }
  window.addEventListener("resize", fitBubbles);
  document.fonts?.ready.then(fitBubbles);
  function render() {
    const near =
      window.innerHeight + window.scrollY >=
      document.documentElement.scrollHeight - 250;
    host.replaceChildren();
    for (const m of [...seen.values()].sort(
      (a, b) => new Date(a.created_at) - new Date(b.created_at),
    )) {
      const row = document.createElement("div");
      row.className =
        "r-chat-line" + (m.sender_id === session.user.id ? " mine" : "");
      const message = text("p", m.content);
      const time = text("small", clock(m.created_at));
      if (m.sender_id === session.user.id) row.append(time, message);
      else row.append(message, time);
      host.append(row);
    }
    if (!seen.size)
      host.append(
        text(
          "p",
          "아직 대화가 없어요. 상담 시간에 질문을 보내보세요.",
          "r-app-message",
        ),
      );
    fitBubbles();
    if (near) host.lastElementChild?.scrollIntoView({ block: "nearest" });
  }
  function add(m) {
    if (m?.id == null || typeof m.content !== "string") return;
    seen.set(String(m.id), m);
    render();
  }
  async function reload() {
    if (refreshing) return;
    refreshing = true;
    try {
      const current = await bookingsApi.getBooking(id);
      if (
        !current ||
        ![current.youth_id, current.expert_id].includes(session.user.id)
      )
        throw Error("상담 접근 권한을 확인할 수 없어요.");
      booking = current;
      const rows = await api.getMessages(id);
      rows.forEach((m) => seen.set(String(m.id), m));
      render();
      update();
    } catch (error) {
      status.textContent = error.message;
    } finally {
      refreshing = false;
    }
  }
  const stop = api.subscribeMessages(id, add);
  await reload();
  refresh.onclick = reload;
  input.oninput = update;
  $("#r-attach").remove(); // 상담방은 글 메시지만 지원한다
  form.classList.add("r-text-only");
  await mountSocial("chat", (box) => actions.before(box));
  form.onsubmit = async (event) => {
    event.preventDefault();
    const content = input.value.trim();
    if (!allowed() || sending || uncertain || !content) return;
    sending = true;
    const old = new Set(seen.keys());
    update();
    try {
      const sent = await api.sendMessage(id, content);
      add(sent);
      input.value = "";
    } catch (error) {
      try {
        const rows = await api.getMessages(id);
        const delivered = rows.find(
          (m) =>
            !old.has(String(m.id)) &&
            m.sender_id === session.user.id &&
            m.content === content,
        );
        rows.forEach((m) => seen.set(String(m.id), m));
        render();
        if (delivered) input.value = "";
        else say(error.message);
      } catch {
        uncertain = true;
        status.textContent =
          "전송 여부를 확인하지 못했어요. 중복 전송을 막기 위해 새로고침 후 확인해주세요.";
      }
    } finally {
      sending = false;
      update();
    }
  };
  complete.onclick = async () => {
    if (complete.disabled) return;
    if (
      !(await confirmAction(
        "상담을 완료하면 보관 중인 포인트가 베테랑에게 전달됩니다. 완료할까요?",
        "상담 완료",
      ))
    )
      return;
    complete.disabled = true;
    try {
      await bookingsApi.completeBooking(id);
      await reload();
    } catch (error) {
      say(error.message);
      await reload();
    }
  };
  const timer = setInterval(update, 1000),
    poll = setInterval(reload, 20000);
  window.addEventListener(
    "pagehide",
    () => {
      clearInterval(timer);
      clearInterval(poll);
      stop();
    },
    { once: true },
  );
  update();
}
export async function startApp() {
  const app = $(".r-app");
  const load = text("p", "불러오는 중…", "r-app-loading");
  document.body.append(load);
  try {
    const run = {
      home,
      experts,
      "expert-booking": profile,
      booking,
      matching,
      notes,
      "note-detail": detail,
      mypage,
      chat,
    }[page];
    if (!run) throw Error("화면을 찾을 수 없어요.");
    await run();
    if (page !== "home") document.body.classList.add("mobile-live");
    const { applyFinalMetrics } = await import(
      "./mobile-design-tokens.js"
    );
    await applyFinalMetrics().catch(() => {});
  } catch (error) {
    const main = $("#main");
    if (main)
      errorPanel(main, error.message || "화면을 불러오지 못했어요.", () =>
        location.reload(),
      );
    if (page === "chat") {
      $(".r-header h1").textContent = "상담 채팅";
      $(".r-chat-subtitle").textContent = "";
      $(".r-time-left").replaceChildren();
    }
  } finally {
    app.style.visibility = "";
    load.remove();
  }
}

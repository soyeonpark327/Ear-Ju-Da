import { inVeteranFlow } from "./veteran-navigation.js";
import { art } from "./art.js";
import { avatar, escape, goLogin, init, money, route, status } from "./ui.js";
import { reviewApi, reviewCard, starsRow } from "./review-form.js";
init();
const params = new URLSearchParams(location.search);
const list = document.getElementById("reviews-list");
// 한 베테랑의 후기 화면은 시안처럼 하단 탭 대신 예약 버튼이 온다
const profileView = params.get("expert") && params.get("mine") !== "1" && !inVeteranFlow;
if (profileView) delete document.body.dataset.tab;
const title = (text) => {
  document.querySelector(".page-header h1").textContent = text;
  document.title = `${text} | 이어주다`;
};
// ?expert=베테랑id → 그 베테랑 후기만, ?mine=1 → 내가 받은 후기(베테랑), 없으면 전체 최근 후기
async function expertReviews(api) {
  let id = params.get("expert");
  if (params.get("mine") === "1") {
    const user = await (await import("../api/auth.js")).getCurrentUser();
    if (!user) return goLogin();
    id = user.id;
    title("받은 후기");
  }
  const [rows, expert] = await Promise.all([
    api.getReviews(id),
    import("../api/experts.js").then((e) => e.getExpert(id)).catch(() => null),
  ]);
  list.replaceChildren(...rows.map(reviewCard));
  if (expert && profileView) {
    await expertProfile(expert, rows);
    return rows;
  }
  const average = rows.length ? rows.reduce((sum, r) => sum + r.rating, 0) / rows.length : 0;
  document.getElementById("reviews-lead").textContent = rows.length
    ? `평균 ★ ${average.toFixed(1)} · 후기 ${rows.length}개`
    : "";
  return rows;
}
// 시안의 "위원 프로필" 후기 탭. 숫자는 모두 실제 데이터만 쓴다
async function expertProfile(e, rows) {
  title("위원 프로필");
  const profile = route("expert-booking.html", { id: e.id });
  document.querySelector(".page-header a").href = profile;
  document.body.classList.add("expert-reviews");
  const notes = await import("../api/notes.js")
    .then((api) => api.getNotes())
    .then((all) => all.filter((n) => n.author_id === e.id).length)
    .catch(() => 0);
  const photo = avatar(e.avatar_url);
  const head = document.createElement("div");
  head.id = "expert-reviews-head";
  head.innerHTML = `<section class="v-profile"><div class="v-person"><span class="v-avatar">${photo ? `<img class="v-photo" src="${escape(photo)}" alt=""/>` : art("rev-person")}</span><div><h2>${escape(e.name)} <small>${art("rev-shield")}경력 인증</small></h2><p>${escape(e.headline)}</p></div></div><div class="v-tags">${(e.keywords || []).slice(0, 4).map((k) => `<span>${escape(k)}</span>`).join("")}</div><div class="v-stats"><div>완료 상담<b>${Number(e.completed_count) || 0}회</b></div><div>현장 경력<b>${Number(e.career_years) || 0}년</b></div><div>신뢰 등급<b>${escape(e.trust_label || "경력 인증")}</b></div></div></section><nav class="v-tabs"><a href="${escape(profile)}">소개</a><span aria-current="page">후기 <em>${rows.length}</em></span><a href="${escape(profile)}#expert-notes">오답노트 <em>${notes}</em></a></nav>${rows.length ? '<section class="v-summary"><div></div></section>' : ""}`;
  if (rows.length) {
    const average = rows.reduce((sum, r) => sum + r.rating, 0) / rows.length;
    const value = document.createElement("b");
    value.textContent = average.toFixed(1);
    const count = document.createElement("small");
    count.textContent = `후기 ${rows.length}개`;
    head.querySelector(".v-summary > div").append(starsRow(average, 18), value, count);
    const bar = document.createElement("div");
    bar.className = "v-filters";
    bar.innerHTML = `<button type="button" aria-pressed="true">전체 ${rows.length}</button><button type="button" class="v-sort" aria-label="후기 정렬"><span>최신순</span>${art("rev-sort")}</button>`;
    bar.lastElementChild.onclick = (event) => {
      const label = event.currentTarget.firstElementChild;
      label.textContent = label.textContent === "최신순" ? "오래된순" : "최신순";
      list.append(...[...list.children].reverse());
    };
    list.before(bar);
  }
  document.getElementById("main").before(head);
  const book = document.createElement("footer");
  book.className = "v-book";
  book.innerHTML = `<div><b>${money(e.price_points)}P</b><small>1:1 채팅 상담</small></div><a href="${escape(route("expert-booking.html", { id: e.id, calendar: 1 }))}">상담 예약하기</a>`;
  document.getElementById("main").after(book);
}
async function recentReviews(api) {
  const rows = await api.getRecentReviews({ limit: 30 });
  list.replaceChildren(
    ...rows.map((r) => {
      const card = reviewCard(r);
      const a = document.createElement("a");
      a.className = "review-target";
      a.href = route("expert-booking.html", { id: r.expert_id });
      a.textContent = `${r.expert?.profiles?.name || "베테랑"} · ${r.expert?.industry || r.expert?.headline || "분야 미등록"}`;
      card.prepend(a);
      return card;
    }),
  );
  return rows;
}
async function load() {
  status("reviews-status", "후기를 불러오고 있어요.");
  document.querySelectorAll("#expert-reviews-head, .v-filters, .v-book").forEach((el) => el.remove());
  try {
    const api = await reviewApi();
    const one = (params.get("expert") || params.get("mine")) && api.getReviews;
    const rows = await (one ? expertReviews(api) : recentReviews(api));
    if (rows) status("reviews-status", rows.length ? "" : "아직 후기가 없어요.");
  } catch (e) {
    status("reviews-status", e.message || "후기를 불러오지 못했어요.", load);
  }
}
load();

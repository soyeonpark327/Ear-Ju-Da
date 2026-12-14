import { inVeteranFlow } from "./veteran-navigation.js";
import { goLogin, init, route, status } from "./ui.js";
import { reviewApi, reviewCard } from "./review-form.js";
init();
const params = new URLSearchParams(location.search);
const list = document.getElementById("reviews-list");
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
  if (expert && !inVeteranFlow) title(`${expert.name} 후기`);
  const average = rows.length ? rows.reduce((sum, r) => sum + r.rating, 0) / rows.length : 0;
  document.getElementById("reviews-lead").textContent = rows.length
    ? `평균 ★ ${average.toFixed(1)} · 후기 ${rows.length}개`
    : "";
  list.replaceChildren(...rows.map(reviewCard));
  if (expert && !inVeteranFlow) {
    document.querySelector(".page-header a").href = route("expert-booking.html", { id });
    const book = document.createElement("a");
    book.className = "primary full reviews-book";
    book.href = route("expert-booking.html", { id, calendar: 1 });
    book.textContent = "상담 예약하기";
    list.after(book);
  }
  return rows;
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
  document.querySelector(".reviews-book")?.remove();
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

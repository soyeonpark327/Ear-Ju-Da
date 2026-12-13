import {
  inVeteranFlow, mountVeteranNavigation, veteranRoute, veteranTab,
} from "./veteran-navigation.js?v=1";
import { demo, init, status } from "./ui.js?v=engagement-2";
import {
  $,
  services,
  card,
  loginRequired,
  isParticipant,
} from "./consultation-ui.js?v=veteran-1";
init();
let rows = [],
  me,
  filter = "all",
  loading = false;
let veteran = false;
function render() {
  const shown = rows.filter((b) => filter === "all" || b.status === filter);
  $("consultations-list").replaceChildren(...shown.map((b) => card(b, me, veteran ? veteranRoute : undefined)));
  status(
    "consultations-status",
    shown.length
      ? ""
      : veteran
        ? "해당하는 상담이 없어요. 상담 일정에서 가능한 시간을 열어보세요."
        : "해당하는 상담이 없어요. 상담 예약하기에서 베테랑을 만나보세요.",
  );
}
async function load() {
  if (loading) return;
  $("consultations-list").replaceChildren();
  loading = true;
  $("consultations-refresh").disabled = true;
  status("consultations-status", "상담 목록을 불러오고 있어요.");
  try {
    const api = await services();
    me = await api.getCurrentUser();
    const filters = document.querySelector(".consultation-filters");
    const tools = document.querySelector(".consultation-tools");
    filters.hidden = tools.hidden = !me;
    $("consultations-status").classList.toggle("consultation-login-state", !me);
    if (!me) {
      loginRequired("consultations-status");
      return;
    }
    if (!veteran && (demo
      ? inVeteranFlow && new URLSearchParams(location.search).get("role") === "veteran"
      : (await api.getMyProfile())?.role === "veteran")) {
      veteran = true;
      mountVeteranNavigation({ active: "schedule" });
      const schedule = $("consultations-book");
      schedule.href = veteranTab("schedule");
      schedule.textContent = "상담 가능 시간 설정";
    }
    rows = (await api.getMyBookings()).filter((b) => isParticipant(b, me));
    render();
  } catch (e) {
    status(
      "consultations-status",
      e.message || "상담 목록을 불러오지 못했어요.",
      load,
    );
  } finally {
    loading = false;
    $("consultations-refresh").disabled = false;
  }
}
document.querySelectorAll("[data-filter]").forEach(
  (button) =>
    (button.onclick = () => {
      filter = button.dataset.filter;
      document
        .querySelectorAll("[data-filter]")
        .forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
      if (me) render();
    }),
);
$("consultations-refresh").onclick = load;
load();

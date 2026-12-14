// Presentation context only. Each destination keeps its own access checks.
import { pageName } from "./mode.js";
const params = new URLSearchParams(location.search);
const page = pageName();
// 베테랑만 쓰는 화면은 주소에 from이 없어도 베테랑 탭을 보여준다
const VETERAN_ONLY = ["my-notes", "note-editor", "expert-setup", "expert-schedule"];
export const inVeteranFlow = params.get("from") === "veteran" || VETERAN_ONLY.includes(page);
const demo = params.get("demo") === "1";

export function veteranRoute(page, values = {}) {
  const url = new URL(page, location.href);
  url.searchParams.set("from", "veteran");
  if (demo) {
    url.searchParams.set("demo", "1");
    url.searchParams.set("role", "veteran");
  }
  for (const [key, value] of Object.entries(values)) url.searchParams.set(key, value);
  return url.href;
}

export function veteranTab(tab) {
  const url = new URL("veteran-preview.html", location.href);
  if (demo) url.searchParams.set("demo", "1");
  url.searchParams.set("screen", tab);
  return url.href;
}

const tabs = [
  ["home", "홈", "tab-home-idle", "tab-home"],
  ["schedule", "일정", "tab-schedule", "tab-schedule-active"],
  ["income", "수익", "tab-income", "tab-income-active"],
  ["mypage", "마이", "tab-mypage", "tab-mypage-active"],
];

export function mountVeteranNavigation({ active, back = veteranTab(active) }) {
  document.body.classList.add("app-skin", "has-tabbar", "veteran-subpage");

  const backLink = document.querySelector(".page-header > a");
  if (backLink) {
    backLink.removeAttribute("data-route");
    backLink.href = back;
    backLink.setAttribute("aria-label", "이전 베테랑 화면으로 돌아가기");
    const arrow = document.createElement("img");
    arrow.src = "../assets/veteran/icons/back.svg";
    arrow.alt = "";
    backLink.replaceChildren(arrow);
  }

  const nav = document.createElement("nav");
  nav.className = "r-bottom-navigation";
  nav.setAttribute("aria-label", "베테랑 하단 메뉴");
  for (const [tab, label, idle, selected] of tabs) {
    const link = document.createElement("a");
    link.href = veteranTab(tab);
    if (tab === active) link.setAttribute("aria-current", "page");
    const icon = document.createElement("img");
    icon.alt = "";
    icon.src = `../assets/veteran/icons/${tab === active ? selected : idle}.svg`;
    link.append(icon, label);
    nav.append(link);
  }
  document.querySelector(".r-bottom-navigation")?.remove();
  document.body.append(nav);
}

if (inVeteranFlow) {
  const sections = {
    points: "income",
    reviews: "income",
    notifications: "home",
    "my-notes": "mypage",
    "note-editor": "mypage",
    "expert-setup": "mypage",
    "account-settings": "mypage",
    favorites: "mypage",
    library: "mypage",
    report: "schedule",
    "booking-manage": "schedule",
    "expert-schedule": "schedule",
  };
  if (sections[page]) {
    mountVeteranNavigation({
      active: sections[page],
      back: page === "note-editor"
        ? veteranRoute("my-notes.html")
        : ["report", "booking-manage"].includes(page)
          ? veteranRoute("consultations.html")
          : ["favorites", "library"].includes(page)
            ? veteranRoute("account-settings.html")
            : undefined,
    });
  }
}

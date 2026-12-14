// 기존 화면에 새 디자인과 같은 하단 탭을 붙인다. <body class="app-skin" data-tab="consultations">
import { inVeteranFlow } from "./veteran-navigation.js";
const tab = document.body.dataset.tab;
// 예전 화면의 글자 화살표를 새 디자인 화살표로
const backLink = document.querySelector(".page-header > a");
if (backLink?.textContent.trim() === "〈") {
  const arrow = document.createElement("img");
  arrow.src = "../assets/veteran/icons/back.svg";
  arrow.alt = "";
  backLink.replaceChildren(arrow);
}
if (tab && !inVeteranFlow && !document.body.classList.contains("veteran-subpage")) {
  const demo = new URLSearchParams(location.search).get("demo") === "1";
  const items = [
    ["home", "홈", '<path d="m3 10 9-8 9 8v12h-6v-8H9v8H3Z"/>'],
    ["notes", "오답노트", '<path d="M8 2v4m5-4v4m5-4v4M19 17l-5 5H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v9l-2 2Zm-5 5v-5a2 2 0 0 1 2-2h5M7 10h10M7 14h5"/>'],
    ["consultations", "상담", '<path d="M21.5 11.5a10 10 0 0 1-14.8 8.8L2 22l1.6-4.8A10 10 0 1 1 21.5 11.5Z"/>'],
    ["mypage", "마이", '<circle cx="12" cy="7" r="5"/><path d="M3 22a9 9 0 0 1 18 0"/>'],
  ];
  const nav = document.createElement("nav");
  nav.className = "r-bottom-navigation";
  nav.setAttribute("aria-label", "하단 메뉴");
  nav.innerHTML = items
    .map(
      ([page, label, paths]) =>
        `<a href="${page}.html${demo ? "?demo=1" : ""}"${page === tab ? ' aria-current="page"' : ""}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg><span>${label}</span></a>`,
    )
    .join("");
  document.body.append(nav);
  document.body.classList.add("has-tabbar");
}

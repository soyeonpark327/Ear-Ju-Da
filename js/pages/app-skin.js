// 기존 화면에 새 디자인과 같은 하단 탭을 붙인다. <body class="app-skin" data-tab="consultations">
import { inVeteranFlow } from "./veteran-navigation.js";
import { art, bottomTabs } from "./art.js";
const tab = document.body.dataset.tab;
// 예전 화면의 글자 화살표를 새 디자인 화살표로
const backLink = document.querySelector(".page-header > a");
if (backLink?.textContent.trim() === "〈") {
  backLink.innerHTML = art("back");
}
if (tab && !inVeteranFlow && !document.body.classList.contains("veteran-subpage")) {
  const demo = new URLSearchParams(location.search).get("demo") === "1";
  document.body.insertAdjacentHTML(
    "beforeend",
    bottomTabs(tab, (page) => `${page}.html${demo ? "?demo=1" : ""}`),
  );
  document.body.classList.add("has-tabbar");
}

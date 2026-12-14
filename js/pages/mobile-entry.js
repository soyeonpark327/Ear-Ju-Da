import "./senior.js";
import { renderReference } from "./mobile-views.js";
const demo = new URLSearchParams(location.search).get("demo") === "1";
if (renderReference({ live: !demo }) && !demo) {
  const { startApp } = await import("./mobile-app.js");
  await startApp();
}

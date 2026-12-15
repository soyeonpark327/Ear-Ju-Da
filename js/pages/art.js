// 디자이너 피그마 "최종"에서 내려받은 원본 아이콘. 크기는 시안 값 그대로 쓰고 늘리거나 줄이지 않는다.
const SIZE = {
  "back": [23.0, 23.0],
  "bar1": [44.0, 25.0],
  "bar2": [40.2, 25.0],
  "bar3": [41.6, 27.8],
  "bar4": [17.2, 11.0],
  "bar5": [36.2, 21.0],
  "bar6": [28.8, 22.0],
  "bar7": [28.8, 22.0],
  "bell": [24.0, 24.0],
  "book-call": [40.0, 40.0],
  "book-chat": [20.0, 20.0],
  "book-protect": [11.7, 13.16],
  "book-warning": [20.0, 20.0],
  "btn-calendar": [10.0, 14.0],
  "btn-review": [14.0, 14.0],
  "cal-heading": [14.0, 16.0],
  "cal-next": [20.0, 20.0],
  "cal-prev": [20.0, 20.0],
  "cat-contract": [23.0, 34.0],
  "cat-data": [21.0, 27.71],
  "cat-funding": [28.0, 28.0],
  "cat-global": [25.69, 25.69],
  "cat-ip": [21.0, 27.56],
  "cat-labor": [28.0, 28.0],
  "cat-license": [19.0, 30.87],
  "cat-marketing": [32.0, 32.0],
  "cat-sales": [26.0, 28.0],
  "cat-tax": [25.0, 36.0],
  "ch-dot": [10.0, 10.0],
  "ch-info": [14.0, 14.0],
  "ch-radio-on": [22.0, 22.0],
  "ch-radio": [22.0, 22.0],
  "chat-back": [33.0, 33.0],
  "chat-corner": [11.08, 11.05],
  "chat-pdf": [18.67, 20.13],
  "check": [20.0, 20.0],
  "chevron-more": [21.0, 20.13],
  "count-chevron": [14.0, 14.0],
  "doc": [13.5, 15.54],
  "lock": [10.8, 13.95],
  "login-chevron": [7.0, 12.0],
  "login-eye": [18.67, 13.67],
  "login-logo": [15.83, 15.83],
  "login-shield": [14.83, 18.5],
  "my-chevron": [9.0, 16.0],
  "my-clipboard": [21.68, 24.23],
  "my-history-chevron": [8.75, 16.0],
  "my-lock": [10.05, 12.55],
  "my-menu-chevron": [6.5, 11.0],
  "my-profile": [51.0, 51.0],
  "my-room-lock1": [13.5, 13.57],
  "my-room-lock2": [3.5, 6.2],
  "nav-chat": [24.0, 24.0],
  "nav-home": [18.0, 18.0],
  "nav-note": [13.5, 16.5],
  "nav-user": [20.0, 20.0],
  "note-x": [24.0, 24.0],
  "pbar1": [44.0, 25.0],
  "pbar2": [40.2, 25.0],
  "pbar3": [41.6, 27.8],
  "pbar4-profile": [41.6, 19.8],
  "pbar4": [41.6, 19.8],
  "pbar5": [44.0, 25.0],
  "pbar6": [40.2, 25.0],
  "plus": [16.0, 16.0],
  "rev-back": [9.2, 17.2],
  "rev-call": [11.15, 11.16],
  "rev-chat": [9.7, 8.55],
  "rev-like": [12.25, 11.78],
  "rev-person": [21.0, 22.17],
  "rev-shield": [8.3, 10.3],
  "rev-sort": [8.4, 4.9],
  "rev-star12-off": [9.1, 8.65],
  "rev-star12": [9.1, 8.65],
  "rev-star18": [13.65, 12.97],
  "search": [18.0, 18.0],
  "send": [24.0, 24.0],
  "sparkle-20": [20.0, 21.5],
  "sparkle-40": [40.0, 43.0],
  "sparkle-home": [24.0, 24.0],
  "step-bang": [1.52, 6.93],
  "step-check": [9.21, 6.77],
  "step-paper": [10.08, 11.16],
  "step-x": [7.6, 7.6],
};
export const art = (name, cls = "") =>
  `<img class="r-art r-art-${name}${cls ? " " + cls : ""}" src="../assets/design/${name}.svg" width="${SIZE[name][0]}" height="${SIZE[name][1]}" alt="" aria-hidden="true"/>`;

// 경력 막대: 시안처럼 조각 그림을 이어 붙인다. [그림, 왼쪽, 위]
const BARS = {
  long: [114.2, 17, ["bar1", 0, -4], ["bar2", 42, -4], ["bar3", 80, -5.4]],
  short: [79.8, 14, ["bar4", 0, 3], ["bar5", 19, -3], ["bar6", 57, -4]],
  short2: [79.8, 14, ["bar4", 0, 3], ["bar5", 19, -3], ["bar7", 57, -4]],
  profile: [
    270.2, 17, ["pbar1", 0, -4], ["pbar2", 42, -4], ["pbar3", 80, -5.4], ["pbar5", 118, -4],
    ["pbar6", 160, -4], ["pbar3", 198, -5.4], ["pbar4-profile", 236, 2.6],
  ],
};
export const bars = (kind = "long") => {
  const [w, h, ...parts] = BARS[kind];
  return `<span class="r-bars" style="width:${w}px;height:${h}px" aria-hidden="true">${parts
    .map(([name, x, y]) => art(name).replace("<img ", `<img style="left:${x}px;top:${y}px" `))
    .join("")}</span>`;
};

// 하단 탭: 새 화면과 예전 화면이 같은 아이콘을 쓴다
export const bottomTabs = (current, href) =>
  `<nav class="r-bottom-navigation" aria-label="하단 메뉴">${[
    ["home", "홈", "nav-home"],
    ["notes", "오답노트", "nav-note"],
    ["consultations", "상담", "nav-chat"],
    ["mypage", "마이", "nav-user"],
  ]
    .map(
      ([page, label, name]) =>
        `<a href="${href(page)}"${page === current ? ' aria-current="page"' : ""}><i>${art(name)}</i><span>${label}</span></a>`,
    )
    .join("")}</nav>`;

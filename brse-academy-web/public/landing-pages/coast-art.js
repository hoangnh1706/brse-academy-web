// Original coastal railway illustration. Each plane has its own depth and travel.
function buildIllustration() {
  const svg = document.querySelector("#sky");
  let seed = 9238;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
  const path = (d, c, extra = "") =>
    '<path d="' + d + '" fill="' + c + '" ' + extra + "/>";
  const line = (d, c, w = 1) =>
    path(d, "none", 'stroke="' + c + '" stroke-width="' + w + '"');
  const rect = (x, y, w, h, c, r = 0) =>
    '<rect x="' +
    x +
    '" y="' +
    y +
    '" width="' +
    w +
    '" height="' +
    h +
    '" rx="' +
    r +
    '" fill="' +
    c +
    '"/>';
  const oval = (x, y, w, h, c) =>
    '<ellipse cx="' +
    x +
    '" cy="' +
    y +
    '" rx="' +
    w +
    '" ry="' +
    h +
    '" fill="' +
    c +
    '"/>';
  const group = (x, y, s, body) =>
    '<g transform="translate(' +
    x +
    " " +
    y +
    ") scale(" +
    s +
    ')">' +
    body +
    "</g>";
  const grad = (id, colors) =>
    '<linearGradient id="' +
    id +
    '" x2="0" y2="1">' +
    colors
      .map(
        (c, i) =>
          '<stop offset="' +
          i / (colors.length - 1) +
          '" stop-color="' +
          c +
          '"/>',
      )
      .join("") +
    "</linearGradient>";
  const layer = (id, body) => '<g id="' + id + '">' + body + "</g>";
  function cloud(x, y, s) {
    let piles = "";
    for (let i = 0; i < 44; i++) {
      const a = rand() * 380,
        h = Math.sin((a / 380) * Math.PI) ** 2 * (40 + rand() * 75);
      piles += oval(a, -h * 0.54, 26 + rand() * 51, h * 0.68 + 4, "#fff9e9");
    }
    return group(
      x,
      y,
      s,
      piles +
        path("M-89 0Q130 -30 445 -5L536 2H-89", "#fff9e9") +
        path(
          "M30 1Q111 -9 141 -48Q168 -32 207 -42Q242 -83 280 -38Q303 -40 331 -15L429 1",
          "#f8e7d6",
        ) +
        path("M-30 2L480 0L259 12Z", "#ffefdb"),
    );
  }
  function ridge(y, amp, c, phase) {
    return path(
      "M-600 1100" +
        many(450, (i) => {
          const x = i * 7 - 600;
          return (
            "L" +
            x +
            " " +
            (y +
              amp *
                (0.53 * Math.sin(x / 132 + phase) +
                  0.22 * Math.cos(x / 44) +
                  0.12 * Math.sin(x / 21)) +
              rand() * 6)
          );
        }) +
        "V1100Z",
      c,
    );
  }
  const mountain =
    path(
      "M387 615Q797 541 1010 338L1081 273 1108 276 1127 269 1156 274 1173 271Q1375 487 1760 581L1754 700H387Z",
      "url(#rock)",
    ) +
    path(
      "M1119 277L1173 271Q1375 487 1760 581L1412 552 1267 493 1178 364 1205 424 1146 337 1155 401 1118 349 1075 410Z",
      "#56789a",
    ) +
    path(
      "M866 450L1010 338 1081 273 1108 276 1127 269 1156 274 1173 271Q1251 355 1332 412L1276 389 1264 390 1229 354 1255 399 1233 383 1190 328 1208 376 1170 342 1163 358 1139 308 1119 360 1108 343 1050 412 1074 353 1024 389 1048 350 987 414 1000 385 956 425 971 397Z",
      "#fff8e8",
    ) +
    path(
      "M1127 269L1156 274 1173 271 1255 351 1220 329 1184 309 1204 341 1170 316 1163 342 1141 301 1120 348 1115 318 1092 350Z",
      "#c7dbe0",
    ) +
    many(38, () => {
      const x = 960 + rand() * 300,
        y = 345 + Math.abs(x - 1120) * 0.56 + rand() * 63;
      return path(
        "M" +
          x +
          " " +
          y +
          "l" +
          ((x - 1120) * 0.42 - 22) +
          " " +
          (25 + rand() * 34) +
          " 8 -5Z",
        rand() > 0.5 ? "#fff2dc88" : "#4c739555",
      );
    });
  function village() {
    return many(92, (i) => {
      const x = i * 22 - 230,
        y = 609 + Math.sin(i * 0.54) * 9 + rand() * 25,
        w = 14 + rand() * 34,
        h = 11 + rand() * 24;
      return (
        rect(x, y - h, w, h, "#c6cebb") +
        path(
          "M" + (x - 4) + " " + (y - h) + "l8 -8h" + w + "l4 8Z",
          rand() > 0.4 ? "#416277" : "#bf7958",
        ) +
        rect(x + 5, y - h + 4, w * 0.5, 5, "#516d79")
      );
    });
  }
  function pole(x, y, s) {
    return group(
      x,
      y,
      s,
      rect(-6, -464, 13, 471, "#213c49") +
        rect(-6, -464, 3, 462, "#587077") +
        rect(-53, -439, 106, 6, "#1b3443") +
        rect(-22, -391, 94, 5, "#233d4c") +
        many(
          5,
          (i) =>
            rect(i * 24 - 49, -451, 5, 12, "#263b49", 2) +
            rect(i * 24 - 51, -448, 9, 4, "#445c68"),
        ) +
        line(
          "M-45 -436L0 -399 47 -436M0 -340L65 -388M-98 -207H35L0 -255M-98 -207L0 -170",
          "#223b46",
          4,
        ) +
        rect(-20, -337, 20, 43, "#365260", 3) +
        rect(-20, -331, 20, 3, "#172f41") +
        rect(6, -344, 16, 34, "#294753", 3) +
        rect(-7, -146, 15, 28, "#e4b557") +
        rect(-7, -139, 15, 7, "#283846") +
        rect(-7, -120, 15, 5, "#192e3b"),
    );
  }
  function car() {
    return rect(5,-28,380,21,"#344355",6)+
      rect(383,-108,16,84,"#243747",4)+
      rect(0,-126,389,108,"#edf2fa",10)+
      rect(0,-125,385,8,"#fff",5)+
      rect(0,-56,389,6,"#13528c")+
      rect(1,-29,386,3,"#809ab6")+
      many(11,i=>rect(22+i*32,-102,21,32,"url(#glass)",5))+
      many(4,i=>oval(40+i%2*30+Math.floor(i/2)*272,-8,11,11,"#29394a"));
  }
  const cab =
    path("M-12 -126H18C91 -125 98 -76 158 -64Q222 -52 222 -27Q220 -16 193 -16H-12Z","#eff4fc")+
    path("M40 -116Q86 -108 119 -79L96 -75Z","#193653")+
    path("M28 -109L83 -77H28Z","#345477")+
    path("M-12 -56H22Q78 -56 158 -34Q74 -50 10 -50H-12Z","#13528c")+
    path("M114 -60L171 -40L135 -47Z","#123454")+
    oval(144,-47,8,3,"#fff6c5")+
    path("M-12 -27L210 -19L194 -15H-12Z","#9cb1c8");
  const train =
    many(15, (i) => group(396 * (i - 12), 0, 1, car())) + group(1178, 0, 1, cab);
  function foliage(x, y, s, base, light) {
    return group(
      x,
      y,
      s,
      many(44, () => {
        let a = rand() * 6.28,
          r = rand() * 73;
        return oval(
          Math.cos(a) * r,
          Math.sin(a) * r * 0.7,
          9 + rand() * 20,
          9 + rand() * 14,
          base,
        );
      }) +
        many(56, () => {
          let a = rand() * 3.14,
            r = rand() * 75;
          return oval(
            Math.cos(a) * r,
            -Math.sin(a) * r * 0.78,
            2 + rand() * 7,
            1 + rand() * 4,
            light,
          );
        }),
    );
  }
  const branch =
    path(
      "M1670 54Q1500 133 1445 211L1260 251 1180 312 1273 260 1399 254 1330 318 1236 364 1349 334 1469 236Q1527 183 1660 167Z",
      "#533843",
    ) +
    line(
      "M1430 229Q1342 204 1263 214M1533 158L1410 146 1366 128M1378 287L1265 314M1510 200L1491 314 1455 358",
      "#533843",
      6,
    ) +
    many(27, (i) => {
      const x = 1180 + rand() * 430,
        y = 268 - (x - 1240) * 0.34 + rand() * 142 - 71;
      return group(
        x,
        y,
        0.6 + rand() * 0.75,
        many(22, () => {
          const bx = rand() * 86 - 43,
            by = rand() * 68 - 34;
          return oval(
            bx,
            by,
            rand() * 11 + 3,
            rand() * 9 + 4,
            ["#ff9896", "#ffb8a5", "#ef8582", "#ffd1b4", "#ffe3cb"][
              Math.floor(rand() * 5)
            ],
          );
        }),
      );
    });
  const sea =
    rect(-600, 623, 2900, 460, "url(#ocean)") +
    many(410, () => {
      const x = rand() * 2240 - 320,
        y = 625 + rand() * 250;
      return rect(
        x,
        y,
        rand() * 67 + 4,
        rand() * 2 + 0.3,
        rand() > 0.6 ? "#fff3ce9c" : "#17799955",
        1,
      );
    }) +
    many(100, () => {
      const y = rand() * 180;
      return rect(
        955 + (rand() - 0.5) * (y + 95),
        625 + y,
        rand() * 38,
        rand() * 3,
        "#ffebae",
        2,
      );
    }) +
    many(6, (i) =>
      group(
        i * 260 + 14,
        641 + rand() * 72,
        0.4 + rand() * 0.85,
        path("M0 0h35l-6 6H6Z", "#2c5968") +
          path("M16 -33V-3H1Z", "#fff7de") +
          line("M17 0v-35", "#47555d", 1.5),
      ),
    );
  const bridge =
    rect(-800, 0, 3400, 37, "#273c46") +
    rect(-800, 4, 3400, 5, "#c78a55") +
    rect(-800, 17, 3400, 3, "#577074") +
    many(23, (i) =>
      group(
        i * 160 - 800,
        36,
        1,
        path("M0 0V116H160V0H148V87L12 0H0L148 99H12V0Z", "#244252") +
          line("M12 96L148 0", "#324d56", 8),
      ),
    ) +
    rect(-800, 137, 3400, 12, "#172d3d") +
    many(8, (i) => rect(i * 480 - 640, 145, 42, 320, "#162d3e"));
  const fields =
    path(
      "M-500 775Q30 717 334 896Q877 1040 1320 889Q1570 717 2180 792V1170H-500Z",
      "#183e48",
    ) +
    many(30, (i) => {
      let x = i * 83 - 370;
      return foliage(
        x,
        996 - Math.min(185, Math.pow((x - 800) / 61, 2)),
        0.7 + rand() * 0.66,
        "#174747",
        "#39735b",
      );
    }) +
    many(1400, () => {
      let x = rand() * 2120 - 260,
        y = 1060 - Math.min(160, Math.pow((x - 800) / 59, 2)) + rand() * 80,
        h = rand() * 110;
      return (
        path(
          "M" +
            x +
            " " +
            y +
            "q-6 -30 " +
            -h * 0.52 +
            " -" +
            h +
            "l" +
            (h * 0.42 + 8) +
            " " +
            h +
            "Z",
          rand() > 0.48 ? "#102e3a" : "#245643",
        ) +
        (rand() > 0.83
          ? oval(
              x - h * 0.52,
              y - h,
              rand() * 5 + 2,
              3,
              rand() > 0.42 ? "#f4bd5d" : "#fff2c8",
            )
          : "")
      );
    });
  const wires =
    many(5, (i) =>
      group(
        i * 600 + 880,
        0,
        1,
        line(
          "M0 360Q290 458 600 360M-40 360Q252 476 560 360M38 360Q348 422 638 360M0 416Q241 529 600 416",
          "#253e52",
          1.8,
        ) + pole(0, 803, 1),
      ),
    ) +
    line("M782 581L2360 507M782 558L2360 484", "#314852", 2) +
    many(14, (i) =>
      rect(i * 124 + 782, 558 - i * 124 * 0.047, 1.4, 24, "#304451"),
    );
  svg.innerHTML =
    "<defs>" +
    grad("skyPaint", ["#78c3e5", "#b6e2ec", "#ffebc8", "#ffb47e"]) +
    grad("rock", ["#7397b6", "#91adc0", "#f7cdaf"]) +
    grad("ocean", ["#68b9c5", "#398ca3", "#154962"]) +
    grad("glass", ["#4d7a87", "#9aaea4", "#f1ac69"]) +
    '<linearGradient id="haze"><stop stop-color="#fff2d6" stop-opacity=".68"/><stop offset=".62" stop-color="#ffefd0" stop-opacity="0"/></linearGradient>' +
    '<linearGradient id="dusk" x2="0" y2="1"><stop stop-color="#172642"/><stop offset=".45" stop-color="#7c5d81"/><stop offset="1" stop-color="#ff9663"/></linearGradient></defs>' +
    rect(-1000, -150, 4000, 1250, "url(#skyPaint)") +
    layer(
      "twilight",
      rect(-1000, -150, 4000, 1250, "url(#dusk)") +
        many(150, () =>
          oval(rand() * 1900, rand() * 454, rand() * 1.6, 1.1, "#fff4d9"),
        ),
    ) +
    layer(
      "sun",
      oval(979, 317, 154, 154, "#fff1bb44") +
        oval(979, 317, 137, 137, "#fff3ce") +
        oval(979, 317, 125, 125, "#ffad6a"),
    ) +
    layer(
      "clouds",
      cloud(1230, 222, 1.4) +
        cloud(615, 324, 0.75) +
        cloud(-93, 210, 0.62) +
        cloud(335, 491, 0.93) +
        cloud(1540, 420, 0.7),
    ) +
    layer("fuji", mountain) +
    layer(
      "mist",
      cloud(1188, 463, 0.95) +
        cloud(555, 483, 0.57) +
        ridge(530, 73, "#7498a8", 0.2) +
        ridge(581, 49, "#477c91", 1.1) +
        village(),
    ) +
    layer("water", sea) +
    layer(
      "cape",
      path(
        "M-450 540L180 570 246 603 350 609 425 636 573 660 394 674H-450Z",
        "#327073",
      ) +
        path(
          "M2100 429L1590 538 1490 557 1450 603 1325 621 1266 640H2100Z",
          "#29636b",
        ),
    ) +
    rect(-300, -20, 2400, 1050, "url(#haze)") +
    layer(
      "birds",
      many(7, (i) =>
        group(
          655 + rand() * 234,
          128 + rand() * 104,
          0.5 + rand() * 0.62,
          line("M-14 -6Q-4 -5 0 0Q5 -9 14 -10", "#274b60", 2.7),
        ),
      ),
    ) +
    layer(
      "tracks",
      '<g transform="translate(0 841) skewY(-2.66)">' +
        bridge +
        '<defs><g id="cars">' +
        train +
        "</g></defs>" +
        layer(
          "train",
          '<use href="#cars"/><use href="#cars" x="-6510"/>',
        ) +
        "</g>",
    ) +
    layer("poles", wires) +
    layer("near", fields) +
    layer("branch", branch) +
    layer(
      "petals",
      many(22, () =>
        oval(
          rand() * 1080 + 590,
          rand() * 780 - 100,
          rand() * 6 + 3,
          3,
          "#ff9e92",
        ),
      ),
    );
  const el = (id) => document.getElementById(id);
  function place(id, x, y, z = 1) {
    el(id).setAttribute(
      "transform",
      "translate(" +
        x +
        " " +
        y +
        ") translate(980 560) scale(" +
        z +
        ") translate(-980 -560)",
    );
  }
  function draw(t, p, x, y, mobile) {
    const d = Math.min(1, p),
      pan = Math.sin(p * 1.28),
      z = 1 + d * 0.09 + Math.sin((p * Math.PI) / 2) ** 2 * 0.12;
    const spring = Math.max(0, 1 - Math.abs(p - 1) * 0.95);
    place(
      "branch",
      720 * (1 - spring) + x * 64 + Math.sin(t * 0.5) * 5,
      -120 * (1 - spring) + y * 49,
      1,
    );
    el("petals").style.opacity = spring;
    place("petals", Math.sin(t * 0.4) * 65 - 110, Math.sin(t * 0.29) * 140, 1);
    el("sun").lastChild.style.opacity = Math.max(0, 1 - p * 0.32);
    place(
      "sun",
      -pan * 54 + x * 4,
      Math.min(p, 2) * 73 - (p > 2 ? (p - 2) * 96 : 0),
    );
    el("twilight").style.opacity = Math.min(1, p * 0.27);
    el("glass").lastChild.setAttribute(
      "stop-color",
      p > 2.4 ? "#ffdf87" : "#f1ac69",
    );
    place(
      "clouds",
      Math.sin(t * 0.035) * 45 - pan * 80 + x * 9,
      y * 5 + d * 12,
    );
    place("fuji", -pan * 110 + x * 12, y * 7 + 12 * d, z);
    place("mist", -pan * 146 + x * 19, y * 10 + 16 * d, z);
    place(
      "water",
      Math.sin(t * 0.43) * 9 - pan * 165 + x * 20,
      y * 13 + 16 * d,
      z,
    );
    place("cape", -pan * 184 + x * 25, y * 16 + 18 * d, z);
    place(
      "birds",
      Math.sin(t * 0.07) * 142 + x * 23,
      Math.sin(t * 0.26) * 18 + y * 14,
    );
    place("tracks", x * 27 - pan * 110, y * 20 + d * 12, z);
    const run = (t * 38 + p * 330 + 1000) % 6510;
    el("train").setAttribute("transform", "translate(" + (run - 1080) + " 0)");
    place("poles", x * 35 - pan * 215, y * 23 + d * 15, z);
    place("near", x * 52 - pan * 135, y * 30 - d * 44, 1 + d * 0.11);
  }
  return { draw };
}

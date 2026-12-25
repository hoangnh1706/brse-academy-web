// Only mounted inside RequireSession. No public standalone practice document.
export const kaiwaDocument = `<!doctype html>
<html lang="vi">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>Kaiwa 15m · BrSEgo</title>
    <link rel="stylesheet" href="/kaiwa/style.css" />

    <script defer src="/kaiwa/bank.js"></script>
    <script defer src="/kaiwa/locale.js"></script>
    <script defer src="/kaiwa/app.js"></script>
  </head>
  <body class="antialiased">
    <header>
      <div class="wrap bar">
        <a class="brand" href="/study" target="_top" title="Trang chủ BrSEgo"
          ><span data-icon="AudioLines"></span>Kaiwa <b>15m</b></a
        >
        <nav>
          <button id="study" data-icon="Mic">Luyện tập</button
          ><button id="book" data-icon="BookOpen">Sổ tay</button>
        </nav>
        <div class="stats">
          <span title="Chuỗi ngày luyện tập" data-icon="Flame" id="days"></span
          ><span title="Số khung đã thuộc" data-icon="Layers" id="known"></span
          >
        </div>
      </div>
    </header>
    <main class="wrap">
      <div id="practice">
        <aside id="yesterday" hidden></aside>
        <section class="banner">
          <div class="eyebrow" data-icon="Clock3">15 phút mỗi ngày</div>
          <h1>Luyện nói hôm nay</h1>
          <div class="line">
            <strong id="clock"></strong
            ><button id="play" class="primary"></button
            ><button
              id="reset"
              aria-label="Đặt lại thời gian"
              data-icon="RotateCcw"
            ></button>
          </div>
        </section>
        <div id="steps"></div>
      </div>
      <div id="content"></div>
      <footer>
        <a href="/study" target="_top">← BrSEgo</a
        ><button id="challenge" data-icon="Trophy">Thử thách 4-3-2</button>
      </footer>
    </main>
    <dialog id="review" aria-labelledby="reviewTitle">
      <h2 id="reviewTitle">Ôn lại khung câu hôm qua</h2>
      <p>Nghe câu mẫu, sau đó tự nói lại trong một tình huống khác.</p>
      <div id="reviewSample"></div>
      <strong class="line" id="reviewTime"></strong>
      <button class="primary" id="reviewClose">Đóng</button>
    </dialog>
    <dialog id="modal">
      <button id="close" data-icon="X" aria-label="Đóng"></button>
      <h2>Thử thách 4-3-2</h2>
      <p>
        Kể cùng một câu chuyện trong 4 phút, 3 phút rồi 2 phút. Giữ đủ ý và giảm
        dần thời gian ngập ngừng.
      </p>
      <div id="round"></div>
      <strong id="counter"></strong>
      <div class="line">
        <button id="run" class="primary"></button
        ><button id="skip" class="outline">Vòng tiếp</button>
      </div>
    </dialog>
    <div role="status" id="toast" hidden></div>
  </body>
</html>`;

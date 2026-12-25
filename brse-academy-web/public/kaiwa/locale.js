// The standalone and embedded Kaiwa views follow the host site's preferences.
const uiLabels = {
  "Ban đầu tôi thấy dậy sớm rất khổ, nhưng giờ quen rồi.": [
    "早起きに慣れる",
    "Getting up early was tough at first, but now I’m used to it.",
  ],
  "Quá khứ dạng thường + んですが、今は + trạng thái hiện tại": [
    "普通形の過去＋んですが、今は＋現在の状態",
    "Plain past + んですが、今は + present state",
  ],
  "Gần đây tôi cố gắng tự nấu ăn.": [
    "最近の自炊",
    "Lately I’ve been trying to cook for myself.",
  ],
  "Động từ dạng từ điển hoặc ない + ようにしています": [
    "辞書形・ない形＋ようにしています",
    "Dictionary or ない form + ようにしています",
  ],
  "Tôi vừa họp xong.": ["会議の直後", "I just finished a meeting."],
  "Động từ dạng た + ばかりです": ["た形＋ばかりです", "た form + ばかりです"],
  "Nghe nhạc mình thích giúp tôi bình tâm lại.": [
    "好きな音楽と気持ち",
    "Listening to music I like helps me relax.",
  ],
  "Động từ dạng từ điển + と + kết quả tự nhiên": [
    "辞書形＋と＋自然な結果",
    "Dictionary form + と + natural result",
  ],
  "Nếu bạn thích thì mình cùng đi xem phim nhé?": [
    "映画への誘い",
    "Would you like to go see a movie together?",
  ],
  "Thân động từ bỏ ます + ませんか để mời": [
    "ます形の語幹＋ませんか（勧誘）",
    "ます stem + ませんか for an invitation",
  ],
  "Sáng nào tôi cũng dậy lúc sáu giờ.": [
    "朝の起床時間",
    "I get up at six every morning.",
  ],
  "Thân động từ + ます": ["動詞の語幹＋ます", "Verb stem + ます"],
  "Cho tôi xin trà nóng.": ["温かい飲み物の注文", "Hot tea, please."],
  "Danh từ + をください": ["名詞＋をください", "Noun + をください"],
  "Tôi học ở thư viện.": ["図書館での勉強", "I study at the library."],
  "Địa điểm + で + hành động": ["場所＋で＋動作", "Place + で + action"],
  "Hôm nay tôi rất vui.": ["今日の気持ち", "I’m very happy today."],
  "Tính từ đuôi い + です": ["い形容詞＋です", "い-adjective + です"],
  "Mình cùng về nhé.": ["一緒に帰る提案", "Let’s go home together."],
  "Thân động từ bỏ ます + ましょう": [
    "ます形の語幹＋ましょう",
    "ます stem + ましょう",
  ],
  "Tôi đánh răng rồi mới đi ngủ.": [
    "寝る前の習慣",
    "I brush my teeth before going to bed.",
  ],
  "Động từ dạng て + から": ["て形＋から", "て form + から"],
  "Tôi muốn thử ramen của quán này.": [
    "この店のラーメン",
    "I’d like to try this shop’s ramen.",
  ],
  "Động từ dạng て + みたいです": ["て形＋みたいです", "て form + みたいです"],
  "Tôi phải viết báo cáo chậm nhất là ngày mai.": [
    "レポートの期限",
    "I have to write my report by tomorrow.",
  ],
  "Đổi đuôi ない thành なければなりません": [
    "ない形の「ない」を「なければなりません」に変更",
    "Replace ない with なければなりません",
  ],
  "Thi đỗ, tôi thấy nhẹ cả người.": [
    "合格したときの気持ち",
    "I was relieved to pass the exam.",
  ],
  "Dạng て nêu lý do cảm thấy nhẹ nhõm": [
    "て形で安心した理由を表す",
    "Use the て form to explain your relief",
  ],
  "Đến ga thì nhắn mình nhé.": [
    "駅に着いたら連絡",
    "Message me when you get to the station.",
  ],
  "Động từ dạng た + ら": ["た形＋ら", "た form + ら"],
  "Dù bận, tôi cũng không thể cắt bớt giờ ngủ.": [
    "忙しさと睡眠時間",
    "Even when I’m busy, I can’t cut back on sleep.",
  ],
  "Mệnh đề dạng thường + からといって + điều không thể làm": [
    "普通形＋からといって＋できないこと",
    "Plain form + からといって + what you cannot do",
  ],
  "Chẳng gì ngon bằng bánh mì mới ra lò.": [
    "焼きたてのパン",
    "Nothing tastes as good as freshly baked bread.",
  ],
  "Danh từ + ほど + tính từ + ものはありません": [
    "名詞＋ほど＋形容詞＋ものはありません",
    "Noun + ほど + adjective + ものはありません",
  ],
  "Tôi sẽ liên hệ ngay khi chuẩn bị xong.": [
    "準備が整ったら連絡",
    "I’ll contact you as soon as I’m ready.",
  ],
  "Thân động từ bỏ ます + 次第": ["ます形の語幹＋次第", "ます stem + 次第"],
  "Tôi cứ bận tâm mãi về kết quả.": [
    "結果への不安",
    "I can’t stop thinking about the result.",
  ],
  "Dạng て hoặc で + しかたがありません": [
    "て・で形＋しかたがありません",
    "て or で form + しかたがありません",
  ],
  "Đã tiện đến gần đây rồi thì mình đi uống trà nhé.": [
    "近くでお茶に誘う",
    "Since we’re in the area, why don’t we get some tea?",
  ],
  "せっかく + mệnh đề + んだし để đề xuất": [
    "せっかく＋節＋んだし（提案）",
    "せっかく + clause + んだし for a suggestion",
  ],
  "Thiếu buổi đi dạo sáng là tôi chẳng thể bắt đầu ngày mới.": [
    "毎朝の散歩",
    "I can’t start my day without my morning walk.",
  ],
  "Danh từ + なしには + phủ định": [
    "名詞＋なしには＋否定",
    "Noun + なしには + negative",
  ],
  "Cả hương thơm lẫn kết cấu đều không chê vào đâu được.": [
    "香りと食感",
    "Both the aroma and the texture are flawless.",
  ],
  "Danh từ + といい、danh từ + といい + nhận xét": [
    "名詞＋といい、名詞＋といい＋評価",
    "Noun + といい、noun + といい + assessment",
  ],
  "Vì hạn chót đang đến gần nên ai cũng rất tập trung.": [
    "締め切りが近い職場",
    "With the deadline approaching, everyone is focused.",
  ],
  "Mệnh đề + とあって nêu hoàn cảnh đặc biệt": [
    "節＋とあって（特別な事情）",
    "Clause + とあって for special circumstances",
  ],
  "Mỗi khi thấy con khôn lớn, lòng tôi lại trào dâng xúc động.": [
    "子どもの成長",
    "I feel deeply moved whenever I see my child grow.",
  ],
  "Động từ dạng từ điển + につけ": [
    "辞書形＋につけ",
    "Dictionary form + につけ",
  ],
  "Chính vì là bạn lâu năm nên mình không thể im lặng được.": [
    "長年の友人への一言",
    "It’s precisely because we’re old friends that I can’t stay silent.",
  ],
  "Danh từ + だからこそ + điều không thể không nói": [
    "名詞＋だからこそ＋言わずにいられないこと",
    "Noun + だからこそ + what you feel compelled to say",
  ],

  "Luyện tập": ["練習", "Practice"],
  "Sổ tay": ["ノート", "Notebook"],
  "Chuỗi ngày luyện tập": ["連続学習日数", "Study streak"],
  "Số khung đã thuộc": ["覚えた文型の数", "Patterns mastered"],
  "Đặt lại thời gian": ["タイマーをリセット", "Reset timer"],
  "Trang chủ BrSEgo": ["BrSEgoホーム", "BrSEgo home"],
  "15 phút mỗi ngày": ["毎日15分", "15 minutes a day"],
  "Luyện nói hôm nay": ["今日の会話練習", "Today’s speaking practice"],
  "Ôn lại khung câu hôm qua": [
    "昨日の文型を復習",
    "Review yesterday’s pattern",
  ],
  "Nghe câu mẫu, sau đó tự nói lại trong một tình huống khác.": [
    "例文を聞いて、別の場面で使ってみましょう。",
    "Listen to the example, then use it in another situation.",
  ],
  Đóng: ["閉じる", "Close"],
  "Thử thách 4-3-2": ["4-3-2チャレンジ", "4-3-2 challenge"],
  "Kể cùng một câu chuyện trong 4 phút, 3 phút rồi 2 phút. Giữ đủ ý và giảm dần thời gian ngập ngừng.":
    [
      "同じ話を4分、3分、2分で繰り返しましょう。要点を残し、言いよどみを少しずつ減らします。",
      "Tell the same story in four, three, then two minutes. Keep the main points and reduce pauses.",
    ],
  "Vòng tiếp": ["次のラウンド", "Next round"],
  "Chọn câu mẫu": ["例文を選ぶ", "Pick a sentence"],
  "Tách khung": ["文型を見つける", "Find the pattern"],
  "Tạo 5 câu": ["5文を作る", "Write 5 sentences"],
  "Luyện nói": ["会話練習", "Speaking"],
  "Việc học": ["勉強", "Study"],
  "Sức khỏe": ["健康", "Health"],
  "Sinh hoạt": ["生活", "Daily life"],
  "Công việc": ["仕事", "Work"],
  "Bạn bè": ["友人", "Friends"],
  "Thói quen": ["習慣", "Habits"],
  "Ăn uống": ["食事", "Food"],
  "Công việc/Học tập": ["仕事・勉強", "Work and study"],
  "Cảm xúc": ["気持ち", "Feelings"],
  "Giao tiếp bạn bè": ["友人との会話", "Talking to friends"],
  "Không đọc được tiến độ trên thiết bị này.": [
    "進捗を読み込めません。",
    "Could not read progress on this device.",
  ],
  "Không lưu được. Hãy kiểm tra dung lượng hoặc quyền lưu dữ liệu.": [
    "保存できません。空き容量や権限を確認してください。",
    "Cannot save. Check available storage and permissions.",
  ],
  ngày: ["日", "days"],
  khung: ["文型", "patterns"],
  "Trình duyệt chưa hỗ trợ đọc mẫu.": [
    "音声読み上げに対応していません。",
    "Speech synthesis is unavailable.",
  ],
  "Hãy dừng ghi âm trước khi nghe mẫu.": [
    "録音を停止してから例文を聞いてください。",
    "Stop recording before playing the example.",
  ],
  "Không đọc được mẫu. Hãy cài giọng tiếng Nhật trên thiết bị.": [
    "日本語の音声をインストールしてください。",
    "Install a Japanese voice on your device.",
  ],
  "Nghe mẫu": ["例文を聞く", "Listen to example"],
  "Tạm dừng": ["一時停止", "Pause"],
  "Luyện lại": ["再挑戦", "Try again"],
  "Bắt đầu": ["開始", "Start"],
  "Tiếp tục": ["再開", "Resume"],
  "Hết giờ bước này. Bạn có thể tiếp tục khi sẵn sàng.": [
    "時間です。準備ができたら次に進みましょう。",
    "Time’s up. Continue when ready.",
  ],
  "Hãy viết đủ 5 câu trước khi luyện nói.": [
    "会話練習の前に5文を書いてください。",
    "Write all five sentences before speaking.",
  ],
  Furigana: ["ふりがな", "Furigana"],
  "Tốc độ đọc": ["読み上げ速度", "Playback speed"],
  "Tất cả": ["すべて", "All"],
  "Chủ đề": ["トピック", "Topic"],
  "Tất cả chủ đề": ["すべてのトピック", "All topics"],
  "câu mẫu": ["例文", "examples"],
  "Chọn câu": ["例文を選ぶ", "Choose sentence"],
  "Khung cố định": ["固定部分", "Fixed pattern"],
  "Cụm thay thế": ["入れ替える部分", "Replaceable phrase"],
  "Thử thay cụm": ["表現を入れ替えてみよう", "Try a different phrase"],
  "Viết bằng tiếng Nhật, Romaji hoặc tiếng Việt. Gợi ý sẽ hiện khi che chữ.": [
    "日本語、ローマ字、ベトナム語で書けます。文字を隠すとヒントが表示されます。",
    "Write in Japanese, romaji or Vietnamese. Hints appear when you hide the text.",
  ],
  "Viết câu của bạn": ["例文を入力", "Write your sentence"],
  "Gợi ý tiếng Việt": ["ベトナム語のヒント", "Vietnamese hint"],
  "Gợi ý": ["ヒント", "Hint"],
  "Lưu vào sổ tay": ["ノートに保存", "Save to notebook"],
  "Đã thêm": ["追加済み", "Added"],
  "câu vào sổ tay.": [
    "文をノートに保存しました。",
    "sentences to your notebook.",
  ],
  "Không có câu mới để thêm.": [
    "追加する文がありません。",
    "No new sentences to add.",
  ],
  "Xuất JSON": ["JSONを書き出す", "Export JSON"],
  "Nhập JSON": ["JSONを読み込む", "Import JSON"],
  "Lịch sử luyện tập": ["練習履歴", "Practice history"],
  "Chưa có câu nào. Ở bước 3, chọn “Lưu vào sổ tay” để ôn lại tại đây.": [
    "例文がありません。ステップ3で「ノートに保存」を選んでください。",
    "No entries yet. Select “Save to notebook” in step 3 to review them here.",
  ],
  "Tệp không hợp lệ. Hãy dùng JSON đã xuất từ sổ tay (tối đa 3 MB).": [
    "ノートから書き出したJSONを使用してください（最大3 MB）。",
    "Use a JSON file exported from your notebook (up to 3 MB).",
  ],
  "Cần trình duyệt hỗ trợ micro và kết nối HTTPS hoặc localhost.": [
    "マイク対応のブラウザーとHTTPSまたはlocalhostが必要です。",
    "Microphone support and HTTPS or localhost are required.",
  ],
  "Đang mở micro…": ["マイクを起動中…", "Starting microphone…"],
  "Ghi âm bị gián đoạn.": ["録音が中断されました。", "Recording interrupted."],
  "Dừng ghi âm": ["録音停止", "Stop recording"],
  "Không mở được micro. Hãy kiểm tra quyền truy cập.": [
    "マイクの使用を許可してください。",
    "Cannot open the microphone. Check permissions.",
  ],
  "Luyện nói · Che chữ": ["会話練習・文字を隠す", "Speaking · Hidden text"],
  "Câu của bạn": ["自分の例文", "Your sentence"],
  "Câu mẫu": ["例文", "Example"],
  "Che chữ": ["文字を隠す", "Hide text"],
  "Hiện lại chữ": ["文字を表示", "Show text"],
  "Ghi âm": ["録音", "Record"],
  "Nghe lại bản ghi": ["録音を聞く", "Play recording"],
  "Bản ghi chỉ giữ trong buổi luyện này.": [
    "録音は練習中のみ保持されます。",
    "Recordings are kept only for this session.",
  ],
  "Câu trước": ["前の文", "Previous sentence"],
  "Câu tiếp": ["次の文", "Next sentence"],
  "Độ trôi chảy của buổi luyện (tùy chọn)": [
    "流暢さを評価（任意）",
    "Rate your fluency (optional)",
  ],
  "Đã hoàn thành buổi luyện hôm nay!": [
    "今日の練習が完了しました！",
    "Today’s practice is complete!",
  ],
  "Bạn còn nhớ khung câu hôm qua?": [
    "昨日の文型を覚えていますか？",
    "Remember yesterday’s pattern?",
  ],
  "Ôn lại 2 phút": ["2分で復習", "Review for 2 minutes"],
  "Đã ôn xong!": ["復習完了！", "Review complete!"],
  phút: ["分", "min"],
  "Quay lại": ["戻る", "Back"],
  "Đã thuộc khung": ["文型を覚えた", "Pattern mastered"],
  "Hoàn thành": ["完了", "Finish"],
  "Tiếp theo": ["次へ", "Next"],
  "Hoàn thành thử thách!": ["チャレンジ達成！", "Challenge complete!"],
  Vòng: ["ラウンド", "Round"],
  "Làm lại": ["もう一度", "Retry"],
};
const languageKey = "brsego.landing.language";
function readPreference(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function ui(text) {
  const lang = document.documentElement.lang;
  const entry = uiLabels[text];
  return !entry || lang === "vi" ? text : entry[lang === "ja" ? 0 : 1];
}
const deviceDark = matchMedia("(prefers-color-scheme: dark)");
function syncAppearance() {
  const theme = readPreference("theme");
  document.body.classList.toggle(
    "night",
    theme === "dark" || (theme === "system" && deviceDark.matches),
  );
}
// Remember just the static labels from index.html, before any learner data is rendered.
const staticLabels = [];
for (const el of document.body.querySelectorAll("*")) {
  for (const node of el.childNodes) {
    if (node.nodeType !== Node.TEXT_NODE) continue;
    const key = node.textContent.trim().replace(/\s+/g, " ");
    if (uiLabels[key]) staticLabels.push(() => (node.textContent = ui(key)));
  }
  for (const attr of ["title", "aria-label"]) {
    const key = el.getAttribute(attr);
    if (key && uiLabels[key])
      staticLabels.push(() => el.setAttribute(attr, ui(key)));
  }
}
function syncLanguage() {
  const lang = readPreference(languageKey);
  document.documentElement.lang = ["ja", "en"].includes(lang) ? lang : "vi";
  for (const update of staticLabels) update();
  document.title = ui("Luyện nói") + " · Kaiwa 15m · BrSEgo";
}
syncAppearance();
syncLanguage();
deviceDark.addEventListener("change", syncAppearance);
addEventListener("storage", (event) => {
  if (!event.key || event.key === "theme") syncAppearance();
  if (!event.key || event.key === languageKey) {
    syncLanguage();
    render();
    if (document.getElementById("modal").open) challengeView();
  }
});

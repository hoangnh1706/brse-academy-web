import type { Clip, Exercise, Label, Track } from "./model";

const lessons: Track[] = [];
const key = (cd: number, n: number) => cd + "-" + String(n).padStart(2, "0");
const multiple = (count: number, answers: string): Exercise => ({
  options: "1234".slice(0, count),
  answers: answers.split(""),
});
const words = (text: string): Exercise => ({
  options: "",
  answers: text.split(" "),
});
const choice = (options: string, text: string): Exercise => ({
  options,
  answers: text.split(""),
});
const grid = (size: number, answers: string) => ({
  ...choice("○×", answers.replaceAll("o", "○").replaceAll("x", "×")),
  size,
});
function drill(
  unit: number,
  title: Label,
  book: Clip[],
  script: Clip[],
  solution: number[],
  task?: Exercise,
) {
  const track = lessons.length + 1;
  lessons.push({
    id: key(1, track),
    unit,
    track,
    cd: 1,
    title,
    book,
    script,
    solution,
    task,
  });
}
// Page clips are [physical PDF page, top %, bottom %]. Keep printed solutions out of the question view.
drill(1, ["Giới thiệu giáo trình", "はじめに", "Introduction"], [[1]], [], []);
drill(
  1,
  ["Âm mũi trong hội thoại", "撥音", "Nasal sounds"],
  [[39, 5, 62]],
  [[108, 6, 52]],
  [148],
  words(
    "なんにも そのまんま なんか そこんところ そんなん 雨なんで 暑いんだもん わかんない 食べらんない お帰んなさい",
  ),
);
drill(
  1,
  [
    "Điền từ tượng thanh, tượng hình",
    "擬音語・擬態語の書き取り",
    "Dictation of sound-symbolic words",
  ],
  [[41, 4, 42]],
  [[108, 52, 84]],
  [148],
  words("ぴったり ばたばた ぐっすり ごちゃごちゃ じろじろ しっかり"),
);
drill(
  1,
  ["Chọn nghĩa của từ vừa nghe", "擬音語・擬態語の意味", "Meaning in context"],
  [[41, 42, 72]],
  [[109, 6, 31]],
  [148],
  multiple(3, "12311"),
);
drill(
  1,
  ["Chọn đôi giày phù hợp", "靴を選ぶ", "Choosing shoes"],
  [[45, 4, 31]],
  [[109, 31, 79]],
  [46],
  multiple(4, "2"),
);
drill(
  1,
  ["Tìm nhà cho chú chó", "犬の飼い主を探す", "Finding a home for a dog"],
  [[46, 69, 92]],
  [[110, 5, 53]],
  [149],
  multiple(4, "2"),
);
drill(
  2,
  ["Âm ngắt trong lời nói", "促音", "Double consonants"],
  [[49, 5, 58]],
  [[111, 6, 49]],
  [150],
  words(
    "すっごく ばっかり 二人っきり 暑くって おんがっかい せんたっき どっから こっから 帰ろっか やっぱり",
  ),
);
drill(
  2,
  ["Nghe và viết từ mượn", "外来語の書き取り", "Loanword dictation"],
  [[51, 5, 40]],
  [[111, 49, 79]],
  [150],
  words(
    "マナー アドバイス ボランティア アンケート、プレゼント アクセサリー、デザイン",
  ),
);
drill(
  2,
  ["Từ mượn trong câu", "外来語の意味", "Loanwords in context"],
  [
    [51, 41, 82],
    [52, 5, 44],
  ],
  [[112, 6, 30]],
  [150, 151],
  multiple(3, "32222"),
);
drill(
  2,
  ["Cụm bổ nghĩa cho danh từ", "名詞修飾", "Noun modifiers"],
  [[53, 5, 91]],
  [[112, 30, 62]],
  [151, 152],
  multiple(3, "2312311"),
);
drill(
  2,
  [
    "Thay đổi kế hoạch đi du lịch",
    "旅行をやめた理由",
    "A change of travel plans",
  ],
  [[55, 4, 32]],
  [
    [112, 62, 91],
    [113, 5, 23],
  ],
  [56],
  multiple(4, "4"),
);
drill(
  2,
  ["Lý do muốn chuyển nhà", "引っ越したい理由", "Reasons for moving"],
  [[56, 65, 93]],
  [[113, 23, 72]],
  [153],
  multiple(4, "1"),
);
drill(
  3,
  ["Những âm thường bị lược bỏ", "音の変化", "Reduced sounds"],
  [[59, 5, 64]],
  [[114, 6, 51]],
  [153, 154],
  words(
    "おべんと めんどくさい もっかい そっか ぎじつ しじつ じっぷん 帰ったとこ こっち すいません",
  ),
);
drill(
  3,
  ["Từ đồng âm khác nghĩa", "同音異義語", "Words that sound alike"],
  [[61, 36, 65]],
  [[114, 51, 78]],
  [154],
  multiple(2, "11212"),
);
drill(
  3,
  ["Ai làm gì cho ai?", "使役と受身", "Who did what to whom?"],
  [
    [62, 72, 91],
    [63, 4, 39],
  ],
  [[115, 5, 45]],
  [154, 155],
  {
    ...multiple(2, "2212222221"),
    labels: "1 2 3a 3b 4 5 6 7 8a 8b".split(" "),
  },
);
drill(
  3,
  ["Hiểu quan hệ giữa người nói", "授受表現と会話", "Giving and receiving"],
  [[63, 40, 86]],
  [[115, 45, 85]],
  [155],
  multiple(2, "11122"),
);
drill(
  3,
  ["Cách học tiếng Nhật", "日本語の勉強", "Studying Japanese"],
  [[65, 4, 22]],
  [[116, 6, 50]],
  [66],
  multiple(4, "3"),
);
drill(
  3,
  ["Thông báo ở trường", "校内放送", "A school announcement"],
  [[66, 60, 78]],
  [[116, 50, 92]],
  [156],
  multiple(4, "2"),
);
drill(
  4,
  [
    "Dạng rút gọn trong hội thoại",
    "話しことばの変化",
    "Contractions in conversation",
  ],
  [[69, 5, 59]],
  [[117, 5, 49]],
  [157],
  words(
    "覚えてて 読んじゃ 迷っちゃう 買っちゃったら 作っとく 運んどいて 早くしなきゃ 書いておかなくちゃ 終わっちゃってる しちゃっときなさい",
  ),
);
drill(
  4,
  [
    "Kính ngữ và động từ tương ứng",
    "敬語とその意味",
    "Honorifics and their meanings",
  ],
  [[70, 55, 91]],
  [[117, 49, 78]],
  [157],
  {
    ...choice("abcdef", "ecafd"),
    dictation: [
      "いただきたい",
      "おすわり",
      "拝見して",
      "召し上がって",
      "お目にかかり",
    ],
  },
);
drill(
  4,
  ["Lời nói lịch sự phù hợp", "敬語の使い分け", "Polite expressions"],
  [[71, 5, 70]],
  [[118, 5, 31]],
  [157, 158],
  multiple(3, "23211"),
);
drill(
  4,
  ["Ý định của người nói", "話者の気持ち", "The speaker’s intention"],
  [[73, 4, 54]],
  [[118, 31, 60]],
  [158],
  choice("abcdefg", "bfdace"),
);
drill(
  4,
  [
    "Lời nói phù hợp với tranh",
    "絵に合う表現",
    "Matching expressions to pictures",
  ],
  [
    [73, 55, 91],
    [74, 5, 90],
  ],
  [
    [118, 60, 91],
    [119, 5, 74],
  ],
  [159, 160],
  grid(5, "oxoxx" + "xoxxo" + "ooxxo" + "xoxxo"),
);
drill(
  4,
  ["Đề nghị giúp đỡ và nhờ vả", "申し出と依頼", "Offering and asking for help"],
  [[76, 5, 69]],
  [[120, 5, 40]],
  [77],
  multiple(3, "13"),
);
drill(
  4,
  [
    "Xin nhận việc và mời dự tiệc",
    "申し出と招待",
    "Volunteering and invitations",
  ],
  [[78, 4, 69]],
  [[120, 40, 78]],
  [161],
  multiple(3, "12"),
);
drill(
  5,
  [
    "Từ khẩu ngữ về dạng đầy đủ",
    "話しことばを元に戻す",
    "Restoring full forms",
  ],
  [[80, 5, 92]],
  [[121, 5, 49]],
  [161],
  words(
    "ついてく、ついていく 乗り遅れちゃった、乗り遅れてしまった しちゃわない、してしまわない 飲まなくちゃ、飲まなくては 休んじゃ、休んでは 出しとこう、出しておこう 書いとかないと、書いておかないと 勉強しときゃ、勉強しておけば 捨てちゃっといて、捨ててしまっておいて 片づけといちゃ、片づけておいては",
  ),
);
drill(
  5,
  ["Phân biệt từ dễ nhầm", "似ている言葉", "Similar words"],
  [[81, 44, 73]],
  [[121, 49, 78]],
  [162],
  multiple(2, "21221"),
);
drill(
  5,
  ["Chọn câu đáp tự nhiên", "自然な応答", "Natural responses"],
  [[83, 4, 43]],
  [[122, 5, 33]],
  [162],
  choice("abcdef", "cdfbe"),
);
drill(
  5,
  [
    "Nhận diện câu đáp phù hợp",
    "応答の聞き分け",
    "Recognising appropriate replies",
  ],
  [[83, 44, 92]],
  [
    [122, 33, 92],
    [123, 5, 46],
  ],
  [163],
  grid(4, "oxox" + "oxxo" + "oxoo" + "ooxx" + "oxoo"),
);
drill(
  5,
  [
    "Xác định người thực hiện",
    "動作をする人",
    "Identifying the speaker’s actions",
  ],
  [[85, 5, 47.6]],
  [[123, 46, 87]],
  [164, 165],
  { ...multiple(2, "122211112"), labels: "1 2 3 4 5 6 7 8a 8b".split(" ") },
);
drill(
  5,
  [
    "Nghe hiểu quan hệ cho và nhận",
    "やりとりの聞き取り",
    "Understanding exchanges",
  ],
  [[85, 47.6, 91]],
  [[124, 6, 46]],
  [166],
  multiple(2, "11211"),
);
drill(
  5,
  ["Phản xạ hội thoại 1", "即時応答 ①", "Quick responses 1"],
  [[87, 4, 24]],
  [[124, 46, 83]],
  [88],
  multiple(3, "12"),
);
drill(
  5,
  ["Phản xạ hội thoại 2", "即時応答 ②", "Quick responses 2"],
  [[89, 4, 24]],
  [[125, 5, 42]],
  [167],
  multiple(3, "31"),
);
drill(
  6,
  ["Ngắt câu và ý nghĩa", "ポーズと意味", "Pauses and meaning"],
  [[90, 5, 51]],
  [[90]],
  [90],
);
drill(
  6,
  [
    "Ngữ điệu của cụm bổ nghĩa",
    "名詞修飾節のイントネーション",
    "Intonation in noun modifiers",
  ],
  [[90, 45, 90]],
  [[90]],
  [90],
);
drill(
  6,
  ["Lên giọng hay xuống giọng?", "上昇と下降", "Rising or falling intonation?"],
  [[90, 66, 94]],
  [[90]],
  [90],
);

const testBook: Clip[][] = [
  [
    [92, 6, 30],
    [92, 30, 75],
    [93, 6, 51],
    [93, 52, 80],
    [94, 5, 33],
    [94, 34, 65],
    [95, 5, 25],
    [95, 25, 51],
    [95, 51, 78],
    [96, 5, 33],
    [96, 34, 60],
    [96, 61, 87],
    [97, 5, 31],
    [97, 5, 31],
    [97, 5, 31],
    [98, 5, 22],
    [98, 23, 46],
    [98, 46, 69],
    [98, 69, 92],
    ...Array<Clip>(8).fill([99, 5, 31]),
  ],
  [
    [100, 6, 30],
    [100, 30, 68],
    [100, 68, 91],
    [101, 4, 33],
    [101, 34, 61],
    [101, 62, 90],
    [102, 6, 24],
    [102, 24, 51],
    [102, 51, 79],
    [103, 5, 33],
    [103, 33, 62],
    [103, 62, 91],
    [104, 5, 31],
    [104, 5, 31],
    [104, 5, 31],
    [105, 5, 22],
    [105, 23, 46],
    [105, 46, 69],
    [105, 69, 92],
    ...Array<Clip>(8).fill([106, 5, 31]),
  ],
];
const testScripts: Clip[][] = [
  [
    [126, 5, 17],
    [126, 16, 55],
    [126, 55, 92],
    [127, 5, 48],
    [127, 48, 87],
    [128, 5, 44],
    [128, 44, 52],
    [128, 52, 92],
    [129, 5, 43],
    [129, 43, 90],
    [130, 5, 48],
    [130, 48, 78],
    [131, 5, 19],
    [131, 19, 67],
    [131, 68, 95],
    [132, 24, 30],
    [132, 30, 46],
    [132, 46, 64],
    [132, 64, 82],
    [133, 5, 15],
    [133, 15, 32],
    [133, 32, 50],
    [133, 50, 68],
    [133, 68, 87],
    [134, 5, 24],
    [134, 24, 43],
    [134, 43, 62],
  ],
  [
    [135, 7, 17],
    [135, 17, 53],
    [135, 53, 90],
    [136, 5, 46],
    [136, 46, 91],
    [137, 6, 37],
    [137, 37, 47],
    [137, 47, 94],
    [138, 5, 35],
    [138, 35, 82],
    [139, 5, 47],
    [139, 47, 76],
    [140, 6, 18],
    [140, 18, 64],
    [140, 64, 95],
    [141, 15, 22],
    [141, 22, 39],
    [141, 39, 57],
    [141, 57, 77],
    [142, 5, 15],
    [142, 15, 32],
    [142, 32, 50],
    [142, 50, 68],
    [142, 68, 87],
    [143, 5, 24],
    [143, 24, 43],
    [143, 43, 62],
  ],
];
const keys = [
  ["13232", "42424", "33", "122", "2212123"],
  ["13324", "23134", "42", "131", "1231122"],
];
for (const [test, sections] of keys.entries()) {
  let index = 0;
  for (const [section, answers] of sections.entries()) {
    for (let q = 0; q <= answers.length; q++) {
      const track = test * 27 + index + 1;
      const script = [testScripts[test][index]];
      if (track === 15) script.push([132, 5, 23]);
      if (track === 42) script.push([141, 5, 15]);
      lessons.push({
        id: key(2, track),
        cd: 2,
        unit: 7 + test,
        track,
        section: section + 1,
        q,
        title: q
          ? ["Câu " + q, q + "番", "Question " + q]
          : ["Hướng dẫn", "説明", "Instructions"],
        book: [testBook[test][index]],
        script,
        solution: [168],
        task: q ? multiple(section < 3 ? 4 : 3, answers[q - 1]) : undefined,
      });
      index++;
    }
  }
}
export default lessons;

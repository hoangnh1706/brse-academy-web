import type { Label } from "./model";
const explanations: Record<number, { cue: string; text: Label }> = {
  "2": {
    cue: "部屋のすみ",
    text: [
      "Hai bàn đặt cạnh nhau ở giữa phòng. Quạt phải ở góc vì cạnh cửa sổ không có ổ điện.",
      "中央に机を二つ並べ、扇風機はコンセントのある部屋の隅に置きます。",
      "Both tables go in the middle. The fan goes in the corner because there is no outlet by the window.",
    ],
  },
  "3": {
    cue: "一日三回、二つずつ",
    text: [
      "Sau bữa trưa chỉ uống hai viên tròn. Thuốc gói dành cho sáng và tối.",
      "昼は丸い薬を二つ飲みます。袋の薬は朝と晩だけです。",
      "Lunch calls for two round pills. The packets are for morning and evening.",
    ],
  },
  "4": {
    cue: "やっぱりちゃんと体を動かさないと",
    text: [
      "Cô ấy cân nhắc bỏ bữa sáng và chỉ ăn táo, rồi đồng ý với lời khuyên vận động.",
      "朝食を抜く案もりんごだけにする案もやめ、運動することにします。",
      "She drops both breakfast ideas and agrees to exercise.",
    ],
  },
  "5": {
    cue: "長さは変えないで",
    text: [
      "Khách giữ nguyên độ dài, chọn màu sáng hơn và hẹn lần sau mới uốn.",
      "長さはそのままで色だけ明るくし、パーマは次回にします。",
      "She keeps the length, lightens the colour and leaves the perm for another visit.",
    ],
  },
  "6": {
    cue: "一人三冊まで",
    text: [
      "Mỗi người được mượn tối đa ba cuốn. Cô ấy còn giữ một cuốn nên chỉ mượn thêm hai.",
      "一冊借りたままなので、三冊までのうち、あと二冊借りられます。",
      "The limit is three books. She already has one, so she can borrow two more.",
    ],
  },
  "8": {
    cue: "ずっと行ってみたかった",
    text: [
      "Cô ấy đã muốn đến hòn đảo trong ảnh từ lâu. Đây là lý do thực sự muốn tổ chức đám cưới ở nước ngoài.",
      "写真の島へ前から行きたかったことが本音です。",
      "She has always wanted to visit the island in the photo. That is her real reason.",
    ],
  },
  "9": {
    cue: "田中さんと相談したい",
    text: [
      "Thầy đến để trao đổi với anh Tanaka. Thầy chỉ ghé thư viện trong lúc chờ.",
      "目的は田中さんとの相談です。図書館は待ち時間に寄るだけです。",
      "He came to consult Tanaka. He only visits the library while waiting.",
    ],
  },
  "10": {
    cue: "どのくらい寝てたんだろう",
    text: [
      "Lần này anh ấy ngủ gật trong cuộc họp. Quên tài liệu là chuyện lần trước.",
      "今回は会議中に眠ってしまいました。資料を忘れたのは前の会議です。",
      "He dozed off during this meeting. The forgotten papers were from a previous meeting.",
    ],
  },
  "11": {
    cue: "乗るスペースが大きい",
    text: [
      "Họ cần xe chở được nhiều người vì thường đón cả bạn của con.",
      "子どもの友達も乗せるので、乗る人のための広さが必要です。",
      "They often drive their children’s friends, so they need more passenger space.",
    ],
  },
  "12": {
    cue: "六人の予定・一人欠席・二人追加",
    text: [
      "Từ sáu người, trừ một người ốm rồi thêm hai du học sinh. Người đến muộn vẫn tham dự. Tổng là bảy.",
      "六人から一人減って二人増え、七人です。遅れる人も参加します。",
      "Six minus one plus two makes seven. The late guest still counts.",
    ],
  },
  "14": {
    cue: "ほかに席があいているのに",
    text: [
      "Cô ấy ngạc nhiên vì khách vẫn ngồi ngay bên cạnh người khác dù xe còn nhiều ghế trống.",
      "空席が多くても人の隣に座ることに驚いています。",
      "She was surprised that passengers sat next to strangers despite the empty seats.",
    ],
  },
  "15": {
    cue: "渡していただけませんか",
    text: [
      "Cô ấy nhờ đồng nghiệp đưa ca-ta-lô cho khách nếu mình đến muộn.",
      "遅れた場合にカタログを渡すよう先輩に頼んでいます。",
      "She asks a colleague to hand over the catalogue if she is late.",
    ],
  },
  "17": {
    cue: "お名前をうかがってもよろしいでしょうか",
    text: [
      "Dùng động từ khiêm nhường うかがう để lịch sự hỏi tên khách.",
      "自分が聞くことを謙譲語の「うかがう」で表します。",
      "The humble verb うかがう politely asks the visitor’s name.",
    ],
  },
  "18": {
    cue: "何か手伝おうか",
    text: [
      "Thể ý chí đi với か tạo lời đề nghị giúp đồng nghiệp.",
      "意向形に「か」を付けて、同僚に手伝いを申し出ます。",
      "The volitional form with か offers help to a coworker.",
    ],
  },
  "19": {
    cue: "お久しぶりです",
    text: [
      "Đây là lời chào khi gặp lại thầy sau khoảng mười năm.",
      "十年ほど会っていない先生への再会の挨拶です。",
      "This greeting fits seeing a teacher again after about ten years.",
    ],
  },
  "21": {
    cue: "ごめん、ちょっと忙しくって",
    text: [
      "Bạn lo vì lâu không thấy liên lạc. Lời đáp phù hợp là xin lỗi và giải thích mình bận.",
      "連絡しなかったことを謝り、忙しかった理由を伝えます。",
      "The speaker apologises for being out of touch and explains why.",
    ],
  },
  "22": {
    cue: "そうお伝えします",
    text: [
      "Người nghe nhận lời chuyển yêu cầu gọi lại cho trưởng phòng khi ông về.",
      "部長が戻ったら連絡するよう、伝言を引き受けます。",
      "The listener agrees to pass on the request for a call back.",
    ],
  },
  "23": {
    cue: "今、やろうと思ってたんだよ",
    text: [
      "Người kia đang nhắc học bài. Câu đáp cho biết mình vừa định bắt đầu.",
      "勉強を勧められ、今から始めるつもりだったと答えます。",
      "The reply to the study reminder is that the speaker was about to start.",
    ],
  },
  "24": {
    cue: "席を外しております",
    text: [
      "Đây là cách báo qua điện thoại rằng anh Tanaka đang tạm rời chỗ.",
      "電話で田中さんが一時的に席にいないことを伝えます。",
      "This tells the caller that Tanaka is away from his desk.",
    ],
  },
  "25": {
    cue: "いいなあ。うらやましい",
    text: [
      "Nghe bạn sắp đi Hawaii, người nói bày tỏ sự ngưỡng mộ.",
      "ハワイに行く相手をうらやましく思っています。",
      "The speaker envies the friend going to Hawaii.",
    ],
  },
  "26": {
    cue: "そろそろ出かけようか",
    text: [
      "Mưa có vẻ sắp tạnh nên đây là lúc đề nghị ra ngoài.",
      "雨がやみそうなので、外出を提案します。",
      "The rain is about to stop, so the speaker suggests going out.",
    ],
  },
  "27": {
    cue: "駅に着いたそうです",
    text: [
      "Tanaka đã đến ga. Chưa có thông tin cho biết anh ấy đã lên tàu.",
      "駅に着いたことまでは分かりますが、電車に乗ったとは言っていません。",
      "Tanaka has reached the station. There is no mention of boarding a train.",
    ],
  },
  "29": {
    cue: "ロッカールーム・食堂・映画館",
    text: [
      "Cô ấy cất sách vào tủ đồ, gặp bạn ở nhà ăn rồi đi xem phim. Thứ tự là C → A → B.",
      "女性は本を置いてから食堂で合流し、映画館へ向かいます。",
      "She puts her book away, meets him in the cafeteria and goes to the cinema, in order C → A → B.",
    ],
  },
  "30": {
    cue: "エプロンと鍋をセットにして",
    text: [
      "Họ chọn tạp dề và nồi. Đề xuất thêm sách nấu ăn bị bác bỏ.",
      "鍋とエプロンに決め、料理の本は加えません。",
      "They settle on an apron and a pot. They decide against adding a cookbook.",
    ],
  },
  "31": {
    cue: "私からお伝えしておきます",
    text: [
      "Người phụ nữ nhận chuyển lời cho trưởng phòng Ando về việc khách đến muộn 15 phút.",
      "女性が安藤課長に十五分遅れることを伝えます。",
      "She will tell Manager Ando that the caller is running fifteen minutes late.",
    ],
  },
  "32": {
    cue: "十五分前で",
    text: [
      "Suất đầu chiếu lúc 9 giờ 15. Họ chốt gặp trước 15 phút, tức 9 giờ.",
      "九時十五分の上映の十五分前なので、九時です。",
      "The first showing is at 9:15. Meeting fifteen minutes earlier means 9:00.",
    ],
  },
  "33": {
    cue: "まず、ここで書類に名前を",
    text: [
      "Việc đầu tiên là ghi tên vào giấy tờ, sau đó mới thay đồ.",
      "着替える前に書類に名前を書きます。",
      "The student writes their name on the form before changing clothes.",
    ],
  },
  "35": {
    cue: "狭いのはちょっと・午後一時から",
    text: [
      "Anh ấy tránh phòng nhỏ vì sợ chật. Phòng lớn đã kín buổi sáng nên anh đặt lúc 1 giờ chiều.",
      "狭い部屋を避け、大きい部屋を午後一時から借ります。",
      "He needs the larger room and accepts the available 1 p.m. slot.",
    ],
  },
  "36": {
    cue: "代わりにアルバイトに行かないと",
    text: [
      "Cô ấy phải đi làm thay bạn. Người bị cảm là Kato, còn người dự đám cưới là một người khác.",
      "女性は友達の代わりにアルバイトをします。風邪をひいたのは加藤さんです。",
      "She must cover a friend’s shift. Kato is the one with a cold.",
    ],
  },
  "37": {
    cue: "残りは私がやるね",
    text: [
      "Nam đồng nghiệp phát tài liệu và ghi chép, Tanaka giới thiệu sản phẩm. Cô ấy phụ trách báo cáo sự kiện.",
      "資料配布と記録と商品説明の担当が決まり、女性にはイベントの報告が残ります。",
      "After the handouts, notes and product introduction are assigned, she has the event report.",
    ],
  },
  "38": {
    cue: "一緒に服を買いに行って",
    text: [
      "Thứ Bảy cô ấy đi mua quần áo cùng bạn cho cuộc thi hùng biện vào Chủ nhật.",
      "土曜日は友達の服を買いに行きます。弁論大会は日曜日です。",
      "She is shopping for clothes with a friend on Saturday. The speech contest is on Sunday.",
    ],
  },
  "39": {
    cue: "インターネットを使うのが大きい",
    text: [
      "Lý do chính là có thể tìm ngay thông tin mình muốn trên mạng.",
      "必要な情報を欲しいときにネットで得られるのが一番の理由です。",
      "The main reason is that the internet gives him the information he wants on demand.",
    ],
  },
  "41": {
    cue: "先生に推薦状をお願いしようと思って",
    text: [
      "Anh ấy đến xin thư giới thiệu để nộp hồ sơ học bổng.",
      "奨学金の申請に必要な推薦状を先生に頼みに来ました。",
      "He came to request a recommendation letter for his scholarship application.",
    ],
  },
  "42": {
    cue: "家賃は前より上がった・駅から離れている",
    text: [
      "Nhà mới rộng hơn, tiền thuê cao hơn và xa ga nên bất tiện.",
      "今の部屋は広いですが、家賃が高く、駅から遠くて不便です。",
      "The new room is spacious, but rent is higher and the station is far away.",
    ],
  },
  "44": {
    cue: "お帰りですか",
    text: [
      "Gặp thầy gần trường vào chiều tối, có thể lịch sự hỏi thầy đang về nhà phải không.",
      "夕方、学校の近くで先生が帰るところか尋ねます。",
      "At the end of the day, the student politely asks whether the teacher is heading home.",
    ],
  },
  "45": {
    cue: "静かにしてくれないと困るんですが",
    text: [
      "Người nói muốn hàng xóm giảm tiếng ồn vì đã khuya. Mẫu câu này nêu sự bất tiện để đề nghị họ giữ yên lặng.",
      "夜遅いので、困っていることを伝えて静かにするよう求めます。",
      "The speaker explains the disturbance to ask a neighbour to be quiet late at night.",
    ],
  },
  "46": {
    cue: "晴れてきた",
    text: [
      "Mưa đã tạnh và trời đang hửng. 〜てきた diễn tả sự thay đổi đang diễn ra.",
      "雨がやみ、空が明るくなってきた様子です。",
      "The rain has stopped. The sky is beginning to clear.",
    ],
  },
  "48": {
    cue: "あしたのご都合",
    text: [
      "Người hỏi muốn biết ngày mai có thuận tiện không. 大丈夫です xác nhận là được.",
      "明日の予定を聞かれ、都合がよいと答えます。",
      "The question is about availability tomorrow. 大丈夫です confirms that the time works.",
    ],
  },
  "49": {
    cue: "うけたまわっております",
    text: [
      "Nhân viên xác nhận đã nhận đặt chỗ lúc 6 giờ của khách Tanaka.",
      "店員が六時の予約を受けていると丁寧に確認します。",
      "The staff member politely confirms Tanaka’s six o’clock booking.",
    ],
  },
  "50": {
    cue: "コピーさせてくださいませんか",
    text: [
      "Người hỏi muốn được phép tự sao chép vở. どうぞ thể hiện sự đồng ý.",
      "相手は自分でコピーする許可を求めています。「どうぞ」で許可します。",
      "The speaker asks permission to copy the notebook. どうぞ grants it.",
    ],
  },
  "51": {
    cue: "なつかしいなあ",
    text: [
      "Nhắc đến truyện từng đọc hồi nhỏ gợi cảm giác hoài niệm.",
      "子どものころに読んだ漫画を見て昔を懐かしみます。",
      "Seeing a childhood comic brings back fond memories.",
    ],
  },
  "52": {
    cue: "落とすかと思った",
    text: [
      "Người nói suýt đánh rơi chiếc cốc. Lời đáp hợp lý là nhắc cẩn thận vì cốc đắt tiền.",
      "落としそうになっただけで、割れていないので注意を促します。",
      "The cup almost fell but did not break. A warning to be careful fits.",
    ],
  },
  "53": {
    cue: "いいんじゃない？",
    text: [
      "Trong ngữ cảnh này, đây là lời khen chiếc áo nên người mặc đáp lại bằng lời cảm ơn.",
      "シャツを褒めているので、お礼を言って応じます。",
      "The question expresses approval of the shirt, so a thank-you fits.",
    ],
  },
  "54": {
    cue: "言わないほうがいい",
    text: [
      "Người nói đề nghị giữ kín chuyện với Tanaka. 言わないでおこうか là lời đồng ý.",
      "田中さんには伝えないという提案に同意しています。",
      "The reply agrees to keep the matter from Tanaka.",
    ],
  },
};
export default explanations;

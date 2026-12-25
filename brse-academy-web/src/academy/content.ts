export const levels = ["N5", "N4", "N3", "N2", "N1"];
export type Entry = {
  jp: string;
  read: string;
  vi: string;
  level: string;
  example?: string;
  pitch?: number;
  tag?: string;
};
export type Character = Entry & { rad: number; count: number; meaning: string };
function rows(text: string, tag: string): Entry[] {
  return text
    .trim()
    .split("\n")
    .map((row) => {
      const [level, jp, read, vi, example, pitch] = row.split("|");
      return {
        level,
        jp,
        read,
        vi,
        example,
        pitch: pitch !== undefined ? Number(pitch) : undefined,
        tag,
      };
    });
}
export const words = rows(
  `
N5|雨|あめ|Mưa|明日は雨です。|1
N5|飴|あめ|Kẹo|飴を一つください。|0
N5|橋|はし|Cầu|橋を渡ります。|2
N5|箸|はし|Đũa|箸で食べます。|1
N5|駅|えき|Nhà ga|駅で会いましょう。|1
N5|水|みず|Nước|水を飲みます。|0
N5|山|やま|Núi|山に登ります。|2
N5|学校|がっこう|Trường học|学校に行きます。|0
N5|電車|でんしゃ|Tàu điện|電車で行きます。|0
N5|猫|ねこ|Mèo|猫がいます。|1
N4|予定|よてい|Dự định|明日は予定があります。|0
N4|経験|けいけん|Kinh nghiệm|経験を積みます。|0
N4|準備|じゅんび|Chuẩn bị|旅行の準備をします。|1
N4|連絡|れんらく|Liên lạc|後で連絡します。|0
N4|約束|やくそく|Lời hẹn|友達と約束しました。|0
N4|会議|かいぎ|Cuộc họp|会議は何時ですか。|1
N4|生活|せいかつ|Sinh hoạt|日本の生活に慣れました。|0
N4|出発|しゅっぱつ|Khởi hành|朝七時に出発します。|0
N3|確認|かくにん|Xác nhận|予定を確認してください。|0
N3|相談|そうだん|Trao đổi, bàn bạc|先生に相談します。|0
N3|変更|へんこう|Thay đổi|時間を変更しました。|0
N3|原因|げんいん|Nguyên nhân|原因が分かりました。|0
N3|結果|けっか|Kết quả|結果を報告します。|0
N3|努力|どりょく|Nỗ lực|努力を続けます。|1
N3|必要|ひつよう|Cần thiết|予約が必要です。|0
N3|習慣|しゅうかん|Thói quen|読書が習慣になりました。|0
N2|提案|ていあん|Đề xuất|別の方法を提案します。|0
N2|改善|かいぜん|Cải thiện|品質を改善します。|0
N2|判断|はんだん|Phán đoán|資料を見て判断します。|1
N2|影響|えいきょう|Ảnh hưởng|雨の影響で遅れました。|0
N2|対象|たいしょう|Đối tượng|学生を対象に調べます。|0
N2|評価|ひょうか|Đánh giá|仕事が高く評価されました。|1
N2|対策|たいさく|Biện pháp|対策を立てます。|0
N2|責任|せきにん|Trách nhiệm|責任を持って対応します。|0
N1|妥協|だきょう|Thỏa hiệp|品質では妥協しません。|0
N1|懸念|けねん|Lo ngại|遅れが懸念されます。|0
N1|把握|はあく|Nắm rõ|現状を把握します。|0
N1|根拠|こんきょ|Căn cứ|根拠を示してください。|1
N1|措置|そち|Biện pháp xử lý|適切な措置を取ります。|1
N1|遂行|すいこう|Thực hiện nhiệm vụ|任務を遂行します。|0
N1|合意|ごうい|Đồng thuận|双方が合意しました。|0
N1|是正|ぜせい|Chấn chỉnh|誤りを是正しました。|0`,
  "Từ vựng",
);
export const grammar = rows(
  `
N5|です|Danh từ + です|Là… (lịch sự)|私は学生です。
N5|ませんか|Gốc ます + ませんか|Mời ai cùng làm|一緒に映画を見ませんか。
N5|たい|Gốc ます + たい|Muốn làm gì|日本に行きたいです。
N4|たことがある|Vた + ことがある|Đã từng|京都に行ったことがあります。
N4|ながら|Gốc ます + ながら|Vừa làm vừa…|音楽を聞きながら勉強します。
N4|ておく|Vて + おく|Làm sẵn để chuẩn bị|資料を読んでおきます。
N3|ようにしている|V từ điển / ない + ようにしている|Cố duy trì thói quen|毎朝歩くようにしています。
N3|おかげで|Nの / V thường + おかげで|Nhờ vào|先生のおかげで合格しました。
N3|わけではない|V thường + わけではない|Không hẳn là|嫌いなわけではありません。
N2|にかかわらず|N + にかかわらず|Bất kể|年齢にかかわらず参加できます。
N2|に応じて|N + に応じて|Tùy theo|状況に応じて対応します。
N2|ざるを得ない|Gốc ない + ざるを得ない・する → せざるを得ない|Buộc phải|予定を変えざるを得ません。
N1|を余儀なくされる|N + を余儀なくされる|Bị buộc phải|計画の変更を余儀なくされた。
N1|にほかならない|N + にほかならない|Chính là|成功は努力の結果にほかならない。
N1|を皮切りに|N + を皮切りに|Mở đầu cho chuỗi sự kiện|東京を皮切りに全国を回った。`,
  "Ngữ pháp",
);
export const work = rows(
  `
IT|要件定義|ようけんていぎ|Xác định yêu cầu|要件定義を始めます。
IT|仕様書|しようしょ|Tài liệu đặc tả|仕様書を更新しました。
IT|実装|じっそう|Triển khai mã|検索機能を実装します。
IT|認証|にんしょう|Xác thực|認証に失敗しました。
IT|障害|しょうがい|Sự cố|障害が発生しました。
IT|再現手順|さいげんてじゅん|Các bước tái hiện|再現手順を共有します。
IT|見積もり|みつもり|Ước tính|工数の見積もりを出します。
IT|権限|けんげん|Quyền truy cập|編集権限を付与します。
BJT|納期|のうき|Hạn giao hàng|納期を確認いたします。
BJT|承認|しょうにん|Phê duyệt|部長の承認が必要です。
BJT|取引先|とりひきさき|Đối tác kinh doanh|取引先を訪問します。
BJT|請求書|せいきゅうしょ|Hóa đơn yêu cầu thanh toán|請求書をお送りします。
BJT|出張|しゅっちょう|Đi công tác|来週大阪へ出張します。
BJT|担当者|たんとうしゃ|Người phụ trách|担当者に代わります。
BJT|議事録|ぎじろく|Biên bản họp|議事録を共有します。
BJT|至急|しきゅう|Khẩn cấp|至急ご連絡ください。
敬語|ていただけますか|Vて + いただけますか|Đề nghị lịch sự|資料を送っていただけますか。
敬語|いたします|Danh từ hành động + いたします|Khiêm nhường khi nói về việc mình làm|明日ご連絡いたします。
敬語|おっしゃる|Kính ngữ của 言う|Nói (tôn kính)|部長がおっしゃったとおりです。
敬語|拝見する|Khiêm nhường ngữ của 見る|Xem (khiêm nhường)|資料を拝見しました。`,
  "Công việc",
);
export const particles = rows(
  `
N5|は|Đọc là わ|Đánh dấu chủ đề|私は学生です。
N5|が|Sau danh từ|Đánh dấu chủ ngữ|雨が降っています。
N5|を|Đọc là お|Đánh dấu tân ngữ|水を飲みます。
N5|に|Thời điểm, đích đến|Mốc thời gian hoặc đích|七時に起きます。
N5|で|Sau nơi chốn, phương tiện|Nơi diễn ra hành động hoặc phương tiện|電車で行きます。
N5|の|Giữa hai danh từ|Sở hữu hoặc bổ nghĩa|私の本です。
N5|へ|Đọc là え|Chỉ hướng|東京へ行きます。
N5|と|Sau danh từ|Cùng với|友達と行きます。
N5|から|Sau mốc bắt đầu|Từ|九時から働きます。
N5|まで|Sau mốc kết thúc|Đến|五時まで働きます。`,
  "Trợ từ",
);
export const passages = [
  [
    "N5",
    "Ga tàu",
    "九時に駅で会いましょう。青いかばんを持っています。",
    "Gặp nhau ở ga lúc 9 giờ nhé. Tôi mang một chiếc túi màu xanh.",
    "Hẹn gặp ở đâu?",
    "Nhà ga",
    "Trường học",
    "Công viên",
  ],
  [
    "N4",
    "Cuối tuần",
    "土曜日は雨が降りそうなので、日曜日に公園に行くことにしました。",
    "Có vẻ thứ Bảy sẽ mưa nên chúng tôi quyết định đi công viên vào Chủ nhật.",
    "Khi nào đi công viên?",
    "Chủ nhật",
    "Thứ Bảy",
    "Thứ Sáu",
  ],
  [
    "N3",
    "Đổi lịch",
    "会議は三時からの予定でしたが、一時間遅れることになりました。",
    "Cuộc họp dự kiến lúc 3 giờ nhưng sẽ lùi một tiếng.",
    "Mấy giờ bắt đầu họp?",
    "4 giờ",
    "2 giờ",
    "3 giờ",
  ],
  [
    "N2",
    "Mua sắm",
    "返品をご希望の場合は、購入日から一週間以内にレシートをお持ちください。",
    "Nếu muốn trả hàng, hãy mang theo biên lai trong vòng một tuần từ ngày mua.",
    "Cần mang theo gì?",
    "Biên lai",
    "Hộ chiếu",
    "Thẻ hội viên",
  ],
  [
    "N1",
    "Chính sách",
    "急激な需要の増加に伴い、当初の計画を見直さざるを得なくなった。",
    "Nhu cầu tăng đột biến buộc chúng tôi phải xem xét lại kế hoạch ban đầu.",
    "Vì sao phải xem lại kế hoạch?",
    "Nhu cầu tăng mạnh",
    "Thiếu nhân sự",
    "Chi phí giảm",
  ],
  [
    "BJT",
    "Hạn giao",
    "納期は金曜日ですが、木曜日の午前中までに社内レビューを済ませてください。",
    "Hạn giao là thứ Sáu. Hãy hoàn tất đánh giá nội bộ trước trưa thứ Năm.",
    "Hạn đánh giá nội bộ?",
    "Trước trưa thứ Năm",
    "Thứ Sáu",
    "Chiều thứ Năm",
  ],
  [
    "BJT",
    "Tiếp khách",
    "お客様がお見えになったら、まず応接室にご案内してください。",
    "Khi khách đến, trước tiên hãy mời khách vào phòng tiếp khách.",
    "Việc đầu tiên cần làm?",
    "Mời vào phòng tiếp khách",
    "Gọi giám đốc",
    "Gửi báo giá",
  ],
  [
    "BJT",
    "Báo lỗi",
    "原因は調査中です。復旧の見込みが立ち次第、改めてご報告いたします。",
    "Đang điều tra nguyên nhân. Chúng tôi sẽ báo lại ngay khi có dự kiến khôi phục.",
    "Khi nào báo lại?",
    "Khi dự kiến được thời gian khôi phục",
    "Khi ký hợp đồng",
    "Sau cuộc họp",
  ],
];
export const dialogues = [
  [
    "Gọi món",
    "ご注文はお決まりですか。",
    "Bạn đã chọn món chưa?",
    "カレーを一つお願いします。",
    "Cho tôi một phần cà ri.",
  ],
  [
    "Hỏi đường",
    "どちらまでですか。",
    "Bạn đi đâu vậy?",
    "京都駅まで行きたいんですが。",
    "Tôi muốn tới ga Kyoto.",
  ],
  [
    "Hẹn bạn",
    "明日、映画を見に行かない？",
    "Mai đi xem phim nhé?",
    "いいね。何時に会おうか。",
    "Hay đấy. Mấy giờ gặp nhau?",
  ],
  [
    "Xác nhận yêu cầu",
    "この項目は必須ですか。",
    "Trường này có bắt buộc không?",
    "はい、空欄の場合はエラーを表示します。",
    "Có. Nếu để trống sẽ hiển thị lỗi.",
  ],
  [
    "Xử lý sự cố",
    "障害の原因は分かりましたか。",
    "Đã rõ nguyên nhân sự cố chưa?",
    "現在調査中です。三時までに進捗をご報告します。",
    "Chúng tôi đang điều tra và sẽ báo tiến độ trước 3 giờ.",
  ],
  [
    "Thương lượng tiến độ",
    "今週中に対応できますか。",
    "Có thể xử lý trong tuần này không?",
    "金曜日までにテストを完了する予定です。",
    "Dự kiến hoàn tất kiểm thử trước thứ Sáu.",
  ],
];
export const kana =
  "あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもや　ゆ　よらりるれろわ　　　をん　　　　がぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽ";
export const roma =
  "a i u e o ka ki ku ke ko sa shi su se so ta chi tsu te to na ni nu ne no ha hi fu he ho ma mi mu me mo ya - yu - yo ra ri ru re ro wa - - - wo n - - - - ga gi gu ge go za ji zu ze zo da ji zu de do ba bi bu be bo pa pi pu pe po".split(
    " ",
  );

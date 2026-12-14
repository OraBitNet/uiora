/**
 * ExpandableText 演示（预览专用，不进 registry files）。
 */
import { Coffee, Star } from "lucide-react";
import { ExpandableText } from "../../registry/uiora/expandable-text/expandable-text";

const productParagraphs = [
  "在波尔图郊外的一间小工作室手工拉坯，每只杯子都取自当地粗颗粒炻土，烧成后呈温暖的燕麦色。缎面釉在铁斑上断开，因此一套两只也不完全相同。",
  "容量 300 毫升，适合澳白、长黑或一大杯茶。杯口修得薄，杯壁足够厚以保温，未施釉的圈足经过打磨，不会划伤桌面。",
  "可用洗碗机与微波炉。由于每只都手工制作，尺寸可能相差几毫米，窑里留下的小痕迹也是器物的一部分。",
];

const reviews = [
  {
    name: "韩雨薇",
    initials: "韩",
    date: "9月18日",
    rating: 5,
    title: "实物比照片更有质感",
    body: [
      "在朋友家拿过一只之后，我买了两套，它们已经悄悄取代了橱柜里所有的杯子。斑纹釉在底部会积得深一点，于是每只在晨光下都略有不同。",
      "300 毫升的澳白装得下还有余量，比原来的瓷杯更保温，未施釉的圈足也很稳。连续两个月每天进洗碗机，没有一只出现缺口或裂纹。",
    ],
  },
  {
    name: "金大伟",
    initials: "金",
    date: "9月9日",
    rating: 4,
    title: "手感很好，杯把偏小",
    body: [
      "做工漂亮，比看上去更压手，这点我很喜欢。杯把只放得下两根手指，手大的人最后多半会扶着杯身喝水。不过它确实保温，早上的澳白放到十点还温着，我配了杯垫一起用。",
      "两只杯子一深一浅，摆在木质托盘上很耐看，朋友来家里都会拿起来问在哪里买的。",
    ],
  },
  {
    name: "苏晴",
    initials: "苏",
    date: "8月30日",
    rating: 5,
    title: "到货很快",
    body: [
      "包装扎实，两天就到了，和图片完全一致。杯壁比想象中薄，入口不烫，杯口的弧度刚好贴住嘴唇，喝起来很顺。",
      "附赠的纸卡上写了烧制日期，我照着日期把两只分开用，一只留在办公室，一只放在家里，现在每天上午都用它泡茶。",
    ],
  },
];

export function ProductDetails() {
  return (
    <div className="s-expand-product-demo">
      <div className="s-expand-product">
        <div className="s-expand-photo" role="img" aria-label="产品图：斑纹炻器杯">
          <Coffee size={64} strokeWidth={1.1} aria-hidden="true" />
        </div>
        <div className="s-expand-copy">
          <div className="s-expand-head">
            <h3 className="s-expand-name">斑纹炻器杯</h3>
            <p className="s-expand-price">
              ¥268 <span>两只装</span>
            </p>
          </div>
          <ExpandableText lines={3} moreLabel="展开全文" lessLabel="收起">
            <p>{productParagraphs[0]}</p>
            <p>{productParagraphs[1]}</p>
            <p>{productParagraphs[2]}</p>
          </ExpandableText>
        </div>
      </div>
      <section className="s-expand-reviews" aria-labelledby="s-expand-reviews-title">
        <h3 className="s-expand-reviews-title" id="s-expand-reviews-title">
          评价 <span>4.7 分 · 128 条</span>
        </h3>
        <ul className="s-expand-review-list">
          {reviews.map((review) => (
            <li key={review.name} className="s-expand-review">
              <div className="s-expand-author">
                <span className="s-expand-avatar-sm" role="img" aria-label={review.name}>
                  {review.initials}
                </span>
                <span className="s-expand-reviewer">{review.name}</span>
                <span className="s-expand-date">{review.date}</span>
              </div>
              <div className="s-expand-review-head">
                <span
                  className="s-expand-rating"
                  role="img"
                  aria-label={`${review.rating} 分，满分 5 分`}
                >
                  {[0, 1, 2, 3, 4].map((index) => (
                    <Star
                      key={index}
                      size={13}
                      className={index < review.rating ? "s-expand-star-on" : "s-expand-star-off"}
                      aria-hidden="true"
                    />
                  ))}
                </span>
                <span className="s-expand-review-title">{review.title}</span>
              </div>
              <ExpandableText lines={2} moreLabel="展开全文" lessLabel="收起">
                {review.body}
              </ExpandableText>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

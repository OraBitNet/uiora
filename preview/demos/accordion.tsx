/**
 * Accordion 演示（预览专用，不进 registry files）。
 */
import { Accordion } from "../../registry/uiora/accordion/accordion";

const faqItems = [
  {
    title: "发票可以改开公司抬头吗？",
    content:
      "可以。在「账单 · 发票」里编辑抬头与税号，之后开出的发票都会使用新的信息，历史发票不受影响。",
  },
  {
    title: "升级后原来的用量怎么算？",
    content: "升级即时生效，当前周期的剩余额度按比例折算进新套餐，不会重复扣费。",
  },
  {
    title: "可以随时降级或取消吗？",
    content: "可以。降级在当前计费周期结束时生效，期间仍可使用现有功能，数据完整保留。",
  },
  {
    title: "支持哪些付款方式？",
    content: "支持主流信用卡与对公转账；对公转账会在款项到账后一个工作日内自动开通。",
  },
];

export function Faq() {
  return (
    <div className="s-expand-narrow">
      <Accordion items={faqItems} defaultOpen={0} size="lg" />
    </div>
  );
}

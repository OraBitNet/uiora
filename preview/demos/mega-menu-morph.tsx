/**
 * MegaMenuMorph 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { BookOpen, CreditCard, Repeat, Zap } from "lucide-react";
import { motion } from "motion/react";
import { MegaMenuMorph } from "../../registry/uiora/mega-menu-morph/mega-menu-morph";
import type { MegaMenuItem } from "../../registry/uiora/mega-menu-morph/mega-menu-morph";
import { Switch } from "../../registry/uiora/switch/switch";

function SiteMark() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <rect x="2" y="2" width="16" height="16" rx="5" fill="currentColor" />
      <path d="M6.5 7.5h7M10 7.5v6" stroke="var(--background)" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
}

const megaMenuItems: MegaMenuItem[] = [
  {
    value: "product",
    label: "产品",
    groups: [
      {
        title: "收款",
        links: [
          { label: "结账", description: "46 种货币的托管页面", icon: <CreditCard size={17} />, href: "#checkout" },
          { label: "订阅", description: "周期计费、用量与发票", icon: <Repeat size={17} />, href: "#billing" },
        ],
      },
      {
        title: "运营",
        links: [{ label: "对账", description: "每日结算与流水", href: "#reports" }],
      },
    ],
    feature: {
      title: "欧盟即时结款",
      description: "卖家现在几秒内到账。",
      cta: "查看公告",
      href: "#payouts",
    },
  },
  {
    value: "solutions",
    label: "方案",
    groups: [
      {
        title: "按行业",
        links: [
          { label: "电商", description: "多店铺收款与分账", href: "#retail" },
          { label: "SaaS", description: "席位与用量混合计费", href: "#saas" },
        ],
      },
    ],
  },
  {
    value: "developers",
    label: "开发者",
    groups: [
      {
        title: "文档",
        links: [
          { label: "快速开始", icon: <Zap size={17} />, href: "#quickstart" },
          { label: "API 参考", icon: <BookOpen size={17} />, href: "#api" },
        ],
      },
    ],
    footer: (
      <span className="s-mm-status">
        <i aria-hidden="true" />
        所有系统运行正常
        <span className="s-mm-status-meta">更新于 2 分钟前</span>
      </span>
    ),
  },
  { value: "pricing", label: "定价", href: "#pricing" },
];

export function SiteHeader() {
  const [current, setCurrent] = React.useState("product");
  const [visit, setVisit] = React.useState("选择页头中的任意目的地");
  const [safeArea, setSafeArea] = React.useState(false);
  return (
    <div className="s-mm-demo">
      <div className="s-mm-window">
        <MegaMenuMorph
          items={megaMenuItems}
          brand={{ name: "Northwind", mark: <SiteMark /> }}
          actions={[
            { label: "登录", href: "#sign-in", variant: "quiet" },
            { label: "开始使用", href: "#start", variant: "primary" },
          ]}
          current={current}
          showSafeArea={safeArea}
          onNavigate={(destination) => {
            if (destination.section) setCurrent(destination.section);
            setVisit(`前往 ${destination.label}`);
          }}
        />
        <div className="s-mm-page">
          <h3 className="s-mm-title">用 46 种货币收款，按你的货币结算</h3>
          <p className="s-mm-lead">结账、订阅与分账共用一套集成，风控评分与对账开箱可用。</p>
          <p className="s-mm-visit" aria-live="polite">
            <motion.span
              key={visit}
              className="s-mm-visit-text"
              initial={{ opacity: 0, filter: "blur(2px)" }}
              animate={{ opacity: 1, filter: "blur(0px)" }}
              transition={{ duration: 0.15 }}
            >
              {visit}
            </motion.span>
          </p>
        </div>
      </div>
      <div className="s-mm-controls">
        <Switch checked={safeArea} onCheckedChange={setSafeArea} label="显示安全三角" />
        <span className="s-mm-hint">斜着从菜单移向链接，或用 Tab 进入后以方向键操作</span>
      </div>
    </div>
  );
}

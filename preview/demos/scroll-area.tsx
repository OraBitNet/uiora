/**
 * ScrollArea 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import {
  Armchair,
  BedDouble,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Sun,
  Waves,
} from "lucide-react";
import { ScrollArea } from "../../registry/uiora/scroll-area/scroll-area";
import type { ScrollAreaEdges } from "../../registry/uiora/scroll-area/scroll-area";

const activityItems = [
  { name: "林夏", initials: "林", action: "批准了「新手引导改版」", when: "2 分钟" },
  { name: "陈默", initials: "陈", action: "合并了「结算测试偶发失败」的修复", when: "9 分钟" },
  { name: "周宁", initials: "周", action: "分享了「九月留存报告」", when: "21 分钟" },
  { name: "金大伟", initials: "金", action: "轮换了预发环境的 API 密钥", when: "38 分钟" },
  { name: "苏晴", initials: "苏", action: "把供应商评审改到了周四", when: "1 小时" },
  { name: "贾斯敏", initials: "贾", action: "在「定价页 v3」留下 4 条评论", when: "1 小时" },
  { name: "王珂", initials: "王", action: "把工作节点扩到了 12 个", when: "2 小时" },
  { name: "许宁", initials: "许", action: "关闭了「北辰续约」", when: "3 小时" },
  { name: "韩雨薇", initials: "韩", action: "处理了 18 张支持工单", when: "4 小时" },
  { name: "马特奥", initials: "马", action: "把 iOS 4.12 发布到 TestFlight", when: "5 小时" },
  { name: "奈森", initials: "奈", action: "安排了 Q4 规划外出", when: "6 小时" },
  { name: "艾娃", initials: "艾", action: "上线了秋季邮件活动", when: "昨天" },
];

const roomItems = [
  { name: "客厅", note: "木梁，亚麻沙发", icon: Armchair },
  { name: "阳光房", note: "六人圆桌", icon: Sun },
  { name: "书房", note: "绿墙，胡桃木桌", icon: BookOpen },
  { name: "卧室", note: "条纹亚麻，橡木床", icon: BedDouble },
  { name: "阅读角", note: "扶手椅与脚凳", icon: Armchair },
  { name: "泳池屋", note: "玻璃墙，长泳池", icon: Waves },
];

export function ActivityAndRooms() {
  const railRef = React.useRef<HTMLDivElement>(null);
  const [edges, setEdges] = React.useState<ScrollAreaEdges>({
    top: false,
    bottom: false,
    left: false,
    right: false,
  });

  const page = (direction: -1 | 1) => {
    const node = railRef.current;
    if (!node) return;
    node.scrollBy({ left: direction * Math.round(node.clientWidth * 0.8), behavior: "smooth" });
  };

  return (
    <div className="s-expand-scroll-demo">
      <section className="s-expand-panel" aria-labelledby="s-expand-activity-title">
        <header className="s-expand-panel-head">
          <h3 className="s-expand-panel-title" id="s-expand-activity-title">
            动态
          </h3>
        </header>
        <ScrollArea className="s-expand-list" label="团队动态">
          <ul className="s-expand-items">
            {activityItems.map((item) => (
              <li key={item.name} className="s-expand-item">
                <span className="s-expand-avatar" aria-hidden="true">
                  {item.initials}
                </span>
                <p className="s-expand-text">
                  <span className="s-expand-name">{item.name}</span> {item.action}
                </p>
                <span className="s-expand-when">{item.when}</span>
              </li>
            ))}
          </ul>
        </ScrollArea>
      </section>
      <section className="s-expand-panel" aria-labelledby="s-expand-rooms-title">
        <header className="s-expand-panel-head">
          <h3 className="s-expand-panel-title" id="s-expand-rooms-title">
            房间
          </h3>
          <div className="s-expand-arrows">
            <button
              type="button"
              className="s-expand-arrow"
              aria-label="上一组房间"
              disabled={!edges.left}
              onClick={() => page(-1)}
            >
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="s-expand-arrow"
              aria-label="下一组房间"
              disabled={!edges.right}
              onClick={() => page(1)}
            >
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>
        </header>
        <ScrollArea
          orientation="horizontal"
          snap="x mandatory"
          label="房间"
          viewportRef={railRef}
          onEdgeChange={setEdges}
        >
          <ul className="s-expand-rail">
            {roomItems.map((item) => {
              const RoomIcon = item.icon;
              return (
                <li key={item.name} className="s-expand-room">
                  <span className="s-expand-room-photo" aria-hidden="true">
                    <RoomIcon size={40} strokeWidth={1.25} />
                  </span>
                  <span className="s-expand-room-name">{item.name}</span>
                  <span className="s-expand-room-note">{item.note}</span>
                </li>
              );
            })}
          </ul>
        </ScrollArea>
      </section>
    </div>
  );
}

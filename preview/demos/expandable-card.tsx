/**
 * ExpandableCard 演示（预览专用，不进 registry files）。
 */
import { ExpandableCard } from "../../registry/uiora/expandable-card/expandable-card";

export function TeamPlan() {
  return (
    <div className="s-expand-center">
      <ExpandableCard
        title="团队版"
        description="为协作团队准备的席位与权限"
        width={340}
        expandedWidth={460}
      >
        <ul className="s-expand-card-list">
          <li>最多 25 个成员席位，按需增减</li>
          <li>共享模板、组件与统一品牌</li>
          <li>审计日志与成员管理后台</li>
        </ul>
      </ExpandableCard>
    </div>
  );
}

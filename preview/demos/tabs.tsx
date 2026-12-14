/**
 * Tabs 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../registry/uiora/tabs/tabs";

export function WorkspaceTabs() {
  return (
    <div className="s-nav-tabs-preview">
      <Tabs defaultValue="overview">
        <TabsList aria-label="工作区视图">
          <TabsTrigger value="overview">概览</TabsTrigger>
          <TabsTrigger value="activity">动态</TabsTrigger>
          <TabsTrigger value="settings">设置</TabsTrigger>
        </TabsList>
        <TabsContent value="overview">
          <p className="s-nav-caption">这个工作区的概况与当前健康状态。</p>
        </TabsContent>
        <TabsContent value="activity">
          <p className="s-nav-caption">最近 24 小时的部署、告警与权限变更。</p>
        </TabsContent>
        <TabsContent value="settings">
          <p className="s-nav-caption">成员、通知与计费的默认值。</p>
        </TabsContent>
      </Tabs>
    </div>
  );
}

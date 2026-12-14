/**
 * Drawer 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { Button } from "../../registry/uiora/button/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerTrigger,
} from "../../registry/uiora/drawer/drawer";

export function DetailsDrawer() {
  const [stage, setStage] = React.useState<HTMLDivElement | null>(null);

  return (
    <div className="s-overlay-demo">
      <div className="s-drawer-stage" ref={setStage}>
        <Drawer>
          <DrawerTrigger asChild>
            <button type="button" className="s-quiet">
              Open details
            </button>
          </DrawerTrigger>
          <DrawerContent
            container={stage}
            side="right"
            title="Launch details"
            description="Northwind onboarding refresh"
          >
            <div className="s-drawer-body">
              <div className="s-detail">
                <span>Owner</span>
                <span>Emma Collins</span>
              </div>
              <div className="s-detail">
                <span>Due</span>
                <span>Oct 16</span>
              </div>
              <div className="s-detail">
                <span>Status</span>
                <span>In review</span>
              </div>
              <DrawerClose asChild>
                <Button className="s-drawer-done">Done</Button>
              </DrawerClose>
            </div>
          </DrawerContent>
        </Drawer>
      </div>
    </div>
  );
}

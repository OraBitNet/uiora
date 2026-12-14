/**
 * Calendar 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { Calendar } from "../../registry/uiora/calendar/calendar";

export function PickerCalendar() {
  const [date, setDate] = React.useState<Date | undefined>(undefined);

  // 挂载后再写入当月日期，避免服务端渲染与客户端日期不一致。
  React.useEffect(() => {
    const now = new Date();
    setDate(new Date(now.getFullYear(), now.getMonth(), 11));
  }, []);

  return (
    <div className="s-calendar-demo">
      <div className="s-calendar-frame">
        <div className="s-calendar-card">
          <Calendar value={date} onChange={setDate} showToday />
        </div>
      </div>
    </div>
  );
}

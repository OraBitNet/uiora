/**
 * DatePicker 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { DatePicker } from "../../registry/uiora/date-picker/date-picker";

export function DueDatePicker() {
  const [date, setDate] = React.useState<Date | undefined>(undefined);

  return (
    <div style={{ width: 360 }}>
      <DatePicker
        label="到期日"
        description="点击展开月历"
        value={date}
        onChange={setDate}
        showToday
      />
    </div>
  );
}

/**
 * TimePicker 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { TimePicker } from "../../registry/uiora/time-picker/time-picker";

export function ReminderTimes() {
  const [time, setTime] = React.useState("09:30");
  const [evening, setEvening] = React.useState("18:00");

  return (
    <div style={{ display: "grid", width: 360, gap: 16 }}>
      <TimePicker
        label="提醒时间"
        value={time}
        onChange={setTime}
        minuteStep={15}
      />
      <TimePicker
        label="值班开始"
        value={evening}
        onChange={setEvening}
        minuteStep={30}
        format="24h"
      />
    </div>
  );
}

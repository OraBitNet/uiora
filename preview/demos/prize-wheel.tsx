import { PrizeWheel } from "../../registry/uiora/prize-wheel/prize-wheel";

export function LaunchRewards() {
  return (
    <PrizeWheel
      title="Spin for a reward"
      description=""
      labels={{ hint: "Flick the wheel, or hold Spin to wind it up." }}
      showOdds={false}
    />
  );
}

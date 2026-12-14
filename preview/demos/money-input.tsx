/**
 * MoneyInput 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { Button } from "../../registry/uiora/button/button";
import { MoneyInput } from "../../registry/uiora/money-input/money-input";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function Payment() {
  const [cents, setCents] = React.useState<number | null>(6000);
  const [sent, setSent] = React.useState(false);

  return (
    <div className="s-money-demo">
      <form
        className="s-money-card"
        onSubmit={(event) => {
          event.preventDefault();
          setSent(true);
        }}
      >
        <header className="s-money-header">
          <img
            className="s-money-avatar"
            src="/media/people/jasmine-brooks.svg"
            alt=""
            width={40}
            height={40}
          />
          <div className="s-money-who">
            <h3 className="s-money-title">Pay Jasmine Brooks</h3>
            <p className="s-money-meta">Studio lunch, Thursday</p>
          </div>
        </header>
        <MoneyInput
          label="Amount"
          value={cents}
          onValueChange={(next) => {
            setCents(next);
            setSent(false);
          }}
          currencies={["USD"]}
          min={100}
          max={248000}
          quickAdd={[10, 50, 100]}
          description="Arrow keys step by 1, Shift by 10"
        />
        <footer className="s-money-footer">
          <p className="s-money-balance">
            Balance <span className="s-money-figure">$2,480.00</span>
          </p>
          <Button type="submit">Pay {usd.format((cents ?? 0) / 100)}</Button>
        </footer>
        {sent && (
          <div className="s-money-sent">
            <span className="s-money-sent-inner">Payment sent to Jasmine Brooks</span>
          </div>
        )}
      </form>
    </div>
  );
}

/**
 * PhoneInput 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { Button } from "../../registry/uiora/button/button";
import { PhoneInput } from "../../registry/uiora/phone-input/phone-input";

export function MobileNumber() {
  const [phone, setPhone] = React.useState("");
  const [valid, setValid] = React.useState(false);
  const [sent, setSent] = React.useState(false);

  return (
    <div className="s-phone-demo">
      <form
        className="s-phone-form"
        onSubmit={(event) => {
          event.preventDefault();
          setSent(true);
        }}
      >
        <PhoneInput
          label="Mobile number"
          value={phone}
          onValueChange={(value, details) => {
            setPhone(value);
            setValid(details.valid);
            setSent(false);
          }}
          defaultCountry="US"
          description="Type + to search by calling code"
        />
        <div className="s-phone-foot">
          <Button type="submit" className="s-phone-submit" disabled={!valid}>
            Send code
          </Button>
        </div>
        {sent && (
          <div className="s-phone-sent">
            <span className="s-phone-sent-inner">Code sent to {phone}</span>
          </div>
        )}
      </form>
    </div>
  );
}

import * as React from "react";
import {
  CartFly,
  CartFlyButton,
  CartFlyCart,
} from "../../registry/uiora/cart-fly/cart-fly";
import "./cart-fly.demo.css";

const objects = [
  { id: "lamp", name: "Opal lamp", detail: "Opal glass", price: 186 },
  { id: "carafe", name: "Ribbed carafe", detail: "Blown glass, 1 L", price: 64 },
  { id: "cups", name: "Blue cups", detail: "Set of two", price: 48 },
  { id: "throw", name: "Linen throw", detail: "Stonewashed", price: 118 },
].map((object) => ({ ...object, image: `/media/photos/${object.id}.webp` }));

export function StudioObjects() {
  const bagId = React.useId();
  const trigger = React.useRef<HTMLButtonElement>(null);
  const bag = React.useRef<HTMLDivElement>(null);
  const [open, setOpen] = React.useState(false);
  const [items, setItems] = React.useState<Record<string, number>>({});
  const count = Object.values(items).reduce((sum, value) => sum + value, 0);
  const subtotal = objects.reduce((sum, object) => sum + object.price * (items[object.id] ?? 0), 0);

  React.useEffect(() => {
    if (!open) return;
    const dismiss = (event: Event) => {
      if (!bag.current?.contains(event.target as Node)) setOpen(false);
    };
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      trigger.current?.focus();
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("keydown", onEscape);
    };
  }, [open]);

  return (
    <CartFly
      className="uiora-example-cartfly"
      count={count}
      onAdd={({ id }) => {
        if (id) setItems((current) => ({ ...current, [id]: (current[id] ?? 0) + 1 }));
      }}
    >
      <header className="uiora-example-cartfly-head">
        <h3>Studio objects</h3>
        <div ref={bag} className="uiora-example-cartfly-bag">
          <CartFlyCart>
            Bag
            <button
              ref={trigger}
              type="button"
              aria-label={count ? `Bag, ${count} ${count === 1 ? "item" : "items"}` : "Bag, empty"}
              aria-expanded={open}
              aria-controls={bagId}
              aria-haspopup="dialog"
              onClick={() => setOpen((value) => !value)}
            />
          </CartFlyCart>
          <div className="uiora-example-cartfly-popover" id={bagId} role="dialog" aria-label="Shopping bag" hidden={!open}>
            {count === 0 ? <p>Your bag is empty.</p> : (
              <>
                {objects.filter((object) => items[object.id]).map((object) => (
                  <div className="uiora-example-cartfly-item" key={object.id}>
                    <img src={object.image} alt="" />
                    <div>{object.name}<span>Qty {items[object.id]}</span></div>
                    <span>${object.price * items[object.id]}</span>
                  </div>
                ))}
                <div className="uiora-example-cartfly-subtotal">Subtotal<span>${subtotal}</span></div>
                <button type="button" onClick={() => {
                  setItems({});
                  trigger.current?.focus();
                }}>Clear bag</button>
              </>
            )}
          </div>
        </div>
      </header>
      <div className="uiora-example-cartfly-grid">
        {objects.map((object) => (
          <article key={object.id} className="uiora-example-cartfly-card" data-cart-fly-item={object.id}>
            <img src={object.image} alt="" data-cart-fly-source="" />
            <div>
              <h4>{object.name}</h4>
              <p><span>{object.detail}</span><span>${object.price}</span></p>
            </div>
            <CartFlyButton item={{ id: object.id, label: object.name, image: object.image }} />
          </article>
        ))}
      </div>
    </CartFly>
  );
}

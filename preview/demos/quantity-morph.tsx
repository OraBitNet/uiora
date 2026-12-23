import * as React from "react";
import { QuantityMorph } from "../../registry/uiora/quantity-morph/quantity-morph";
import "./quantity-morph.demo.css";

const dishes = [
  { id: "salmon", name: "Seared salmon", detail: "Charred lemon", price: 24, limit: 9 },
  { id: "tasting-plate", name: "Tasting plate", detail: "Five courses", price: 38, limit: 3 },
  { id: "house-red", name: "House red", detail: "500 ml", price: 22, limit: 9 },
];

export function TonightsMenu() {
  const titleId = React.useId();
  const [quantities, setQuantities] = React.useState<Record<string, number>>({ salmon: 1 });
  const count = Object.values(quantities).reduce((sum, value) => sum + value, 0);
  const total = dishes.reduce((sum, dish) => sum + dish.price * (quantities[dish.id] ?? 0), 0);

  return (
    <section className="uiora-example-card-menu" aria-labelledby={titleId}>
      <header>
        <h3 id={titleId}>Tonight’s menu</h3>
        <span>Ready in 25 min</span>
      </header>
      <ul className="uiora-example-menu">
        {dishes.map((dish) => (
          <li className="uiora-example-menu-row" key={dish.id}>
            <img src={`/media/photos/${dish.id}.webp`} alt="" />
            <div>
              <h4>{dish.name}</h4>
              <p>{dish.detail}</p>
              <span>${dish.price}</span>
            </div>
            <QuantityMorph
              value={quantities[dish.id] ?? 0}
              onValueChange={(value) => setQuantities((current) => ({ ...current, [dish.id]: value }))}
              max={dish.limit}
              aria-label={`Add ${dish.name}`}
              label={`${dish.name} quantity`}
              size="sm"
            />
          </li>
        ))}
      </ul>
      <footer aria-live="polite" aria-atomic="true">
        <span>{count ? `${count} ${count === 1 ? "item" : "items"}` : "Nothing added yet"}</span>
        <strong>${total}</strong>
      </footer>
    </section>
  );
}

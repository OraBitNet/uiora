/**
 * QuantityMorph 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { QuantityMorph } from "../../registry/uiora/quantity-morph/quantity-morph";

const dishes = [
  {
    id: "burrata",
    name: "Burrata & heirloom tomato",
    detail: "Basil oil, sea salt, grilled sourdough",
    price: "$16",
    image: "/media/photos/terracotta-waves.jpg",
  },
  {
    id: "cavatelli",
    name: "Handmade cavatelli",
    detail: "Sweet corn, brown butter, parmesan",
    price: "$24",
    image: "/media/photos/glass-carafe.jpg",
  },
  {
    id: "cake",
    name: "Olive oil cake",
    detail: "Whipped crème fraîche, lemon zest",
    price: "$12",
    image: "/media/photos/sea-at-dusk.jpg",
  },
];

export function TonightsMenu() {
  const titleId = React.useId();
  const [quantities, setQuantities] = React.useState<Record<string, number>>({
    burrata: 1,
    cavatelli: 0,
    cake: 0,
  });

  const setQuantity = (id: string, next: number) =>
    setQuantities((current) => ({ ...current, [id]: next }));
  const itemCount = Object.values(quantities).reduce(
    (sum, value) => sum + value,
    0,
  );

  return (
    <section className="s-demo-card s-demo-card-menu" aria-labelledby={titleId}>
      <div className="s-demo-top">
        <div className="s-demo-heading">
          <h3 id={titleId} className="s-demo-title">Tonight’s menu</h3>
          <p className="s-demo-meta">Table 12 · service until 10:30</p>
        </div>
        <span className="s-demo-menu-count">
          {itemCount} {itemCount === 1 ? "item" : "items"}
        </span>
      </div>
      <div className="s-demo-menu">
        {dishes.map((dish) => (
          <article className="s-demo-menu-row" key={dish.id}>
            <img className="s-demo-menu-photo" src={dish.image} alt="" />
            <div className="s-demo-menu-copy">
              <div className="s-demo-menu-title">
                <h4>{dish.name}</h4>
                <span>{dish.price}</span>
              </div>
              <p>{dish.detail}</p>
            </div>
            <QuantityMorph
              value={quantities[dish.id] ?? 0}
              onValueChange={(value) => setQuantity(dish.id, value)}
              min={1}
              max={8}
              addLabel="Add"
              label={`${dish.name} quantity`}
              size="sm"
            />
          </article>
        ))}
      </div>
    </section>
  );
}

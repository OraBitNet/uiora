/**
 * CartFly 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import {
  CartFly,
  CartFlyButton,
  CartFlyCart,
} from "../../registry/uiora/cart-fly/cart-fly";

interface StudioObject {
  id: string;
  name: string;
  detail: string;
  price: string;
  image: string;
}

const objects: StudioObject[] = [
  {
    id: "carafe",
    name: "Glass carafe",
    detail: "Hand-blown · 1.1 L",
    price: "$84",
    image: "/media/photos/glass-carafe.jpg",
  },
  {
    id: "dusk",
    name: "Sea at dusk",
    detail: "Archival print · 40 × 50",
    price: "$120",
    image: "/media/photos/sea-at-dusk.jpg",
  },
  {
    id: "waves",
    name: "Terracotta waves",
    detail: "Woven textile · 60 × 90",
    price: "$160",
    image: "/media/photos/terracotta-waves.jpg",
  },
  {
    id: "notebook",
    name: "Studio notebook",
    detail: "Linen cover · 192 pages",
    price: "$32",
    image: "/media/photos/glass-carafe.jpg",
  },
];

export function StudioObjects() {
  const titleId = React.useId();
  const [lastAdded, setLastAdded] = React.useState<string | null>(null);

  return (
    <CartFly
      className="s-demo-cartfly"
      defaultCount={1}
      onAdd={(item) => setLastAdded(item.label ?? "Object")}
    >
      <header className="s-demo-cartfly-head">
        <div className="s-demo-heading">
          <h3 id={titleId} className="s-demo-title">
            Studio objects
          </h3>
          <p className="s-demo-meta">
            {lastAdded ? `${lastAdded} added just now` : "Small runs, made nearby"}
          </p>
        </div>
        <CartFlyCart label="Studio cart" />
      </header>

      <div className="s-demo-cartfly-grid">
        {objects.map((object) => (
          <article
            key={object.id}
            className="s-demo-cartfly-card"
            data-cart-fly-item={object.id}
            data-cart-fly-label={object.name}
            data-cart-fly-image={object.image}
          >
            <div className="s-demo-cartfly-photo">
              <img
                src={object.image}
                alt=""
                data-cart-fly-source=""
                loading="lazy"
              />
            </div>
            <div className="s-demo-cartfly-copy">
              <div>
                <h4>{object.name}</h4>
                <p>{object.detail}</p>
              </div>
              <span>{object.price}</span>
            </div>
            <CartFlyButton
              item={{ id: object.id, label: object.name, image: object.image }}
              addLabel="Add to cart"
              addedLabel="Added"
            />
          </article>
        ))}
      </div>
    </CartFly>
  );
}

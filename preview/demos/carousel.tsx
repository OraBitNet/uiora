/**
 * Carousel 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { Carousel } from "../../registry/uiora/carousel/carousel";

const photo = (name: string) => `/media/photos/${name}.jpg`;

const products = [
  { name: "Oak lounge chair", price: "$1,450", src: photo("lounge-chair"), alt: "Oak lounge chair with a linen cushion", position: "50% 62%" },
  { name: "Opal table lamp", price: "$640", src: photo("table-lamp"), alt: "Opal glass table lamp switched on", position: "50% 55%" },
  { name: "Stonewashed linen throw", price: "$180", src: photo("linen-throw"), alt: "Stonewashed linen throw folded on a bench", position: "50% 50%" },
  { name: "Ribbed glass carafe", price: "$95", src: photo("glass-carafe"), alt: "Ribbed glass carafe on a pale table", position: "50% 50%" },
  { name: "Sea at dusk", price: "$220", src: photo("sea-at-dusk"), alt: "Calm sea at dusk under a heavy sky", position: "50% 50%" },
];

export function StudioCarousel() {
  return (
    <div className="s-media-carousel">
      <Carousel label="From the studio" slideSize="min(74cqw, 256px)" interval={5200}>
        {products.map(product => (
          <figure className="s-media-carousel-card" key={product.name}>
            <img
              className="s-media-carousel-photo"
              src={product.src}
              alt={product.alt}
              style={{ objectPosition: product.position }}
            />
            <figcaption className="s-media-carousel-caption">
              <p className="s-media-carousel-name">{product.name}</p>
              <p className="s-media-carousel-price">{product.price}</p>
            </figcaption>
          </figure>
        ))}
      </Carousel>
    </div>
  );
}

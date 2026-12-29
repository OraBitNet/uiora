import { useEffect, useState } from "react";
import { Check, RotateCcw, ShoppingBag } from "lucide-react";
import { ProductGallery, isSoldOut } from "../../registry/uiora/product-gallery/product-gallery";
import { Button } from "../../registry/uiora/button/button";
import "./product-gallery.demo.css";

const colors = [
  { value: "oat", label: "Oat", swatch: "oklch(87% .033 81)" },
  { value: "forest", label: "Forest", swatch: "oklch(41% .049 147)" },
  { value: "walnut", label: "Walnut", swatch: "oklch(43% .067 49)" },
].map((c) => ({
  ...c,
  images: ["duvet on a walnut bed", "pillow shams", "linen seam detail"].map((view, i) => ({
    src: `/media/linen/${c.value}-${i + 1}.webp`,
    alt: `${c.label} ${view}`,
  })),
}));
const sizes = [
  { value: "twin", label: "Twin", price: 188, soldOut: ["walnut"] },
  { value: "full", label: "Full", price: 218 },
  { value: "queen", label: "Queen", price: 248 },
  { value: "king", label: "King", price: 278, soldOut: ["forest"] },
  { value: "cal", label: "Cal king", price: 298, soldOut: true },
];

export function LinenSet() {
  const [color, setColor] = useState("oat");
  const [size, setSize] = useState<string | null>(null);
  const [bag, setBag] = useState(0);
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (!message) return;
    const timeout = setTimeout(() => setMessage(""), 1700);
    return () => clearTimeout(timeout);
  }, [message]);
  const price = sizes.find((s) => s.value === size)?.price ?? 248;
  function add() {
    if (!size) {
      setMessage("Choose a size first");
      return;
    }
    setBag((n) => n + 1);
    setMessage("Added to bag");
  }
  return (
    <div className="linen-card">
      <ProductGallery
        label="Washed linen duvet set"
        colors={colors}
        sizes={sizes}
        color={color}
        size={size}
        onColorChange={(value) => {
          setColor(value);
          setMessage("");
        }}
        onSizeChange={(value) => {
          setSize(value);
          setMessage("");
        }}
        aspectRatio={1}
        header={
          <header>
            <h3>
              Washed linen duvet set{" "}
              <span>
                <ShoppingBag size={15} />
                {bag}
              </span>
            </h3>
            <p>
              ${price} <small>{size ? "Cover and two shams" : "Queen set"}</small>
            </p>
          </header>
        }
        footer={
          <footer>
            <Button onClick={add} aria-live="polite">
              {message === "Added to bag" && <Check size={14} />}
              {message || (size ? `Add to bag · $${price}` : "Add to bag")}
            </Button>
            <div>
              Sold out ·{" "}
              {sizes
                .filter((s) => isSoldOut(s, color))
                .map((s) => s.label)
                .join(", ")}
              {bag > 0 && (
                <button
                  type="button"
                  aria-label="Empty bag"
                  onClick={() => {
                    setBag(0);
                    setMessage("");
                  }}
                >
                  <RotateCcw size={14} />
                </button>
              )}
            </div>
          </footer>
        }
      />
    </div>
  );
}

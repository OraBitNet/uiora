import { SearchResults } from "../../registry/uiora/blocks/search-results/search-results";

export function Default() {
  return (
    <div
      style={{
        display: "grid",
        width: "100%",
        gridTemplateColumns: "minmax(0, 1fr)",
        minHeight: "var(--preview-min-height, 100vh)",
        placeItems: "center",
        padding: "var(--preview-padding, 24px)",
        boxSizing: "border-box",
      }}
    >
      <div style={{ width: "min(1240px, 100%)" }}>
        <SearchResults />
      </div>
    </div>
  );
}

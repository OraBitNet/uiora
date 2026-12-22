import { SearchResults } from "../../registry/uiora/blocks/search-results/search-results";

export function Default() {
  return (
    <div
      style={{
        display: "grid",
        minHeight: "100vh",
        placeItems: "center",
        padding: 24,
        boxSizing: "border-box",
      }}
    >
      <div style={{ width: "min(1240px, 100%)" }}>
        <SearchResults />
      </div>
    </div>
  );
}

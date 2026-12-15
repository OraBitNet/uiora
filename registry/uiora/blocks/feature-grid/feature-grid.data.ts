export interface FeatureGridItem {
  tag: string;
  title: string;
  description: string;
}

export const featureGridSample: readonly FeatureGridItem[] = [
  {
    tag: "Tokens",
    title: "One visual language",
    description: "Every surface, control and state reads from the same semantic tokens.",
  },
  {
    tag: "Motion",
    title: "Motion with intent",
    description: "Springs and durations are shared, so interactions feel like one product.",
  },
  {
    tag: "Access",
    title: "Keyboard first",
    description: "Focus rings, ARIA semantics and reduced-motion branches ship with every block.",
  },
];

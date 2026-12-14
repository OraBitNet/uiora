/**
 * ChipGroup 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { AnimatePresence, motion, useReducedMotion, type Transition } from "motion/react";
import { Button } from "../../registry/uiora/button/button";
import { ChipGroup } from "../../registry/uiora/chip-group/chip-group";
import { SegmentedControl } from "../../registry/uiora/segmented-control/segmented-control";

const topicOptions = [
  "Typography",
  "Color",
  "Motion",
  "Accessibility",
  "Layout",
  "Components",
  "Icons",
  "Research",
  "Prototyping",
  "Design tokens",
  "Illustration",
].map((topic) => ({ value: topic, label: topic }));

const resources = [
  { title: "Type scale for dense dashboards", author: "Emma Collins", kind: "Guide", topics: ["Typography", "Layout"] },
  { title: "Variable fonts in product UI", author: "Marcus Johnson", kind: "Video", topics: ["Typography"] },
  { title: "Choosing an accessible accent", author: "Ava Mitchell", kind: "Guide", topics: ["Color", "Accessibility"] },
  { title: "OKLCH palettes, explained", author: "Sofia Ramirez", kind: "Guide", topics: ["Color", "Design tokens"] },
  { title: "Spring motion cheat sheet", author: "Jasmine Brooks", kind: "Template", topics: ["Motion"] },
  { title: "Reduced motion patterns", author: "Ava Mitchell", kind: "Guide", topics: ["Motion", "Accessibility"] },
  { title: "Focus states that survive dark mode", author: "Emma Collins", kind: "Kit", topics: ["Accessibility", "Components"] },
  { title: "Twelve-column grid for marketing pages", author: "Marcus Johnson", kind: "Template", topics: ["Layout"] },
  { title: "Icon stroke and optical size", author: "Sofia Ramirez", kind: "Guide", topics: ["Icons"] },
  { title: "Command menu anatomy", author: "Jasmine Brooks", kind: "Kit", topics: ["Components"] },
  { title: "Interviewing power users", author: "Ava Mitchell", kind: "Guide", topics: ["Research"] },
  { title: "Prototyping gestures in Framer", author: "Marcus Johnson", kind: "Video", topics: ["Prototyping", "Motion"] },
  { title: "Token naming conventions", author: "Sofia Ramirez", kind: "Guide", topics: ["Design tokens"] },
  { title: "Spot illustrations in two weights", author: "Emma Collins", kind: "Kit", topics: ["Illustration", "Icons"] },
  { title: "Empty states that teach", author: "Jasmine Brooks", kind: "Guide", topics: ["Components", "Illustration"] },
  { title: "Diary studies on a budget", author: "Ava Mitchell", kind: "Template", topics: ["Research"] },
  { title: "Line length and reading comfort", author: "Emma Collins", kind: "Guide", topics: ["Typography", "Accessibility"] },
  { title: "Dark mode surface ramps", author: "Sofia Ramirez", kind: "Kit", topics: ["Color"] },
  { title: "Responsive tables", author: "Marcus Johnson", kind: "Guide", topics: ["Layout", "Components"] },
  { title: "Clickable prototype checklist", author: "Jasmine Brooks", kind: "Template", topics: ["Prototyping"] },
  { title: "Scroll-linked motion without jank", author: "Marcus Johnson", kind: "Video", topics: ["Motion"] },
  { title: "Contrast audit sheet", author: "Ava Mitchell", kind: "Template", topics: ["Accessibility", "Color"] },
  { title: "Icon grid templates", author: "Sofia Ramirez", kind: "Template", topics: ["Icons"] },
  { title: "Usability test script", author: "Emma Collins", kind: "Template", topics: ["Research", "Prototyping"] },
];

const matchOptions = [
  { value: "any", label: "Any topic" },
  { value: "one", label: "One topic" },
];

export function Topics() {
  const reduced = useReducedMotion();
  const [topics, setTopics] = React.useState(["Motion"]);
  const [match, setMatch] = React.useState("any");
  const [height, setHeight] = React.useState(0);
  const contentRef = React.useRef<HTMLDivElement>(null);

  const matched = resources.filter((resource) =>
    resource.topics.some((topic) => topics.includes(topic)),
  );
  const visible = matched.slice(0, 3);
  const rest = matched.length - visible.length;

  React.useLayoutEffect(() => {
    const content = contentRef.current;
    if (!content || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      setHeight(entry.borderBoxSize?.[0]?.blockSize ?? content.offsetHeight);
    });
    observer.observe(content);
    return () => observer.disconnect();
  }, []);

  const enter = reduced
    ? { opacity: 0 }
    : { opacity: 0, y: 6, filter: "blur(4px)" };
  const exit = reduced ? { opacity: 0 } : { opacity: 0, filter: "blur(4px)" };
  const itemTransition: Transition = reduced
    ? { duration: 0.15 }
    : { type: "spring", stiffness: 380, damping: 34 };

  return (
    <div className="s-chip-demo">
      <ChipGroup
        label="Topics"
        options={topicOptions}
        value={topics}
        onValueChange={setTopics}
        multiple={match === "any"}
        maxVisible={6}
      />
      <motion.div
        className="s-chip-list-frame"
        initial={false}
        animate={{ height }}
        transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 34 }}
      >
        <div ref={contentRef} className="s-chip-list-content">
          <AnimatePresence mode="popLayout" initial={false}>
            {matched.length ? (
              <motion.ul
                key="list"
                className="s-chip-list"
                aria-label="Matching resources"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.15 } }}
                transition={{ duration: 0.15 }}
              >
                <AnimatePresence mode="popLayout" initial={false}>
                  {visible.map((resource) => (
                    <motion.li
                      key={resource.title}
                      layout="position"
                      className="s-chip-row"
                      initial={enter}
                      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                      exit={exit}
                      transition={itemTransition}
                    >
                      <span className="s-chip-row-title">{resource.title}</span>
                      <span className="s-chip-row-meta">
                        {resource.author} · {resource.kind}
                      </span>
                    </motion.li>
                  ))}
                  {rest > 0 ? (
                    <motion.li
                      key="rest"
                      layout="position"
                      className="s-chip-row s-chip-rest"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={exit}
                      transition={itemTransition}
                    >
                      <span>
                        +<span className="s-chip-inline-count">{rest}</span> more
                      </span>
                    </motion.li>
                  ) : null}
                </AnimatePresence>
              </motion.ul>
            ) : (
              <motion.div
                key="empty"
                className="s-chip-empty"
                initial={enter}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={exit}
                transition={itemTransition}
              >
                <p className="s-chip-empty-title">No topic selected</p>
                <p className="s-chip-empty-text">
                  Pick a topic to see matching resources.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
      <div className="s-chip-footer">
        <SegmentedControl
          label="Match"
          options={matchOptions}
          value={match}
          onValueChange={(value) => {
            setMatch(value);
            if (value === "one") setTopics((previous) => previous.slice(0, 1));
          }}
        />
        <Button
          className="s-chip-clear"
          variant="ghost"
          size="sm"
          onClick={() => setTopics([])}
          disabled={!topics.length}
        >
          Clear filters
        </Button>
      </div>
    </div>
  );
}
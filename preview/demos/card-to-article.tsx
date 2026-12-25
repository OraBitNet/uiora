/**
 * CardToArticle 演示（预览专用，不进 registry files）。
 */
import { CardToArticle } from "../../registry/uiora/card-to-article/card-to-article";
import type { ArticleItem } from "../../registry/uiora/card-to-article/card-to-article";
import "./card-to-article.demo.css";

const stories: ArticleItem[] = [
  {
    id: "house-summer",
    title: "A house built for summer",
    excerpt: "Thick masonry, deep eaves, and a courtyard that moves the sea air through every room.",
    image: "/media/editorial/pool-house.webp",
    imageAlt: "A bright living room opening onto a summer terrace",
    meta: "Field notes · 6 min read",
    category: "Case study",
    readTime: "5 min read",
    body: (
      <>
        <p>The brief asked for a house that could close its eyes at noon. The answer was not more glass, but more wall: a deep brick spine that holds the morning cool and releases it after sunset.</p>
        <h3>Rooms around a pocket of air</h3>
        <p>Each room opens onto a narrow courtyard. On warm days the lower doors stay shut and the upper vents pull a slow current through the house, carrying the smell of rosemary from the terrace.</p>
        <blockquote>“We wanted the building to do the work before the machinery did.”</blockquote>
        <p>The palette is limited on purpose: brick, lime plaster, oak, and one long bench that runs from the kitchen to the garden. Nothing shines enough to compete with the light.</p>
      </>
    ),
  },
  {
    id: "lisbon",
    title: "Three slow days in Lisbon",
    excerpt: "A study of the last hour before dusk, when the horizon becomes a room of its own.",
    image: "/media/editorial/lisbon-tram.webp",
    imageAlt: "A warm red house on a quiet Lisbon street",
    meta: "Photo essay · 4 min read",
    category: "Travel",
    readTime: "4 min read",
    body: (
      <>
        <p>At this hour the sea stops reflecting colour and starts holding it. The water darkens first, then the sky follows, and for a few minutes the line between them becomes something you can almost walk toward.</p>
        <p>We stayed until the last boat turned into a single mark. The camera was set low, close enough to the stones that every small wave arrived with a shadow.</p>
      </>
    ),
  },
  {
    id: "live-menus",
    title: "Live menus",
    excerpt: "A table set for four, and the small choreography of passing plates.",
    image: "/media/editorial/chef-plating.webp",
    imageAlt: "A composed plate of seasonal food on a warm table",
    meta: "At home · 3 min read",
    category: "Changelog",
    readTime: "2 min read",
    body: (
      <>
        <p>The best table is rarely the most arranged one. A stack of plates, a jug that sweats, a spoon left where it was needed: these are the marks of a meal that has already begun.</p>
        <p>We cooked what the market had: bitter greens, a piece of fish, bread that was a little too dark. The plate did the rest.</p>
      </>
    ),
  },
  {
    id: "seasons",
    title: "Planning in seasons",
    excerpt: "On lampshades, wool, and the architecture of a corner that feels finished.",
    image: "/media/editorial/mountain-ridges.webp",
    imageAlt: "Layered hills fading into the evening",
    meta: "Interiors · 5 min read",
    category: "Essay",
    readTime: "6 min read",
    body: (
      <>
        <p>A room needs one place where the light lands softly. In winter that place becomes the centre of the house: a chair, a low table, and a lamp that makes the walls seem closer than they are.</p>
        <h3>The corner as a small building</h3>
        <p>We moved the lamp three times before it settled. The final position was the one that left the bookcase half in shadow.</p>
      </>
    ),
  },
];

export function JournalStories() {
  return (
    <div className="cta-demo">
      <CardToArticle items={stories} closeLabel="Close story" aspectRatio={1.33} />
    </div>
  );
}

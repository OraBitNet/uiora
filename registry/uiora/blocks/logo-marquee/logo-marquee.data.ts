/** Invented illustrative tool marks for the logo marquee. Replace with your own brands. */
export interface LogoMarqueeBrand {
  name: string;
  /** Monochrome SVG path(s) drawn in the current text color inside a 0 0 24 24 box. */
  paths: string[];
  /** Optional viewBox override for marks that are not on the 24 unit grid. */
  viewBox?: string;
}

export type LogoMarqueeTone = "color" | "mono";

export const logoMarqueeBrands: LogoMarqueeBrand[] = [
  { name: "Northwind", paths: ["M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 4a6 6 0 1 1 0 12 6 6 0 0 1 0-12Z"] },
  { name: "Cobalt", paths: ["M12 2 22 12 12 22 2 12 12 2Z"] },
  { name: "Meridian", paths: ["M3 5h18v3H3zM3 10.5h18v3H3zM3 16h18v3H3z"] },
  { name: "Quanta", paths: ["M12 2 21 7v10l-9 5-9-5V7l9-5Z"] },
  { name: "Vellum", paths: ["M12 3 22 21H2L12 3Z"] },
  { name: "Nimbus", paths: ["M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Z"] },
  { name: "Tessera", paths: ["M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z"] },
];

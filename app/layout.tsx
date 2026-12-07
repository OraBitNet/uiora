import type { Metadata } from "next";
import { Geist, Inter } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "uiora：开源 React 组件库",
    template: "%s · uiora",
  },
  description:
    "一套语义化 token、CSS Modules 与八个可复制的 React 组件。通过 shadcn registry 分发，代码属于你。",
};

const themeScript = `try{var t=localStorage.getItem("uiora-theme");if(t==="dark"||t==="light"){document.documentElement.dataset.theme=t}var a=localStorage.getItem("uiora-accent");if(a){document.documentElement.dataset.accent=a}}catch(e){}`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="zh-CN"
      data-accent="neutral"
      suppressHydrationWarning
      className={`${geist.variable} ${inter.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <SiteHeader />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}

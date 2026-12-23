/**
 * 组件源码里的 CSS Modules 由打包器处理，这里只给 TypeScript 提供最小声明，
 * 让 registry 源码可以在没有 Next.js 类型注入的情况下独立 typecheck。
 */
declare module "*.module.css" {
  const classes: Record<string, string>;
  export default classes;
}

declare module "*.demo.css";

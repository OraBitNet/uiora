import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Share Sheet",
  description:
    "A compact share action with link access, channels, recent recipients and inline confirmation.",
  descriptionZh:
    "从按钮展开的分享面板，含链接权限、分享渠道、最近联系人和发送确认。",
  status: "stable",
  preview: { strategy: "inline" },
  dependencies: ["@radix-ui/react-dialog", "lucide-react", "motion"],
  registryDependencies: [
    "@uiora/cx",
    "@uiora/motion-tokens",
    "@uiora/copy-button",
    "@uiora/animated-counter",
  ],
  whenToUse:
    "Share a file with recent collaborators. Use share-access for ongoing permission management.",
  whenToUseZh:
    "适合向最近协作者分享文件或链接。长期成员权限管理用 share-access。",
} satisfies ComponentDefinition;

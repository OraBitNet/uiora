/**
 * ButtonGroup 演示（预览专用，不进 registry files）。
 */
import { Forward, Reply, ReplyAll } from "lucide-react";
import { ButtonGroup } from "../../registry/uiora/button-group/button-group";

const groupItems = [
  { id: "reply", label: "回复", icon: <Reply size={15} />, onSelect: () => {} },
  {
    id: "reply-all",
    label: "全部回复",
    icon: <ReplyAll size={15} />,
    onSelect: () => {},
  },
  {
    id: "forward",
    label: "转发",
    icon: <Forward size={15} />,
    onSelect: () => {},
  },
];

const groupMenu = {
  label: "更多操作",
  items: [
    { id: "archive", label: "归档" },
    { id: "delete", label: "删除", destructive: true },
  ],
};

export function MailActions() {
  return <ButtonGroup label="邮件操作" items={groupItems} menu={groupMenu} />;
}

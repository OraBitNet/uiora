export { CrmInboxScreen as default, CrmInboxScreen } from "../../screens/crm/crm-workspace";
export { CrmInboxScreen as CrmInbox } from "../../screens/crm/crm-workspace";
import type { CrmWorkspaceProps } from "../../screens/crm/crm-workspace";
export type { CrmWorkspaceProps };
export interface CrmInboxProps { threads?: import("../../screens/crm/crm.data").CrmInboxThread[]; onChange?: CrmWorkspaceProps["onChange"]; }

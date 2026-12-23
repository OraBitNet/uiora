export { CrmContactsScreen as default, CrmContactsScreen } from "../../screens/crm/crm-workspace";
export { CrmContactsScreen as CrmContacts } from "../../screens/crm/crm-workspace";
import type { CrmWorkspaceProps } from "../../screens/crm/crm-workspace";
export type { CrmWorkspaceProps };
export interface CrmContactsProps { contacts?: import("../../screens/crm/crm.data").CrmContact[]; onChange?: CrmWorkspaceProps["onChange"]; }

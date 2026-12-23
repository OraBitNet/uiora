export { CrmDealsScreen as default, CrmDealsScreen } from "../../screens/crm/crm-workspace";
export { CrmDealsScreen as CrmDeals } from "../../screens/crm/crm-workspace";
import type { CrmWorkspaceProps } from "../../screens/crm/crm-workspace";
export type { CrmWorkspaceProps };
export interface CrmDealsProps { deals?: import("../../screens/crm/crm.data").CrmDeal[]; onChange?: CrmWorkspaceProps["onChange"]; }

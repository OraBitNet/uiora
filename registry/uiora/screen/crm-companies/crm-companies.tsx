export { CrmCompaniesScreen as default, CrmCompaniesScreen } from "../../screens/crm/crm-workspace";
export { CrmCompaniesScreen as CrmCompanies } from "../../screens/crm/crm-workspace";
import type { CrmWorkspaceProps } from "../../screens/crm/crm-workspace";
export type { CrmWorkspaceProps };
export interface CrmCompaniesProps { companies?: import("../../screens/crm/crm.data").CrmCompany[]; onChange?: CrmWorkspaceProps["onChange"]; }

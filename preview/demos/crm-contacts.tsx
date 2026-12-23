import CrmContacts from "../../registry/uiora/screen/crm-contacts/crm-contacts";
export function Default() {
  return (
    <CrmContacts
      workspace="Arc CRM"
    />
  );
}

export function Companies() {
  return (
    <CrmContacts
      defaultPage="companies"
      workspace="Arc CRM"
    />
  );
}

export function Deals() {
  return (
    <CrmContacts
      defaultPage="deals"
      workspace="Arc CRM"
    />
  );
}

export function Tasks() {
  return (
    <CrmContacts
      defaultPage="tasks"
      workspace="Arc CRM"
    />
  );
}

export function Record() {
  return (
    <CrmContacts
      defaultPage="people"
      defaultSelectedId="contact-olivia-bennett"
    />
  );
}

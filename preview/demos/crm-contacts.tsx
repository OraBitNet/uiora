import { useState } from "react";
import CrmContacts, {
  type CrmContact,
} from "../../registry/uiora/screen/crm-contacts/crm-contacts";
import {
  sampleContacts,
  sampleOwners,
} from "../../registry/uiora/screen/crm-contacts/crm.data";

function useCrmExampleState() {
  const [contacts, setContacts] = useState<CrmContact[]>(sampleContacts);

  return {
    contacts,
    onContactsChange: setContacts,
  };
}

export function Default() {
  const { contacts, onContactsChange } = useCrmExampleState();

  return (
    <CrmContacts
      contacts={contacts}
      onContactsChange={onContactsChange}
      owners={sampleOwners}
      currentUser="Ryan Sullivan"
      currentUserEmail="ryan@vela.so"
      workspace="Arc CRM"
    />
  );
}

export function Companies() {
  const { contacts, onContactsChange } = useCrmExampleState();

  return (
    <CrmContacts
      contacts={contacts}
      onContactsChange={onContactsChange}
      owners={sampleOwners}
      currentUser="Ryan Sullivan"
      currentUserEmail="ryan@vela.so"
      defaultPage="companies"
      workspace="Arc CRM"
    />
  );
}

export function Deals() {
  const { contacts, onContactsChange } = useCrmExampleState();

  return (
    <CrmContacts
      contacts={contacts}
      onContactsChange={onContactsChange}
      owners={sampleOwners}
      currentUser="Ryan Sullivan"
      currentUserEmail="ryan@vela.so"
      defaultPage="deals"
      workspace="Arc CRM"
    />
  );
}

export function Tasks() {
  const { contacts, onContactsChange } = useCrmExampleState();

  return (
    <CrmContacts
      contacts={contacts}
      onContactsChange={onContactsChange}
      owners={sampleOwners}
      currentUser="Ryan Sullivan"
      currentUserEmail="ryan@vela.so"
      defaultPage="tasks"
      workspace="Arc CRM"
    />
  );
}

export function Record() {
  const { contacts, onContactsChange } = useCrmExampleState();

  return (
    <CrmContacts
      contacts={contacts}
      onContactsChange={onContactsChange}
      owners={sampleOwners}
      currentUser="Ryan Sullivan"
      currentUserEmail="ryan@vela.so"
      defaultPage="people"
      defaultSelectedId="contact-olivia-bennett"
      workspace="Arc CRM"
    />
  );
}

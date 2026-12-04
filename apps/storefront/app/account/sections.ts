import { ACCOUNT_PATH } from "./paths";

export interface AccountSection {
  label: string;
  to: string;
  end: boolean;
}

export const accountSections: readonly AccountSection[] = [
  { label: "Zamówienia", to: `${ACCOUNT_PATH}/zamowienia`, end: false },
  { label: "Książka adresowa", to: `${ACCOUNT_PATH}/adresy`, end: false },
  { label: "Dane konta", to: ACCOUNT_PATH, end: true },
];

import { ACCOUNT_PATH } from "./paths";

export interface AccountSection {
  label: string;
  to: string;
  end: boolean;
}

export const accountSections: readonly AccountSection[] = [
  { label: "Dane konta", to: ACCOUNT_PATH, end: true },
  { label: "Zamówienia", to: `${ACCOUNT_PATH}/zamowienia`, end: false },
  { label: "Adresy", to: `${ACCOUNT_PATH}/adresy`, end: false },
];

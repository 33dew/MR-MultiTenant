import { ACCOUNT_PATH } from "./paths";

export interface AccountSection {
  label: string;
  to: string;
  available: boolean;
}

export const accountSections: readonly AccountSection[] = [
  { label: "Dane konta", to: ACCOUNT_PATH, available: true },
  { label: "Zamówienia", to: `${ACCOUNT_PATH}/zamowienia`, available: false },
  { label: "Adresy", to: `${ACCOUNT_PATH}/adresy`, available: false },
];

import { SectionPage } from "~/components/section-page";
import { pageTitle } from "~/navigation";

export function meta() {
  return [{ title: pageTitle("Klienci") }];
}

export default function Customers() {
  return (
    <SectionPage
      title="Klienci"
      description="Konta klientów i ich zamówienia we wszystkich sklepach."
    />
  );
}

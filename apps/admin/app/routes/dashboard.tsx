import { SectionPage } from "~/components/section-page";
import { pageTitle } from "~/navigation";

export function meta() {
  return [{ title: pageTitle("Dashboard") }];
}

export default function Dashboard() {
  return (
    <SectionPage
      title="Dashboard"
      description="Przychody, liczba zamówień i najlepiej sprzedające się produkty."
    />
  );
}

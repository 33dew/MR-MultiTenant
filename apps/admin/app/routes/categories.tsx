import { SectionPage } from "~/components/section-page";
import { pageTitle } from "~/navigation";

export function meta() {
  return [{ title: pageTitle("Kategorie") }];
}

export default function Categories() {
  return <SectionPage title="Kategorie" description="Drzewo kategorii wybranego sklepu." />;
}

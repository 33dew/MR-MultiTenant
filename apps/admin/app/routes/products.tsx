import { SectionPage } from "~/components/section-page";
import { pageTitle } from "~/navigation";

export function meta() {
  return [{ title: pageTitle("Produkty") }];
}

export default function Products() {
  return (
    <SectionPage
      title="Produkty"
      description="Katalog wspólny dla wszystkich sklepów, z przypisaniem do sklepów i zdjęciami."
    />
  );
}

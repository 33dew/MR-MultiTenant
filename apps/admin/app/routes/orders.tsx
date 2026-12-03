import { SectionPage } from "~/components/section-page";
import { pageTitle } from "~/navigation";

export function meta() {
  return [{ title: pageTitle("Zamówienia") }];
}

export default function Orders() {
  return (
    <SectionPage
      title="Zamówienia"
      description="Zamówienia ze wszystkich sklepów lub z wybranego, ze zmianą statusu."
    />
  );
}

import { SectionPage } from "~/components/section-page";
import { pageTitle } from "~/navigation";

export function meta() {
  return [{ title: pageTitle("Sklepy") }];
}

export default function Stores() {
  return <SectionPage title="Sklepy" description="Sklepy, ich domeny, waluta, język i motyw." />;
}

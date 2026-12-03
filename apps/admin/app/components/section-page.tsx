import { Card, CardDescription, CardTitle } from "@multitenant/ui";

import { PageHeader } from "./page-header";

export interface SectionPageProps {
  title: string;
  description: string;
}

export function SectionPage({ title, description }: SectionPageProps) {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader title={title} description={description} />
      <Card tone="soft">
        <CardTitle>Brak danych</CardTitle>
        <CardDescription>Ta sekcja zostanie podłączona do API w kolejnym etapie.</CardDescription>
      </Card>
    </div>
  );
}

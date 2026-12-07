import { type JsonLdObject, serializeJsonLd } from "~/seo/json-ld";

export function JsonLd({ data }: { data: JsonLdObject }) {
  return (
    <script
      type="application/ld+json"
      // biome-ignore lint/security/noDangerouslySetInnerHtml: serializeJsonLd escapes every character that could close the script element
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}

import { ChevronDownIcon } from "@multitenant/ui";
import { useId } from "react";

export function ProductSpecs({
  specs,
}: {
  specs: ReadonlyArray<{ label: string; value: string }>;
}) {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId}>
      <h2 id={headingId} className="eyebrow mb-2 text-ink-3">
        Specyfikacja
      </h2>
      <dl className="m-0 grid grid-cols-[minmax(7rem,10rem)_1fr] text-sm">
        {specs.map((spec) => (
          <div key={spec.label} className="contents">
            <dt className="border-b border-line py-2.5 pr-4 text-ink-2">{spec.label}</dt>
            <dd className="m-0 border-b border-line py-2.5 text-ink">{spec.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function ProductFaq({
  questions,
}: {
  questions: ReadonlyArray<{ question: string; answer: string }>;
}) {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="flex flex-col">
      <h2 id={headingId} className="eyebrow mb-2 text-ink-3">
        Pytania i odpowiedzi
      </h2>
      {questions.map((item) => (
        <details
          key={item.question}
          className="group border-b border-line py-3.5 preset-zabawki:border-b-2 preset-zabawki:border-ink"
        >
          <summary className="flex cursor-pointer list-none items-start justify-between gap-4 font-semibold [&::-webkit-details-marker]:hidden">
            <h3 className="m-0 text-[0.9375rem]">{item.question}</h3>
            <ChevronDownIcon
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 transition-transform group-open:rotate-180"
            />
          </summary>
          <p className="mt-2.5 mb-0 whitespace-pre-line text-sm text-ink-2">{item.answer}</p>
        </details>
      ))}
    </section>
  );
}

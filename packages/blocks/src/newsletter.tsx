import { Button, type ButtonVariant, cx, TextField } from "@multitenant/ui";

export const NEWSLETTER_PATH = "/newsletter";
export const NEWSLETTER_PRIVACY_HREF = "/polityka-prywatnosci";
export const NEWSLETTER_HONEYPOT_FIELD = "website";
export const NEWSLETTER_CONSENT_TEXT =
  "Chcę dostawać newsletter sklepu (nowości i promocje) na podany adres e-mail. Zgodę mogę wycofać w każdej chwili linkiem z każdej wiadomości.";

export interface NewsletterFieldsProps {
  buttonLabel: string;
  buttonVariant?: ButtonVariant;
  defaultEmail?: string;
  error?: string;
  pending?: boolean;
  pendingLabel?: string;
  noteClassName?: string;
}

export function NewsletterFields({
  buttonLabel,
  buttonVariant = "primary",
  defaultEmail,
  error,
  pending = false,
  pendingLabel = "Zapisywanie…",
  noteClassName,
}: NewsletterFieldsProps) {
  return (
    <>
      <div className="flex flex-wrap items-start gap-2">
        <TextField
          label="Adres e-mail"
          hideLabel
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          maxLength={255}
          placeholder="Twój adres e-mail"
          defaultValue={defaultEmail}
          error={error}
          className="flex-[1_1_14rem]"
        />
        <Button type="submit" variant={buttonVariant} disabled={pending}>
          {pending ? pendingLabel : buttonLabel}
        </Button>
      </div>
      <div aria-hidden="true" className="absolute -left-[9999px] size-px overflow-hidden">
        <label>
          Zostaw to pole puste
          <input type="text" name={NEWSLETTER_HONEYPOT_FIELD} tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <p className={cx("text-xs", noteClassName)}>
        {NEWSLETTER_CONSENT_TEXT}{" "}
        <a href={NEWSLETTER_PRIVACY_HREF} className="link">
          Polityka prywatności
        </a>
      </p>
    </>
  );
}

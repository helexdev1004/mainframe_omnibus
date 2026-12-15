import { pageHref, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n";
import AuthLayout from "./AuthLayout";
import MeetingForm from "./MeetingForm";

/**
 * "Book a meeting" in one language, at /meeting/ and /<locale>/meeting/:
 * a request to meet the team, who reply by email to agree a time. Every
 * "Book a meeting" button on the site leads here.
 */
export default function MeetingPage({ locale }: { locale: Locale }) {
  const dictionary = getDictionary(locale);
  const t = dictionary.meeting;

  return (
    <AuthLayout
      locale={locale}
      page="meeting"
      eyebrow={t.eyebrow}
      title={t.title}
      accent={t.accent}
      intro={t.intro}
      aside={
        <>
          <h2 className="auth-aside-title">{t.nextTitle}</h2>
          <ol className="auth-next">
            {t.next.map((step, index) => (
              <li key={step.title}>
                <span aria-hidden className="auth-next-number">
                  {index + 1}
                </span>
                <div>
                  <p className="text-[16.5px] font-bold leading-snug">{step.title}</p>
                  <p className="mt-1 text-[15px] leading-[1.45] text-white/65">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </>
      }
    >
      <MeetingForm
        t={t}
        labels={dictionary.register.fields}
        register={{ errors: dictionary.register.errors, emailPlaceholder: dictionary.register.emailPlaceholder }}
        errors={dictionary.errors}
        optional={dictionary.common.optional}
        loading={dictionary.common.loading}
        locale={locale}
        homeHref={pageHref(locale)}
      />
    </AuthLayout>
  );
}

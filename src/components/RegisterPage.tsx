import { pageHref, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n";
import AuthLayout from "./AuthLayout";
import RegisterForm from "./RegisterForm";

/**
 * The registration page in one language: a request for access, since
 * accounts are created by the team. Rendered at /register/ and
 * /<locale>/register/.
 */
export default function RegisterPage({ locale }: { locale: Locale }) {
  const dictionary = getDictionary(locale);
  const t = dictionary.register;

  return (
    <AuthLayout
      locale={locale}
      page="register"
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
      <RegisterForm
        t={t}
        errors={dictionary.errors}
        locale={locale}
        homeHref={pageHref(locale)}
        loginHref={pageHref(locale, "login")}
      />
    </AuthLayout>
  );
}

import { pageHref, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n";
import AuthLayout from "./AuthLayout";
import { Check } from "./Icons";
import PasswordForm, { ByToken } from "./PasswordForm";

/**
 * The password page in one language, at /password/ and /<locale>/password/.
 * Without a token in the address it is "forgot password"; with the token
 * from an email it is where a password is chosen – for a new account
 * (activation) or an existing one (reset).
 */
export default function PasswordPage({ locale }: { locale: Locale }) {
  const dictionary = getDictionary(locale);
  const t = dictionary.password;

  return (
    <AuthLayout
      locale={locale}
      page="password"
      eyebrow={t.eyebrow}
      title={<ByToken withToken={t.set.title} without={t.forgot.title} />}
      accent={<ByToken withToken={t.set.accent} without={t.forgot.accent} />}
      intro={<ByToken withToken={t.set.intro} without={t.forgot.intro} />}
      aside={
        <>
          <h2 className="auth-aside-title">{t.asideTitle}</h2>
          <ul className="auth-next">
            {t.aside.map((item) => (
              <li key={item}>
                <span aria-hidden className="auth-next-number">
                  <Check size={17} strokeWidth={2.6} />
                </span>
                <p className="self-center text-[15.5px] leading-[1.45] text-white/75">{item}</p>
              </li>
            ))}
          </ul>
        </>
      }
    >
      <PasswordForm
        t={t}
        login={dictionary.login}
        errors={dictionary.errors}
        loginHref={pageHref(locale, "login")}
        portalHref={pageHref(locale, "portal")}
      />
    </AuthLayout>
  );
}

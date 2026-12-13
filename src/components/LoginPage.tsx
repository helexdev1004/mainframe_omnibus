import { pageHref, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n";
import AuthLayout from "./AuthLayout";
import { ArrowRight } from "./Icons";
import LoginForm from "./LoginForm";
import DemoAccounts from "./platform/DemoAccounts";

/**
 * The login page in one language. Rendered at /login/ and /<locale>/login/.
 * Accounts are created by the team, so those without one are pointed to
 * the registration page rather than to a sign-up form.
 */
export default function LoginPage({ locale }: { locale: Locale }) {
  const dictionary = getDictionary(locale);
  const t = dictionary.login;

  return (
    <AuthLayout
      locale={locale}
      page="login"
      eyebrow={t.eyebrow}
      title={t.title}
      accent={t.accent}
      intro={t.intro}
      aside={
        <>
          <h2 className="auth-aside-title">{t.noAccount}</h2>
          <div className="auth-invite">
            <p className="text-[16px] leading-[1.5] text-white/75">{t.noAccountBody}</p>
            <a
              href={pageHref(locale, "register")}
              className="btn btn-ghost mt-5 h-12 px-6 text-[15px]"
            >
              {t.requestAccess}
              <ArrowRight size={17} />
            </a>
          </div>
          <DemoAccounts t={dictionary.demo} />
        </>
      }
    >
      <LoginForm
        t={t}
        errors={dictionary.errors}
        portalHref={pageHref(locale, "portal")}
        passwordHref={pageHref(locale, "password")}
      />
    </AuthLayout>
  );
}

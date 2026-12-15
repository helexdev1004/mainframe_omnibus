"use client";

import { useEffect, useState } from "react";
import type { Dictionary } from "@/i18n";
import { problemText, readAccount, ApiProblem } from "@/platform/client/api";
import { usePublicWaves } from "@/platform/client/publicWaves";
import type { Wave } from "@/platform/core/types";
import { monthYear } from "@/platform/format";
import { ArrowRight } from "../Icons";
import BookPrompt from "./BookPrompt";
import { Loading, Note } from "./ui";
import { byMonth, filterWaves, MonthHeading, WaveFilters, WaveRow } from "./wave";
import WaveCalendar, { useWavesView, ViewSwitch } from "./WaveCalendar";

type Copy = Pick<
  Dictionary,
  | "schedule"
  | "timings"
  | "phases"
  | "price"
  | "waves"
  | "bookPrompt"
  | "common"
  | "errors"
  | "wavesLive"
  | "calendar"
>;

/**
 * The full schedule: every published wave that has not finished, month by
 * month, with its four dates and its price. Anyone can read it; booking
 * asks a visitor to log in.
 */
export default function ScheduleList({
  locale,
  names,
  t,
  links,
}: {
  locale: string;
  /** market names in this language, by market code */
  names: Record<string, string>;
  t: Copy;
  links: { portal: string; login: string; register: string };
}) {
  const { data, failed } = usePublicWaves();
  const [market, setMarket] = useState("");
  const [type, setType] = useState("");
  const [prompt, setPrompt] = useState<Wave | null>(null);
  const [chosen, choose] = useWavesView();
  // a link from the homepage to a month's waves opens the list at that month
  const [toMonth, setToMonth] = useState(false);
  const view = toMonth ? "list" : chosen;

  useEffect(() => {
    if (window.location.hash.startsWith("#m-")) setToMonth(true);
  }, []);

  useEffect(() => {
    if (!data || !toMonth) return;
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ block: "start" });
  }, [data, toMonth]);

  if (failed) return <Note tone="bad">{problemText(t.errors, new ApiProblem("network"))}</Note>;
  if (!data) return <Loading label={t.common.loading} />;
  if (!data.waves.length) return <p className="pf-empty">{t.wavesLive.empty}</p>;

  const shown = filterWaves(data.waves, market, type);
  const name = (wave: Wave) => names[wave.market] ?? wave.market.toUpperCase();

  // booking needs an account: a visitor who is not logged in is told so
  const book = (wave: Wave) => {
    if (readAccount()) window.location.assign(`${links.portal}?view=wave&id=${wave.id}`);
    else setPrompt(wave);
  };

  return (
    <>
      <WaveFilters
        waves={data.waves}
        names={names}
        locale={locale}
        t={t}
        market={market}
        type={type}
        onMarket={setMarket}
        onType={setType}
        shown={shown.length}
        extra={
          <ViewSwitch
            value={view}
            onChange={(next) => {
              setToMonth(false);
              choose(next);
            }}
            t={t.calendar}
          />
        }
      />

      {!shown.length && <p className="pf-empty">{t.schedule.empty}</p>}

      {view === "calendar" && shown.length > 0 && (
        <WaveCalendar
          waves={shown}
          names={names}
          locale={locale}
          t={t.calendar}
          mode="status"
          onOpen={book}
          canOpen={(wave) => wave.phase === "open"}
        />
      )}

      {view === "list" && byMonth(shown).map(([month, waves]) => (
        <section key={month}>
          <MonthHeading month={month} locale={locale} />
          <div className="pf-stack pf-waves">
            {waves.map((wave) => (
              <WaveRow key={wave.id} wave={wave} name={name(wave)} locale={locale} t={t}>
                {wave.phase === "open" ? (
                  <a
                    href={`${links.portal}?view=wave&id=${wave.id}`}
                    aria-label={`${t.waves.book}: ${name(wave)}, ${monthYear(wave.fieldworkStart, locale)}`}
                    className="btn btn-sun pf-btn-sm"
                    onClick={(event) => {
                      // booking needs an account: a visitor who is not logged in is told so
                      if (readAccount()) return;
                      event.preventDefault();
                      setPrompt(wave);
                    }}
                  >
                    {t.waves.book}
                    <ArrowRight size={15} />
                  </a>
                ) : (
                  <span className="pf-chip" data-tone="soft">
                    {t.schedule.closed}
                  </span>
                )}
              </WaveRow>
            ))}
          </div>
        </section>
      ))}

      <BookPrompt
        wave={
          prompt && {
            id: prompt.id,
            country: name(prompt),
            when: monthYear(prompt.fieldworkStart, locale),
          }
        }
        onClose={() => setPrompt(null)}
        t={t.bookPrompt}
        closeLabel={t.common.close}
        loginHref={links.login}
        registerHref={links.register}
      />
    </>
  );
}

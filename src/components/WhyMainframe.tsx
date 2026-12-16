import type { Dictionary } from "@/i18n/dictionaries/en";
import { Bolt, Layers, ShieldCheck } from "./Icons";
import Reveal from "./Reveal";

// one icon per reason, in the order of t.reasons
const ICONS = [Bolt, Layers, ShieldCheck];

export default function WhyMainframe({ t }: { t: Dictionary["why"] }) {
  return (
    <section id="about" className="relative bg-paper">
      <div className="mx-auto max-w-[1320px] px-5 pb-20 pt-20 sm:px-8 lg:px-10 lg:pb-24 lg:pt-24">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,0.78fr)_minmax(0,1.6fr)] lg:gap-14">
          <Reveal>
            <p className="eyebrow text-[#141414]">{t.eyebrow}</p>
            <h2 className="display mt-5 text-[clamp(2.1rem,3.1vw,2.85rem)] leading-[1.06]">
              {t.title}
            </h2>
          </Reveal>

          <ul className="grid gap-9 sm:grid-cols-3 sm:gap-8 lg:border-l lg:border-black/10 lg:pl-12">
            {t.reasons.map((reason, index) => {
              const Icon = ICONS[index % ICONS.length];
              return (
                <li key={reason.title}>
                  <Reveal delay={0.1 + index * 0.1}>
                    <span className="flex h-[52px] w-[52px] items-center justify-center rounded-2xl bg-gradient-to-br from-[#fff7b3] to-sun-soft text-[#141414] shadow-[inset_0_1px_0_rgb(255_255_255/0.8)]">
                      <Icon size={26} strokeWidth={1.7} />
                    </span>
                    <h3 className="mt-5 text-[18.5px] font-bold leading-snug tracking-[-0.01em]">
                      {reason.title}
                    </h3>
                    <p className="mt-2 max-w-[280px] text-[16px] leading-[1.5] text-stone">
                      {reason.body}
                    </p>
                  </Reveal>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}

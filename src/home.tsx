import { message, type Locale, type MessageKey, type Values } from "./messages";
import type { RuleContext, RuleResolution, resolveRule } from "./rules";

const paths = {
  brand: "M12,3,20,6v5c0,4.7,-3.2,8,-8,10,-4.8,-2,-8,-5.3,-8,-10V6zM12,8v4l2.5,1.5",
  lock: "M5,10h14v11H5zM8,10V7a4,4,0,0,1,8,0v3m-4,5v2",
  bank: "m3,8,9-5,9,5H3zm1,12h16M6,10v7m6-7v7m6-7v7",
  portal: "M6,3h8l4,4v14H6zM14,3v5h4M9,13h6m-6,4h6",
  chevron: "m9,6,6,6-6,6",
  attention: "M12,7v6m0,4h.01M12,3a9,9,0,1,0,0,18,9,9,0,0,0,0,-18Z",
};

export function HomeIcon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      className="home-icon"
      viewBox="0,0,24,24"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}

export function HomeCopy({
  locale,
  id,
  values,
}: {
  locale: Locale;
  id: MessageKey;
  values?: Values;
}) {
  const copy = message(locale, id, values);
  return (
    <>
      <span lang={copy.lang}>{copy.text}</span>
      {copy.fallback && (
        <small>{message(locale, "common.englishFallback").text}</small>
      )}
    </>
  );
}

type Source = { title: MessageKey; rule: RuleResolution };
function sourceUrl(rule: RuleResolution) {
  return rule.kind === "verified"
    ? rule.sourceUrl
    : rule.kind === "source-link"
      ? rule.href
      : undefined;
}

function SourceLink({ locale, source }: { locale: Locale; source: Source }) {
  const href = sourceUrl(source.rule);
  if (!href) return null;
  const label = message(locale, "home.officialSource");
  return (
    <div className="home-source">
      <a
        href={href}
        lang={label.lang}
        rel="noreferrer"
        aria-label={label.text + " · " + message(label.lang, source.title).text}
      >
        {label.text}
      </a>
      {label.fallback && (
        <small>{message(locale, "common.englishFallback").text}</small>
      )}
    </div>
  );
}

function GuidanceCard({
  locale,
  source,
  icon,
}: {
  locale: Locale;
  source: Source;
  icon: "bank" | "portal";
}) {
  const { rule, title } = source;
  if (rule.kind === "unavailable") return null;
  const value = rule.kind === "verified" ? rule.value : null;
  const window =
    value?.kind === "window" && value.starts_after === "sms-acknowledgement"
      ? value
      : null;
  const localized =
    window &&
    new Intl.NumberFormat(message(locale, "home.portalWindow").lang, {
      style: "unit",
      unit: "hour",
      unitDisplay: "long",
    }).format(window.amount);
  return (
    <article className="home-panel home-step">
      {value ? (
        <details open>
          <summary>
            <span className="home-tile">
              <HomeIcon name={icon} />
            </span>
            <HomeCopy locale={locale} id={title} />
            <HomeIcon name="chevron" />
          </summary>
          {value.kind === "text" && <p lang="en">{value.text}</p>}
          {localized && (
            <p>
              <HomeCopy
                locale={locale}
                id="home.portalWindow"
                values={{ followUpWindow: localized }}
              />{" "}
              <HomeCopy locale={locale} id="tracker.useSms" />
            </p>
          )}
        </details>
      ) : (
        <div className="home-step-heading">
          <span className="home-tile">
            <HomeIcon name={icon} />
          </span>
          <HomeCopy locale={locale} id={title} />
        </div>
      )}
      <SourceLink locale={locale} source={source} />
    </article>
  );
}

export function HomeGuidance({
  locale,
  rules,
  context,
  call,
  footer = false,
}: {
  locale: Locale;
  rules: typeof resolveRule;
  context: RuleContext;
  call: RuleResolution;
  footer?: boolean;
}) {
  const referenceContext = { ...context, includeSourceForInapplicable: true };
  const bank: Source = {
    title: "home.bankTitle",
    rule: rules("GH-03", referenceContext),
  };
  const portal: Source = {
    title: "home.portalTitle",
    rule: rules("GH-09", referenceContext),
  };
  const tracking: Source = {
    title: "home.trackTitle",
    rule: rules("GH-26", referenceContext),
  };
  if (footer)
    return (
      <footer className="home-footer">
        <p>
          <HomeCopy locale={locale} id="home.disclaimer" />
        </p>
        <details>
          <summary>
            <HomeCopy locale={locale} id="home.sources" />
          </summary>
          {[
            { title: "call.title" as const, rule: call },
            bank,
            portal,
            tracking,
          ].map((source) => (
            <SourceLink key={source.title} locale={locale} source={source} />
          ))}
        </details>
      </footer>
    );
  return (
    <section className="home-steps" aria-labelledby="home-next">
      <h2 id="home-next">
        <HomeCopy locale={locale} id="home.next" />
      </h2>
      <GuidanceCard locale={locale} source={bank} icon="bank" />
      <GuidanceCard locale={locale} source={portal} icon="portal" />
      {tracking.rule.kind === "verified" && (
        <GuidanceCard locale={locale} source={tracking} icon="portal" />
      )}
    </section>
  );
}

export function HeroArt() {
  return (
    <svg
      className="hero-art"
      viewBox="0,0,340,265"
      aria-hidden="true"
      focusable="false"
    >
      <ellipse cx="170" cy="132" rx="149" ry="115" fill="#f2f3df" />
      <ellipse cx="165" cy="235" rx="122" ry="9" fill="#a7c0a3" opacity=".5" />
      <path d="M53,229c10-25,39-37,68-35,28,2,47,13,60,35z" fill="#a2bba0" />
      <path d="M205,228c16-30,43-45,76-39,15,3,27,16,32,39z" fill="#b8cbb0" />
      <path d="M235,164c4-42,29-59,61-64-5,31-21,54-61,64Z" fill="#c7d6ad" />
      <path
        d="M222,174c10-30,33-48,67-67"
        fill="none"
        stroke="#6d9370"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M205,112c0,35,18,58,47,70,29,-12,47,-35,47,-70V85c-16,-5,-32,-14,-47,-24,-15,10,-31,19,-47,24z"
        fill="#35664e"
      />
      <path
        d="M216,112c0,27,12,45,36,57,24,-12,36,-30,36,-57V94c-13,-5,-25,-11,-36,-19,-11,8,-23,14,-36,19z"
        fill="#e8eece"
      />
      <path
        d="m236,121,10,10,20-24"
        fill="none"
        stroke="#35664e"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M80,229v-42c0-25,19-48,43-52l28-5c22,4,38,14,46,37l16,62z"
        fill="#c38559"
      />
      <path d="m118,139,4-31,31,5,4,23c-4,12-29,19-39,3z" fill="#a86142" />
      <path
        d="M110,56c8,-13,33,-15,47,1,7,9,9,18,9,31l-6,5c-2,22,-11,34,-28,34,-19,0,-33,-20,-35,-40,-2,-13,3,-24,13,-31z"
        fill="#bb7952"
      />
      <path
        d="M102,98c-6,-9,-12,-16,-10,-27,3,-19,14,-29,31,-32,18,-4,34,4,40,18,3,7,3,12,2,19,-11,-2,-24,-10,-28,-21,-5,13,-16,19,-32,24l4,21z"
        fill="#20392e"
      />
      <path
        d="M124,108c5,4,14,4,19-1"
        fill="none"
        stroke="#6b3927"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <circle cx="148" cy="85" r="2.4" fill="#20392e" />
      <path
        d="M116,229l30-34,34-11,7-29,21,4-7,41c-2,6-6,9-12,12l-35,17z"
        fill="#bb7952"
      />
      <path
        d="m182,165,9-30a5,5,0,0,1,6-4l15,4a5,5,0,0,1,3,6l-8,29z"
        fill="#20392e"
      />
      <path d="m192,153,3-13,13,3-4,13z" fill="#dce9ce" />
      <path
        d="M180,185c0-8,2-16,6-24,3-6,7-10,11-9,4,1,4,5,3,9l-4,17z"
        fill="#bb7952"
      />
      <path
        d="M77,229v-20c0-13,8-21,20-21,10,0,19,6,23,16l10,25z"
        fill="#cf936b"
      />
    </svg>
  );
}

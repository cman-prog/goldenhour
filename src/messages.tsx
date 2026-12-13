import en from '../i18n/en.json';
import hi from '../i18n/hi.json';
import kn from '../i18n/kn.json';
import registry from '../i18n/review-status.json';

export type Locale = 'en' | 'hi' | 'kn';
export type MessageKey = keyof typeof en;
export type Values = Record<string, string>;

type Review = {
  safety_critical?: boolean;
  needs_native_review: boolean;
  source?: string;
  translation?: string;
  placeholders?: string[];
  reviewer?: string;
};
const translations: Record<Exclude<Locale, 'en'>, typeof en> = { hi, kn };
const reviews: Record<
  Exclude<Locale, 'en'>,
  Record<MessageKey, Review>
> = registry;
const signature = (message: string) =>
  (message.match(/\{\w+\}/g) ?? []).sort().join(' ');

export function message(locale: Locale, key: MessageKey, values: Values = {}) {
  const source = en[key];
  const translation = locale === 'en' ? source : translations[locale][key];
  const review = locale === 'en' ? undefined : reviews[locale][key];
  const critical = Boolean(
    reviews.hi[key].safety_critical || reviews.kn[key].safety_critical,
  );
  const approved =
    review?.needs_native_review === false &&
    review.source === source &&
    review.translation === translation &&
    review.placeholders?.slice().sort().join(' ') === signature(source) &&
    Boolean(review.reviewer);
  const fallback =
    locale !== 'en' &&
    (signature(source) !== signature(translation) || (critical && !approved));
  const template = fallback ? source : translation;
  return {
    text: template.replace(
      /\{(\w+)\}/g,
      (match, name: string) => values[name] ?? match,
    ),
    lang: fallback ? 'en' : locale,
    fallback,
  };
}

export function Text({
  locale,
  id,
  values,
}: {
  locale: Locale;
  id: MessageKey;
  values?: Values;
}) {
  const resolved = message(locale, id, values);
  return <span lang={resolved.lang}>{resolved.text}</span>;
}

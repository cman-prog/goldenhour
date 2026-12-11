export { extractText } from './parse';
export type {
  Candidate,
  Extraction,
  Field,
  SourceSpan,
  Transaction,
} from './types';
export type { ScreenshotExtractor, ScreenshotOptions } from './screenshots';

/** Call during public asset preparation. Later sessions can reopen the cache offline. */
export async function prepareScreenshotExtractor(options?: {
  installMissing?: boolean;
}) {
  const screenshots = await import('./screenshots');
  return screenshots.prepareScreenshotExtractor(options);
}

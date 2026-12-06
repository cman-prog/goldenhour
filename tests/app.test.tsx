import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { App } from '../src/App';

test('the scaffold renders its heading', () => {
  expect(renderToStaticMarkup(<App />)).toContain('<h1>GoldenHour</h1>');
});

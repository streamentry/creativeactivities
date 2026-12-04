import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { APP, STORE_NAME, mobileApplication } from './app';
import en from '../i18n/ui/en.json';

/**
 * Naming direction (maintainer decision 2026-12-04): the store listing is
 * "Art Projects & Activities" and the website tagline is "Make something
 * together". The website must name the app the way the canonical store
 * metadata does, so the two cannot drift apart.
 */
const appStore = JSON.parse(
  readFileSync(new URL('../../../metadata/app-store.en-US.json', import.meta.url), 'utf8'),
) as { name: string };
const googlePlay = JSON.parse(
  readFileSync(new URL('../../../metadata/google-play.en-US.json', import.meta.url), 'utf8'),
) as { name: string };

describe('store name and tagline', () => {
  it('uses the canonical App Store and Google Play name', () => {
    expect(STORE_NAME).toBe(appStore.name);
    expect(STORE_NAME).toBe(googlePlay.name);
    expect(APP.storeName).toBe(appStore.name);
    expect(mobileApplication().name).toBe(appStore.name);
  });

  it('keeps the device label as the alternate name', () => {
    expect(mobileApplication().alternateName).toBe('Creative Activities');
  });

  it('keeps "Make something together" as the English website tagline', () => {
    expect(en.common.brandTag).toBe('Make something together');
  });
});

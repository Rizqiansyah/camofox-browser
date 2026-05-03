import { describe, test, expect, jest } from '@jest/globals';
import { createPluginEvents } from '../../lib/plugins.js';
import { register } from './index.js';

describe('monash-okta-runtime plugin', () => {
  function makeCtx() {
    return {
      events: createPluginEvents(),
      config: {
        display: ':0',
        forceHeaded: true,
        camoufox: {
          executablePath: '/tmp/camoufox-bin',
          firefoxVersion: 146,
          locale: 'en-AU',
        },
        context: {
          locale: 'en-AU',
          timezone: 'Australia/Melbourne',
          latitude: -37.8136,
          longitude: 144.9631,
        },
        interaction: {
          humanize: true,
          nativeHumanizeMax: 0.35,
          mouseMinMs: 10,
          mouseMaxMs: 25,
          typeMinMs: 1,
          typeMaxMs: 3,
          actionPauseMinMs: 1,
          actionPauseMaxMs: 2,
        },
      },
      log: jest.fn(),
      errors: {
        StaleRefsError: class StaleRefsError extends Error {},
      },
      helpers: {},
    };
  }

  test('mutates launch options with custom camoufox executable/version/locale', async () => {
    const ctx = makeCtx();
    await register({}, ctx, {});

    const payload = {
      options: {
        env: {},
      },
    };

    await ctx.events.emitAsync('browser:launching', payload);

    expect(payload.options.executable_path).toBe('/tmp/camoufox-bin');
    expect(payload.options.ff_version).toBe(146);
    expect(payload.options.locale).toBe('en-AU');
    expect(payload.options.i_know_what_im_doing).toBe(true);
    expect(payload.options.humanize).toBe(0.35);
  });

  test('mutates default context settings on session creation', async () => {
    const ctx = makeCtx();
    await register({}, ctx, {});

    const payload = {
      userId: 'user-1',
      contextOptions: {
        viewport: { width: 1280, height: 720 },
      },
    };

    await ctx.events.emitAsync('session:creating', payload);

    expect(payload.contextOptions.locale).toBe('en-AU');
    expect(payload.contextOptions.timezoneId).toBe('Australia/Melbourne');
    expect(payload.contextOptions.geolocation).toEqual({
      latitude: -37.8136,
      longitude: 144.9631,
    });
  });

  test('declares fail-closed headed policy when forceHeaded is enabled without usable desktop', async () => {
    const ctx = makeCtx();
    await register({}, ctx, {});

    const payload = {
      existingDisplay: ':0',
      hasCompositor: false,
      useExistingDisplay: false,
      requireHeaded: false,
      allowVirtualDisplay: true,
      failReason: null,
    };

    await ctx.events.emitAsync('browser:prepareLaunch', payload);

    expect(payload.requireHeaded).toBe(true);
    expect(payload.allowVirtualDisplay).toBe(false);
    expect(payload.failReason).toContain('CAMOFOX_FORCE_HEADED');
  });

  test('handles beforeClick with humanized action path', async () => {
    const ctx = makeCtx();
    await register({}, ctx, {});

    const calls = [];
    const payload = {
      handled: false,
      result: null,
      userId: 'user-1',
      tabId: 'tab-1',
      tabState: {
        page: {
          mouse: {
            move: async () => calls.push('move'),
            down: async () => calls.push('down'),
            up: async () => calls.push('up'),
          },
          waitForTimeout: async () => {},
          viewportSize: () => ({ width: 1280, height: 720 }),
          keyboard: {
            press: async () => {},
            type: async () => {},
          },
        },
        refs: new Map(),
      },
      ref: 'e1',
      selector: null,
      resolveLocator: async () => ({
        scrollIntoViewIfNeeded: async () => {},
        boundingBox: async () => ({ x: 10, y: 20, width: 100, height: 30 }),
      }),
    };

    await ctx.events.emitAsync('tab:beforeClick', payload);

    expect(payload.handled).toBe(true);
    expect(payload.result).toEqual(expect.objectContaining({ ok: true }));
    expect(calls).toEqual(expect.arrayContaining(['move', 'down', 'up']));
  });

  test('handles beforeType with focus and progressive typing', async () => {
    const ctx = makeCtx();
    await register({}, ctx, {});

    const typed = [];
    const payload = {
      handled: false,
      result: null,
      userId: 'user-1',
      tabId: 'tab-1',
      text: 'hello',
      mode: 'fill',
      delay: 30,
      submit: true,
      tabState: {
        page: {
          mouse: {
            move: async () => {},
            down: async () => {},
            up: async () => {},
          },
          waitForTimeout: async () => {},
          viewportSize: () => ({ width: 1280, height: 720 }),
          keyboard: {
            press: async (key) => typed.push(`press:${key}`),
            type: async (text, options) => typed.push(`type:${text}:${options.delay}`),
          },
        },
        refs: new Map(),
      },
      ref: 'e1',
      selector: null,
      resolveLocator: async () => ({
        scrollIntoViewIfNeeded: async () => {},
        boundingBox: async () => ({ x: 10, y: 20, width: 100, height: 30 }),
      }),
    };

    await ctx.events.emitAsync('tab:beforeType', payload);

    expect(payload.handled).toBe(true);
    expect(payload.result).toEqual({ ok: true });
    expect(typed).toEqual(expect.arrayContaining(['type:hello:2', 'press:Enter']));
  });
});

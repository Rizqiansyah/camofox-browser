function midpoint(min, max) {
  return Math.round((min + max) / 2);
}

function randomWithinBox(box) {
  const padX = Math.min(Math.max(box.width * 0.18, 3), Math.max(3, box.width / 2 - 1));
  const padY = Math.min(Math.max(box.height * 0.18, 3), Math.max(3, box.height / 2 - 1));
  return {
    x: box.x + padX + Math.max(0, (box.width - padX * 2) / 2),
    y: box.y + padY + Math.max(0, (box.height - padY * 2) / 2),
  };
}

async function humanPause(page, minMs, maxMs) {
  await page.waitForTimeout(midpoint(minMs, maxMs));
}

async function humanClick(tabState, locator, interaction) {
  const page = tabState.page;
  await locator.scrollIntoViewIfNeeded({ timeout: 5000 });
  const box = await locator.boundingBox({ timeout: 5000 });
  if (!box) throw new Error('Element not visible (no bounding box)');
  const target = randomWithinBox(box);
  await page.mouse.move(target.x, target.y);
  await humanPause(page, 60, 180);
  await page.mouse.down();
  await page.waitForTimeout(midpoint(55, 145));
  await page.mouse.up();
  await humanPause(page, interaction.actionPauseMinMs, interaction.actionPauseMaxMs);
  return target;
}

async function humanType(tabState, locator, text, interaction, { submit = false } = {}) {
  const page = tabState.page;
  await humanClick(tabState, locator, interaction);
  await humanPause(page, interaction.actionPauseMinMs, interaction.actionPauseMaxMs);
  const modifier = process.platform === 'darwin' ? 'Meta' : 'Control';
  await page.keyboard.press(`${modifier}+A`);
  await page.waitForTimeout(midpoint(40, 120));
  await page.keyboard.press('Backspace');
  await page.waitForTimeout(midpoint(80, 180));
  const delay = midpoint(interaction.typeMinMs, interaction.typeMaxMs);
  await page.keyboard.type(text, { delay });
  if (submit) await page.keyboard.press('Enter');
}

export async function register(_app, ctx, _pluginConfig = {}) {
  const { events, config, log } = ctx;

  events.on('browser:prepareLaunch', async (payload) => {
    payload.requireHeaded = !!config.forceHeaded;
    if (payload.existingDisplay && payload.hasCompositor) {
      payload.useExistingDisplay = true;
    }
    if (config.forceHeaded) {
      payload.allowVirtualDisplay = false;
      if (!(payload.existingDisplay && payload.hasCompositor)) {
        payload.failReason = `CAMOFOX_FORCE_HEADED is set but no usable desktop/window manager was detected on DISPLAY=${payload.existingDisplay || '(unset)'}`;
      }
    }
  });

  events.on('browser:launching', async ({ options }) => {
    if (config.camoufox?.executablePath) options.executable_path = config.camoufox.executablePath;
    if (config.camoufox?.firefoxVersion) options.ff_version = config.camoufox.firefoxVersion;
    if (config.camoufox?.locale) options.locale = config.camoufox.locale;
    options.i_know_what_im_doing = true;
    options.humanize = config.interaction?.humanize ? config.interaction.nativeHumanizeMax : false;
  });

  events.on('session:creating', async ({ contextOptions }) => {
    if (contextOptions.proxy) return;
    contextOptions.locale = config.context.locale;
    contextOptions.timezoneId = config.context.timezone;
    contextOptions.geolocation = {
      latitude: config.context.latitude,
      longitude: config.context.longitude,
    };
  });

  events.on('tab:beforeClick', async (payload) => {
    if (!config.interaction?.humanize) return;
    const locator = await payload.resolveLocator({ refreshReason: 'plugin_click' });
    if (!locator) return;
    await humanClick(payload.tabState, locator, config.interaction);
    payload.handled = true;
    payload.result = { ok: true, url: payload.tabState.page.url?.() || null, refsAvailable: payload.tabState.refs.size > 0 };
    log('info', 'humanized click dispatched', { tabId: payload.tabId });
  });

  events.on('tab:beforeType', async (payload) => {
    if (!config.interaction?.humanize) return;
    const locator = await payload.resolveLocator({ refreshReason: 'plugin_type' });
    if (!locator) return;
    await humanType(payload.tabState, locator, payload.text, config.interaction, { submit: payload.submit });
    payload.handled = true;
    payload.result = { ok: true };
  });
}

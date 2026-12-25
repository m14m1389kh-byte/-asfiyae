import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';

const origin = 'http://127.0.0.1:4321';
const outDir = 'artifacts/mobile-layout-review';
await fs.mkdir(outDir, { recursive: true });

const preview = spawn('npm', ['run', 'preview', '--', '--host', '127.0.0.1'], {
  stdio: 'ignore',
  shell: process.platform === 'win32',
});
let browser;

async function waitForPreview() {
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      const response = await fetch(origin + '/fa/');
      if (response.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error('Astro preview did not start at ' + origin);
}

async function inspectPage(path, width) {
  const page = await browser.newPage({
    viewport: { width, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  const response = await page.goto(origin + path, { waitUntil: 'domcontentloaded', timeout: 30000 });
  assert(response && response.ok(), path + ' returned HTTP ' + (response?.status() ?? 'no response'));
  try {
    await page.waitForFunction(() => !document.documentElement.classList.contains('loading'), null, { timeout: 25000 });
  } catch (error) {
    throw new Error(path + ' remained in loading state. Browser errors: ' + pageErrors.join(' | ') + '. ' + String(error));
  }
  await page.evaluate(() => document.fonts.ready.then(() => true));
  if (path === '/fa/' || path === '/en/') {
    assert(['float-only-pending', 'float-only', 'float-only-fallback'].includes(
      await page.locator('.team-logo').getAttribute('data-logo-motion') || ''
    ), path + ' mobile logo must declare its pointer-free mode');
    // Fully initialize WebGL once on a representative mobile viewport; other viewports only
    // need to verify layout and the explicit no-pointer mode, avoiding repeated software-WebGL builds.
    if (path === '/fa/' && width === 390) {
      await page.waitForFunction(() => {
        const host = document.querySelector('.team-logo');
        return host?.classList.contains('ready') || Boolean(host?.dataset.logoMotion?.endsWith('fallback'));
      }, null, { timeout: 45000 });
    }
  }

  const layout = await page.evaluate(() => {
    const width = window.innerWidth;
    const root = document.documentElement;
    const lab = document.querySelector('.lab');
    const logo = document.querySelector('.team-logo');
    const logoImage = logo?.querySelector('img');
    const logoCanvas = logo?.querySelector('canvas');
    const visible = (element) => {
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      return style.display !== 'none' && style.visibility !== 'hidden' &&
        Number(style.opacity) !== 0 && rect.width > 0 && rect.height > 0;
    };
    const clipped = [...document.querySelectorAll(
      '.logo-text, .team-text p, .team-text .btn, .pf-head h1, .pf-title, .pf-section .pf-sub, .pf-tabs button, .contact-page h1, .contact-page > p, .contact-card dd, .sp-grid h2, .sp-grid p, .ftr h2, .cta-band strong'
    )].filter((element) => visible(element) && element.scrollWidth > element.clientWidth + 3)
      .slice(0, 20)
      .map((element) => ({
        selector: element.tagName.toLowerCase() + (element.className ? '.' + String(element.className).trim().replace(/\\s+/g, '.') : ''),
        scrollWidth: element.scrollWidth,
        clientWidth: element.clientWidth,
      }));
    const outside = [...document.querySelectorAll('a, button, input, select, textarea')]
      .filter((element) => visible(element) && !element.matches('.skip'))
      .filter((element) => {
        const rect = element.getBoundingClientRect();
        return rect.left < -1 || rect.right > width + 1;
      })
      .slice(0, 20)
      .map((element) => ({
        tag: element.tagName.toLowerCase(),
        text: (element.textContent || '').trim().slice(0, 50),
        left: element.getBoundingClientRect().left,
        right: element.getBoundingClientRect().right,
      }));
    const wrapperGutters = [...document.querySelectorAll('main .wrap')]
      .filter(visible)
      .map((element) => {
        const style = getComputedStyle(element);
        return {
          start: parseFloat(style.paddingInlineStart),
          end: parseFloat(style.paddingInlineEnd),
        };
      });
    const team = document.querySelector('main .team');
    const teamRect = team && visible(team) ? team.getBoundingClientRect() : null;
    const contactPage = document.querySelector('main .contact-page');
    const contactStyle = contactPage && visible(contactPage) ? getComputedStyle(contactPage) : null;
    const contentBoxes = [...document.querySelectorAll(
      'main .ab-card, main .soc-card, main .contact-card, main .pf-card, main .ab-cta'
    )].filter(visible).map((element) => {
      const rect = element.getBoundingClientRect();
      return { left: rect.left, right: rect.right };
    });
    const assistantElement = document.querySelector('.as-launch');
    const assistantRect = assistantElement?.getBoundingClientRect();
    const assistantStyle = assistantElement ? getComputedStyle(assistantElement) : null;
    const assistantParent = assistantElement?.parentElement;
    const assistantDebug = assistantStyle ? {
      cssWidth: assistantStyle.width, cssHeight: assistantStyle.height,
      transform: assistantStyle.transform, scale: assistantStyle.scale,
      translate: assistantStyle.translate, rotate: assistantStyle.rotate,
      animation: assistantStyle.animationName,
      transitionProperty: assistantStyle.transitionProperty,
      transitionDuration: assistantStyle.transitionDuration,
      inlineStyle: assistantElement.getAttribute('style'),
      inlineTransformPriority: assistantElement.style.getPropertyPriority('transform'),
      rootClasses: root.className,
      rootSize: getComputedStyle(root).getPropertyValue('--as-size').trim(),
      parentTransform: assistantParent ? getComputedStyle(assistantParent).transform : '',
      parentScale: assistantParent ? getComputedStyle(assistantParent).scale : '',
      parentRect: assistantParent ? (() => { const r = assistantParent.getBoundingClientRect(); return { width: r.width, height: r.height }; })() : null,
    } : null;
    const assistant = assistantRect ? {
      width: assistantRect.width,
      height: assistantRect.height,
      edgeClearance: Math.min(assistantRect.left, width - assistantRect.right),
      bottomClearance: window.innerHeight - assistantRect.bottom,
    } : null;
    return {
      width,
      scrollWidth: root.scrollWidth,
      mobileLite: root.classList.contains('mobile-lite'),
      introOverlay: root.classList.contains('intro'),
      labDisplay: lab ? getComputedStyle(lab).display : 'not-present',
      logoImageDisplay: logoImage ? getComputedStyle(logoImage).display : 'not-present',
      logoCanvasDisplay: logoCanvas ? getComputedStyle(logoCanvas).display : 'not-present',
      logoMotion: logo?.dataset.logoMotion || '',
      logoReady: Boolean(logo?.classList.contains('ready')),
      logoRenderFps: logo?.dataset.logoRenderFps || '',
      logoRenderDpr: logo?.dataset.logoRenderDpr || '',
      backdropAnimation: getComputedStyle(document.querySelector('.net-glow'), '::before').animationName,
      logoShadowAnimation: logo ? getComputedStyle(logo, '::after').animationName : 'not-present',
      logoShadowDuration: logo ? getComputedStyle(logo, '::after').animationDuration : 'not-present',
      assistantIdleAnimation: getComputedStyle(document.querySelector('.as-launch')).animationName,
      assistantTransform: getComputedStyle(document.querySelector('.as-launch')).transform,
      assistantScale: getComputedStyle(document.querySelector('.as-launch')).scale,
      assistantTranslate: getComputedStyle(document.querySelector('.as-launch')).translate,
      assistant,
      assistantDebug,
      wrapperGutters,
      teamEdges: teamRect ? { left: teamRect.left, right: width - teamRect.right } : null,
      contactGutters: contactStyle ? {
        start: parseFloat(contactStyle.paddingInlineStart),
        end: parseFloat(contactStyle.paddingInlineEnd),
      } : null,
      contentBoxes,
      clipped,
      outside,
    };
  });

  assert.equal(layout.mobileLite, true, path + ' did not activate mobile-lite mode');
  assert.equal(layout.introOverlay, false, path + ' kept the skipped desktop intro overlay active');
  assert(layout.scrollWidth <= width + 1, path + ' has horizontal page overflow: ' + JSON.stringify(layout));
  assert.deepEqual(layout.outside, [], path + ' has interactive controls outside viewport: ' + JSON.stringify(layout.outside));
  assert.deepEqual(layout.clipped, [], path + ' has clipped text: ' + JSON.stringify(layout.clipped));
  assert(layout.wrapperGutters.every((item) => item.start >= 15 && item.end >= 15), path + ' has a main content wrapper closer than 15px to the viewport edge: ' + JSON.stringify(layout.wrapperGutters));
  assert(!layout.teamEdges || (layout.teamEdges.left >= 15 && layout.teamEdges.right >= 15), path + ' team section lacks safe side margins: ' + JSON.stringify(layout.teamEdges));
  assert(!layout.contactGutters || (layout.contactGutters.start >= 15 && layout.contactGutters.end >= 15), path + ' contact page lacks safe side padding: ' + JSON.stringify(layout.contactGutters));
  assert(layout.contentBoxes.every((item) => item.left >= 15 && item.right >= 15), path + ' a content card sits too close to the viewport edge: ' + JSON.stringify(layout.contentBoxes));
  assert(layout.assistant && layout.assistant.width >= 60 && layout.assistant.height >= 60, path + ' assistant button is too small: ' + JSON.stringify({assistant:layout.assistant,debug:layout.assistantDebug}));
  assert.equal(layout.assistantTransform, 'none', path + ' assistant button is still transformed after mobile loading: ' + layout.assistantTransform);
  assert.equal(layout.assistantScale, 'none', path + ' assistant button is still scaled after mobile loading: ' + layout.assistantScale);
  assert.equal(layout.assistantTranslate, 'none', path + ' assistant button is still translated after mobile loading: ' + layout.assistantTranslate);
  assert(layout.assistant.edgeClearance >= 15 && layout.assistant.bottomClearance >= 15, path + ' assistant button violates mobile safe-area spacing: ' + JSON.stringify(layout.assistant));

  if (path === '/fa/' || path === '/en/') {
    assert.equal(layout.labDisplay, 'none', path + ' still displays the rotating intro gallery');
    assert.notEqual(layout.logoCanvasDisplay, 'none', path + ' does not render the 3D logo canvas');
    assert(['float-only', 'float-only-fallback', 'float-only-pending'].includes(layout.logoMotion), path + ' logo must not react to pointer input');
    if (layout.logoReady) assert.equal(layout.logoMotion, 'float-only', path + ' 3D model is not in float-only mode');
    if (layout.logoReady) assert.equal(layout.logoImageDisplay, 'none', path + ' still shows the fallback image over the 3D logo');
    if (layout.logoReady) {
      assert(Number(layout.logoRenderFps) <= 24, path + ' mobile 3D renderer exceeds its 24 FPS budget: ' + layout.logoRenderFps);
      assert(Number(layout.logoRenderDpr) <= 1.25, path + ' mobile 3D renderer exceeds its 1.25 DPR budget: ' + layout.logoRenderDpr);
    }
    else assert.notEqual(layout.logoImageDisplay, 'none', path + ' lost the static fallback image');
    assert.equal(layout.backdropAnimation, 'none', path + ' still animates the pointer-reactive backdrop');
    assert.equal(layout.logoShadowAnimation, 'team-shadow-mobile', path + ' does not synchronize the mobile logo shadow');
    assert.equal(layout.logoShadowDuration, '6.283s', path + ' logo shadow is not synchronized to the float period');
    assert.equal(layout.assistantIdleAnimation, 'none', path + ' still animates the decorative assistant button');
    await page.screenshot({
      path: `${outDir}/home-${path.includes('/fa/') ? 'fa' : 'en'}-${width}.png`,
      fullPage: false, timeout: 15000,
    });
  }

  if (path === '/fa/' && width === 390) {
    await page.locator('button[data-open="drawer"]').click();
    assert.equal(await page.locator('#drawer').evaluate((element) => element.open), true, 'mobile menu did not open');
    await page.locator('#drawer [data-close]').click();
    await page.locator('.search-trigger').click();
    assert.equal(await page.locator('#search').evaluate((element) => element.open), true, 'mobile search did not open');
    await page.locator('#search [data-close]').click();
  }

  if (path.endsWith('/works/')) {
    await page.locator('[data-cat]').first().click();
    assert.equal(await page.locator('[data-cat]').first().getAttribute('aria-pressed'), 'true', path + ' filter did not respond to tap');
    await page.locator('.pf-open').first().click();
    assert.equal(await page.locator('.pf-viewer').evaluate((element) => element.open), true, path + ' portfolio viewer did not open on touch');
    await page.locator('[data-pf-close]').click();
  }

  if (pageErrors.length) throw new Error(path + ' page errors: ' + pageErrors.join(' | '));
  await page.close();
  return layout;
}

try {
  await waitForPreview();
  assert(process.env.CHROME_PATH, 'CHROME_PATH was not set by the workflow');
  browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROME_PATH,
    args: [
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--enable-webgl',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
    ],
  });

  const report = [];
  const routesAt390 = [
    '/fa/', '/en/',
    '/fa/works/', '/en/works/',
    '/fa/about/', '/en/about/',
    '/fa/contact/', '/en/contact/',
    '/fa/social/', '/en/social/',
    '/fa/favorites/', '/en/favorites/',
  ];
  for (const path of routesAt390) report.push({ path, ...(await inspectPage(path, 390)) });

  for (const path of ['/fa/', '/en/', '/fa/works/', '/en/works/', '/fa/contact/']) {
    for (const width of [320, 360, 430]) report.push({ path, ...(await inspectPage(path, width)) });
  }

  const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await desktop.goto(origin + '/fa/', { waitUntil: 'domcontentloaded', timeout: 30000 });
  const desktopState = await desktop.evaluate(() => ({
    mobileLite: document.documentElement.classList.contains('mobile-lite'),
    labDisplay: getComputedStyle(document.querySelector('.lab')).display,
  }));
  assert.equal(desktopState.mobileLite, false, 'desktop unexpectedly entered mobile-lite mode');
  assert.notEqual(desktopState.labDisplay, 'none', 'desktop rotating intro was hidden');
  await desktop.close();

  await fs.writeFile(outDir + '/summary.json', JSON.stringify({ mobile: report, desktop: desktopState }, null, 2));
  process.stdout.write(JSON.stringify({ testedPages: report.length, desktop: desktopState, screenshots: outDir }, null, 2) + '\\n');
} finally {
  if (browser) await browser.close();
  preview.kill('SIGTERM');
}

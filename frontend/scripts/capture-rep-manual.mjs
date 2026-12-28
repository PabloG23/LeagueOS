import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BASE_URL = process.env.BASE_URL || 'http://localhost:5173';
const TENANT_SLUG = process.env.TENANT_SLUG || 'ligaMetepec';
const REP_USER = process.env.DOCS_USER;
const REP_PASS = process.env.DOCS_PASS;
const OUT_DIR = path.resolve(
  __dirname,
  '..',
  '..',
  'docs',
  'assets',
  TENANT_SLUG.toLowerCase(),
  'representante'
);

if (!REP_USER || !REP_PASS) {
  console.error(
    'Faltan credenciales. Ejecuta con DOCS_USER=<usuario> DOCS_PASS=<password> node scripts/capture-rep-manual.mjs'
  );
  process.exit(1);
}

fs.mkdirSync(OUT_DIR, { recursive: true });

async function addHighlight(page, locator, { number, color = '#ef4444' } = {}) {
  const count = await locator.count();
  if (!count) {
    console.warn(`   [warn] Selector no encontrado para badge ${number}`);
    return;
  }
  const handle = await locator.first().elementHandle();
  if (!handle) return;
  await page.evaluate(
    ({ el, number, color }) => {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const pad = 4;
      const box = document.createElement('div');
      box.dataset.docOverlay = 'true';
      Object.assign(box.style, {
        position: 'fixed',
        top: `${Math.max(2, rect.top - pad)}px`,
        left: `${Math.max(2, rect.left - pad)}px`,
        width: `${rect.width + pad * 2}px`,
        height: `${rect.height + pad * 2}px`,
        border: `3px solid ${color}`,
        borderRadius: '14px',
        boxShadow: `0 0 0 4px ${color}24`,
        pointerEvents: 'none',
        zIndex: '2147483647',
      });
      if (number !== undefined && number !== null) {
        const badge = document.createElement('div');
        badge.textContent = String(number);
        Object.assign(badge.style, {
          position: 'absolute',
          top: '-13px',
          left: '-13px',
          width: '26px',
          height: '26px',
          borderRadius: '9999px',
          backgroundColor: color,
          color: '#ffffff',
          fontSize: '13px',
          fontWeight: '800',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 2px 8px rgba(0,0,0,0.28)',
          border: '2px solid #ffffff',
        });
        box.appendChild(badge);
      }
      document.body.appendChild(box);
    },
    { el: handle, number, color }
  );
}

async function clearHighlights(page) {
  await page.evaluate(() => {
    document.querySelectorAll('[data-doc-overlay="true"]').forEach((el) => el.remove());
  });
}

async function settle(page, ms = 700) {
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(ms);
}

async function run() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 2,
    locale: 'es-MX',
  });
  const page = await context.newPage();

  try {
    // 1. Login screen
    console.log('1) Login representante');
    await page.goto(`${BASE_URL}/${TENANT_SLUG}/login`, { waitUntil: 'networkidle' });
    await settle(page, 600);
    await page.locator('input[type="text"]').first().fill(REP_USER);
    await page.locator('input[type="password"]').first().fill(REP_PASS);
    const submitBtn = page.locator('button[type="submit"]').first();
    await addHighlight(page, submitBtn, { number: 1, color: '#ef4444' });
    await page.screenshot({ path: path.join(OUT_DIR, '01-login-rep.png') });
    await clearHighlights(page);
    console.log('   Guardado: 01-login-rep.png');

    await submitBtn.click();
    await page.waitForURL(new RegExp(`/${TENANT_SLUG}/team-dashboard`), { timeout: 15000 });
    await settle(page, 1200);

    // 2. Mi Plantilla dashboard
    console.log('2) Mi Plantilla');
    await addHighlight(page, page.getByRole('button', { name: /Agregar Jugador/i }), { number: 1, color: '#ef4444' });
    await addHighlight(page, page.getByRole('button', { name: /Carga Masiva/i }), { number: 2, color: '#16a34a' });
    await addHighlight(page, page.locator('input[placeholder*="Buscar jugador"]'), { number: 3, color: '#2563eb' });
    await addHighlight(page, page.getByRole('button', { name: /Cerrar Sesión/i }), { number: 4, color: '#64748b' });
    await page.screenshot({ path: path.join(OUT_DIR, '02-mi-plantilla.png') });
    await clearHighlights(page);
    console.log('   Guardado: 02-mi-plantilla.png');

    // 3. Agregar Jugador modal
    console.log('3) Modal Agregar Jugador');
    await page.getByRole('button', { name: /Agregar Jugador/i }).first().click();
    await settle(page, 600);
    await page.screenshot({ path: path.join(OUT_DIR, '03-agregar-jugador-modal.png') });
    console.log('   Guardado: 03-agregar-jugador-modal.png');
    const closeAdd = page.locator('button:has(svg.lucide-x)').first();
    if (await closeAdd.isVisible().catch(() => false)) {
      await closeAdd.click();
      await settle(page, 400);
    } else {
      await page.reload({ waitUntil: 'networkidle' });
      await settle(page, 800);
    }

    // 4. Carga Masiva modal (reload cleanly if modal overlay stayed open)
    console.log('4) Modal Carga Masiva');
    if (await page.locator('h3:has-text("Registrar Jugador")').isVisible().catch(() => false)) {
      await page.reload({ waitUntil: 'networkidle' });
      await settle(page, 800);
    }
    await page.getByRole('button', { name: /Carga Masiva/i }).first().click();
    await settle(page, 600);
    const dlBtn = page.getByRole('button', { name: /Descargar/i }).first();
    if (await dlBtn.count()) {
      await addHighlight(page, dlBtn, { number: 1, color: '#2563eb' });
    }
    await page.screenshot({ path: path.join(OUT_DIR, '04-carga-masiva-jugadores.png') });
    await clearHighlights(page);
    console.log('   Guardado: 04-carga-masiva-jugadores.png');
    const closeBulk = page.getByRole('button', { name: /Cancelar/i }).first();
    if (await closeBulk.isVisible().catch(() => false)) {
      await closeBulk.click();
      await settle(page, 400);
    } else {
      await page.reload({ waitUntil: 'networkidle' });
      await settle(page, 800);
    }

    // 5. Player profile modal
    console.log('5) Ficha de Perfil de jugador');
    const firstPlayerHeading = page.locator('h3').filter({ hasText: /GALICIA|SOSA|MEJIA/i }).first();
    if (await firstPlayerHeading.count()) {
      await firstPlayerHeading.click();
      await settle(page, 700);
      await page.screenshot({ path: path.join(OUT_DIR, '05-verificar-jugador-pendiente.png') });
      console.log('   Guardado: 05-verificar-jugador-pendiente.png');
    } else {
      console.warn('   [warn] No se encontró tarjeta de jugador para abrir ficha.');
    }

    console.log(`\nListo. Capturas guardadas en:\n${OUT_DIR}`);
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error('Error:', err);
  process.exit(1);
});

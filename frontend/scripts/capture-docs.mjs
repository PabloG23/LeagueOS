import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BASE_URL = process.env.BASE_URL || 'http://localhost:5173';
const TENANT_SLUG = process.env.TENANT_SLUG || 'ligaMetepec';
const ADMIN_USER = process.env.DOCS_USER;
const ADMIN_PASS = process.env.DOCS_PASS;
const OUT_DIR = path.resolve(
  __dirname,
  '..',
  '..',
  'docs',
  'assets',
  TENANT_SLUG.toLowerCase(),
  'equipos'
);

if (!ADMIN_USER || !ADMIN_PASS) {
  console.error(
    'Faltan credenciales. Ejecuta con DOCS_USER=<usuario> DOCS_PASS=<password> node scripts/capture-docs.mjs'
  );
  process.exit(1);
}

fs.mkdirSync(OUT_DIR, { recursive: true });

async function addHighlight(page, locator, { number, color = '#ef4444' } = {}) {
  const handle = await locator.elementHandle();
  if (!handle) return null;
  const overlayId = `doc-hl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  await page.evaluate(
    ({ el, id, number, color }) => {
      const rect = el.getBoundingClientRect();
      const pad = 4;
      const box = document.createElement('div');
      box.id = id;
      box.dataset.docOverlay = 'true';
      Object.assign(box.style, {
        position: 'fixed',
        top: `${Math.max(2, rect.top - pad)}px`,
        left: `${Math.max(2, rect.left - pad)}px`,
        width: `${rect.width + pad * 2}px`,
        height: `${rect.height + pad * 2}px`,
        border: `3px solid ${color}`,
        borderRadius: '14px',
        boxShadow: `0 0 0 4px ${color}26`,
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
    { el: handle, id: overlayId, number, color }
  );
  return overlayId;
}

async function clearHighlights(page) {
  await page.evaluate(() => {
    document.querySelectorAll('[data-doc-overlay="true"]').forEach((el) => el.remove());
  });
}

async function settle(page, ms = 600) {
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
    const loginUrl = `${BASE_URL}/${TENANT_SLUG}/login`;
    console.log(`1) Abriendo login: ${loginUrl}`);
    await page.goto(loginUrl, { waitUntil: 'networkidle' });
    await settle(page, 800);

    const userInput = page.locator('input[type="text"]').first();
    const passInput = page.locator('input[type="password"]').first();
    const submitBtn = page.locator('button[type="submit"]').first();

    await userInput.fill(ADMIN_USER);
    await passInput.fill(ADMIN_PASS);

    await addHighlight(page, submitBtn, { number: 1, color: '#ef4444' });
    await page.screenshot({ path: path.join(OUT_DIR, '01-login.png') });
    await clearHighlights(page);
    console.log('   Guardado: 01-login.png');

    // Submit login and wait for admin teams view
    await submitBtn.click();
    await page.waitForURL(new RegExp(`/${TENANT_SLUG}/admin/teams`), { timeout: 15000 });
    await settle(page, 1200);

    // Log how many teams exist in this tenant
    const teamHeading = await page.locator('h2', { hasText: 'Equipos Activos' }).textContent().catch(() => '');
    console.log(`   Equipos encontrados: ${teamHeading?.trim() || 'desconocido'}`);

    // 2. Directorio General de Equipos with key actions highlighted
    const registrarBtn = page.getByRole('button', { name: /Registrar Equipo/i }).first();
    const cargaMasivaBtn = page.getByRole('button', { name: /Carga Masiva/i }).first();
    const searchInput = page.locator('input[placeholder*="Buscar por nombre"]').first();

    await addHighlight(page, registrarBtn, { number: 1, color: '#ef4444' });
    await addHighlight(page, cargaMasivaBtn, { number: 2, color: '#16a34a' });
    await addHighlight(page, searchInput, { number: 3, color: '#2563eb' });

    await page.screenshot({ path: path.join(OUT_DIR, '02-directorio-equipos.png') });
    await clearHighlights(page);
    console.log('   Guardado: 02-directorio-equipos.png');

    // 3. Modal: Registrar Nuevo Equipo (with dummy example filled in)
    await registrarBtn.click();
    await page.waitForSelector('h3:has-text("Registrar Nuevo Equipo")', { timeout: 10000 });
    await settle(page, 500);

    const dropzoneEl = page.locator('text=Arrastra una imagen o haz clic para seleccionar').locator('..');
    const nameInput = page.locator('input[placeholder*="Atlético"]').first();
    const repInput = page.locator('input[placeholder="Nombre completo"]').first();
    const phoneInput = page.locator('input[placeholder="10 dígitos"]').first();

    await nameInput.fill('Deportivo Metepec FC');
    await repInput.fill('Carlos Mendoza');
    await phoneInput.fill('7221234567');
    await page.waitForTimeout(300);

    const modalSubmitBtn = page.locator('form button[type="submit"]').first();
    await addHighlight(page, dropzoneEl, { number: 1, color: '#64748b' });
    await addHighlight(page, nameInput, { number: 2, color: '#2563eb' });
    await addHighlight(page, repInput, { number: 3, color: '#16a34a' });
    await addHighlight(page, phoneInput, { number: 4, color: '#16a34a' });
    await addHighlight(page, modalSubmitBtn, { number: 5, color: '#ef4444' });

    await page.screenshot({ path: path.join(OUT_DIR, '03-registrar-equipo-modal.png') });
    await clearHighlights(page);
    console.log('   Guardado: 03-registrar-equipo-modal.png');

    // Close AddTeamModal
    await page.getByRole('button', { name: /Cancelar/i }).first().click();
    await settle(page, 400);

    // 4. Modal: Carga Masiva de Equipos
    await cargaMasivaBtn.click();
    await page.waitForSelector('h3:has-text("Carga Masiva de Equipos")', { timeout: 10000 });
    await settle(page, 500);

    const downloadTemplateBtn = page.getByRole('button', { name: /Descargar Formato Base/i }).first();
    const dropZone = page.locator('h4:has-text("Seleccionar Archivo Excel")').locator('..');

    await addHighlight(page, downloadTemplateBtn, { number: 1, color: '#2563eb' });
    await addHighlight(page, dropZone, { number: 2, color: '#16a34a' });

    await page.screenshot({ path: path.join(OUT_DIR, '04-carga-masiva-modal.png') });
    await clearHighlights(page);
    console.log('   Guardado: 04-carga-masiva-modal.png');

    console.log(`\nListo. Capturas guardadas en:\n${OUT_DIR}`);
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error('Error generando capturas:', err);
  process.exit(1);
});

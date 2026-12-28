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
const ASSETS_ROOT = path.resolve(
  __dirname,
  '..',
  '..',
  'docs',
  'assets',
  TENANT_SLUG.toLowerCase()
);

if (!ADMIN_USER || !ADMIN_PASS) {
  console.error(
    'Faltan credenciales. Ejecuta con DOCS_USER=<usuario> DOCS_PASS=<password> node scripts/capture-admin-manuals.mjs'
  );
  process.exit(1);
}

function ensureDir(section) {
  const dir = path.join(ASSETS_ROOT, section);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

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

async function goNav(page, label) {
  await page.locator('aside a, nav a').filter({ hasText: new RegExp(`^${label}$`) }).first().click();
  await settle(page, 900);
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
    // Login
    console.log('Iniciando sesión...');
    await page.goto(`${BASE_URL}/${TENANT_SLUG}/login`, { waitUntil: 'networkidle' });
    await page.locator('input[type="text"]').first().fill(ADMIN_USER);
    await page.locator('input[type="password"]').first().fill(ADMIN_PASS);
    await page.locator('button[type="submit"]').first().click();
    await page.waitForURL(new RegExp(`/${TENANT_SLUG}/admin/teams`), { timeout: 15000 });
    await settle(page, 1000);

    // ─── 1. TORNEOS ───────────────────────────────────────────
    console.log('\n[1/5] Torneos');
    const torneosDir = ensureDir('torneos');
    await goNav(page, 'Torneos');

    await addHighlight(page, page.getByRole('button', { name: /Nuevo Torneo/i }), { number: 1, color: '#ef4444' });
    await addHighlight(page, page.locator('text=Torneo Apertura 2026').locator('xpath=ancestor::div[contains(@class,"rounded")][1]'), { number: 2, color: '#2563eb' });
    await page.screenshot({ path: path.join(torneosDir, '01-lista-torneos.png') });
    await clearHighlights(page);
    console.log('   Guardado: torneos/01-lista-torneos.png');

    await page.getByRole('button', { name: /Nuevo Torneo/i }).first().click();
    await settle(page, 500);
    const modalBtn = page.locator('button[type="submit"]').last();
    if (await modalBtn.count()) {
      await addHighlight(page, modalBtn, { number: 1, color: '#ef4444' });
    }
    await page.screenshot({ path: path.join(torneosDir, '02-nuevo-torneo-modal.png') });
    await clearHighlights(page);
    console.log('   Guardado: torneos/02-nuevo-torneo-modal.png');
    await page.keyboard.press('Escape');
    await settle(page, 300);
    // Click Cancelar if modal is still open
    const cancelTorneo = page.getByRole('button', { name: /Cancelar/i }).first();
    if (await cancelTorneo.isVisible().catch(() => false)) {
      await cancelTorneo.click();
      await settle(page, 300);
    }

    // ─── 2. JUGADORES ─────────────────────────────────────────
    console.log('\n[2/5] Jugadores');
    const jugadoresDir = ensureDir('jugadores');
    await goNav(page, 'Jugadores');

    await addHighlight(page, page.locator('button:has-text("-")').locator('xpath=ancestor::div[1]'), { number: 1, color: '#eab308' });
    await addHighlight(page, page.getByRole('button', { name: /Guardar Regla/i }), { number: 2, color: '#ef4444' });
    await addHighlight(page, page.locator('input[placeholder*="Buscar por nombre, CURP"]'), { number: 3, color: '#2563eb' });
    await page.screenshot({ path: path.join(jugadoresDir, '01-directorio-jugadores.png') });
    await clearHighlights(page);
    console.log('   Guardado: jugadores/01-directorio-jugadores.png');

    // Scroll down to show player table nicely
    await page.evaluate(() => window.scrollTo(0, 320));
    await page.waitForTimeout(300);
    const firstProfileBtn = page.getByRole('button', { name: /Ver Ficha Completa/i }).first();
    await addHighlight(page, firstProfileBtn, { number: 1, color: '#16a34a' });
    await page.screenshot({ path: path.join(jugadoresDir, '02-tabla-jugadores.png') });
    await clearHighlights(page);
    console.log('   Guardado: jugadores/02-tabla-jugadores.png');
    await page.evaluate(() => window.scrollTo(0, 0));

    // ─── 3. RESULTADOS ────────────────────────────────────────
    console.log('\n[3/5] Resultados');
    const resultadosDir = ensureDir('resultados');
    await goNav(page, 'Resultados');

    await addHighlight(page, page.getByRole('button', { name: /Publicar/i }), { number: 1, color: '#2563eb' });
    await addHighlight(page, page.getByRole('button', { name: /^Horario$/i }), { number: 2, color: '#64748b' });
    await addHighlight(page, page.getByRole('button', { name: /^PDFs$/i }), { number: 3, color: '#16a34a' });
    await addHighlight(page, page.getByRole('button', { name: /Cédula Digital/i }), { number: 4, color: '#ef4444' });
    await page.screenshot({ path: path.join(resultadosDir, '01-resultados-jornada.png') });
    await clearHighlights(page);
    console.log('   Guardado: resultados/01-resultados-jornada.png');

    await page.getByRole('button', { name: /^Horario$/i }).first().click();
    await settle(page, 500);
    await page.screenshot({ path: path.join(resultadosDir, '02-editar-horario-modal.png') });
    console.log('   Guardado: resultados/02-editar-horario-modal.png');
    const cancelHorario = page.getByRole('button', { name: /Cancelar/i }).first();
    if (await cancelHorario.isVisible().catch(() => false)) {
      await cancelHorario.click();
      await settle(page, 300);
    } else {
      await page.keyboard.press('Escape');
      await settle(page, 300);
    }

    // ─── 4. CAMPOS ────────────────────────────────────────────
    console.log('\n[4/5] Campos');
    const camposDir = ensureDir('campos');
    await goNav(page, 'Campos');

    await addHighlight(page, page.getByRole('button', { name: /Nueva Cancha/i }), { number: 1, color: '#ef4444' });
    await addHighlight(page, page.locator('input[placeholder*="Buscar por nombre"]'), { number: 2, color: '#2563eb' });
    await addHighlight(page, page.getByRole('button', { name: /^Editar$/i }), { number: 3, color: '#16a34a' });
    await addHighlight(page, page.getByRole('button', { name: /^Eliminar$/i }), { number: 4, color: '#64748b' });
    await page.screenshot({ path: path.join(camposDir, '01-catalogo-campos.png') });
    await clearHighlights(page);
    console.log('   Guardado: campos/01-catalogo-campos.png');

    await page.getByRole('button', { name: /Nueva Cancha/i }).first().click();
    await settle(page, 500);
    const canchaName = page.locator('input[type="text"]').last();
    if (await canchaName.isVisible().catch(() => false)) {
      await canchaName.fill('Campo 1 - Unidad Deportiva');
    }
    await page.screenshot({ path: path.join(camposDir, '02-nueva-cancha-modal.png') });
    console.log('   Guardado: campos/02-nueva-cancha-modal.png');
    const cancelCancha = page.getByRole('button', { name: /Cancelar/i }).first();
    if (await cancelCancha.isVisible().catch(() => false)) {
      await cancelCancha.click();
      await settle(page, 300);
    } else {
      await page.keyboard.press('Escape');
      await settle(page, 300);
    }

    // ─── 5. USUARIOS ──────────────────────────────────────────
    console.log('\n[5/5] Usuarios');
    const usuariosDir = ensureDir('usuarios');
    await goNav(page, 'Usuarios');

    await addHighlight(page, page.getByRole('button', { name: /Administrador/i }), { number: 1, color: '#1e293b' });
    await addHighlight(page, page.getByRole('button', { name: /Árbitro/i }).first(), { number: 2, color: '#2563eb' });
    await addHighlight(page, page.locator('input[placeholder*="Buscar usuario"]'), { number: 3, color: '#64748b' });
    await addHighlight(page, page.getByRole('button', { name: /Enviar Accesos/i }), { number: 4, color: '#16a34a' });
    await addHighlight(page, page.getByRole('button', { name: /^Desactivar$/i }), { number: 5, color: '#ef4444' });
    await page.screenshot({ path: path.join(usuariosDir, '01-gestion-usuarios.png') });
    await clearHighlights(page);
    console.log('   Guardado: usuarios/01-gestion-usuarios.png');

    await page.getByRole('button', { name: /\+ Árbitro/i }).first().click();
    await settle(page, 500);
    await page.screenshot({ path: path.join(usuariosDir, '02-nuevo-arbitro-modal.png') });
    console.log('   Guardado: usuarios/02-nuevo-arbitro-modal.png');

    // Clean up any temporary _probe.png files
    for (const s of ['torneos', 'jugadores', 'resultados', 'campos', 'usuarios']) {
      const probe = path.join(ASSETS_ROOT, s, '_probe.png');
      if (fs.existsSync(probe)) fs.unlinkSync(probe);
    }

    console.log(`\nListo. Todas las capturas guardadas en ${ASSETS_ROOT}`);
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error('Error:', err);
  process.exit(1);
});

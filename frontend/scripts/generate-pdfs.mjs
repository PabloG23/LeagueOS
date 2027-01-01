import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const REPO_ROOT = path.resolve(__dirname, '..', '..');
const DOCS_DIR = path.join(REPO_ROOT, 'docs');
const OUT_DIR = path.join(DOCS_DIR, 'pdf');
const LOGO_PATH = path.join(DOCS_DIR, 'assets', 'logo.png');

fs.mkdirSync(OUT_DIR, { recursive: true });

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function toFileUrl(absPath) {
  return `file://${absPath.replace(/\\/g, '/')}`;
}

function renderInline(text, baseDir) {
  // Replace images ![alt](src)
  let out = text.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, alt, src) => {
    const abs = path.isAbsolute(src) ? src : path.resolve(baseDir, src);
    if (!fs.existsSync(abs)) {
      console.warn(`[warn] Imagen no encontrada: ${abs}`);
      return `<div class="missing-img">Imagen no encontrada: ${escapeHtml(src)}</div>`;
    }
    return `<figure class="screenshot"><img src="${toFileUrl(abs)}" alt="${escapeHtml(alt)}" />${
      alt ? `<figcaption>${escapeHtml(alt)}</figcaption>` : ''
    }</figure>`;
  });

  // Escape remaining text outside HTML tags we just created
  const placeholders = [];
  out = out.replace(/<figure[\s\S]*?<\/figure>|<div class="missing-img">[\s\S]*?<\/div>/g, (m) => {
    placeholders.push(m);
    return `\u0000PH${placeholders.length - 1}\u0000`;
  });

  out = escapeHtml(out);

  // Links [text](url) — strip internal .md links into plain bold label for PDF
  out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, href) => {
    if (href.startsWith('http://') || href.startsWith('https://')) {
      return `<a href="${href}">${label}</a>`;
    }
    return `<strong class="cross-ref">${label}</strong>`;
  });

  // Inline code
  out = out.replace(/`([^`]+)`/g, (_, code) => `<code>${code}</code>`);
  // Bold + italic
  out = out.replace(/\*\*\*([^*]+)\*\*\*/g, '<strong><em>$1</em></strong>');
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');

  out = out.replace(/\u0000PH(\d+)\u0000/g, (_, i) => placeholders[Number(i)]);
  return out;
}

function markdownToHtml(md, baseDir) {
  // Handle GitBook hints first
  const hintPlaceholders = [];
  let src = md.replace(
    /\{%\s*hint\s+style="(\w+)"\s*%\}([\s\S]*?)\{%\s*endhint\s*%\}/g,
    (_, style, body) => {
      const icons = {
        info: 'i',
        warning: '!',
        danger: '!',
        tip: '✓',
      };
      const labels = {
        info: 'Nota',
        warning: 'Importante',
        danger: 'Atención',
        tip: 'Consejo',
      };
      const inner = body
        .trim()
        .split('\n')
        .map((l) => renderInline(l.trim(), baseDir))
        .join('<br/>');
      const html = `<div class="hint hint-${style}"><div class="hint-icon">${
        icons[style] || 'i'
      }</div><div class="hint-body"><span class="hint-label">${
        labels[style] || 'Nota'
      }</span><div>${inner}</div></div></div>`;
      hintPlaceholders.push(html);
      return `\n\n\u0001HINT${hintPlaceholders.length - 1}\u0001\n\n`;
    }
  );

  const lines = src.replace(/\r\n/g, '\n').split('\n');
  const html = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Hint placeholder
    const hintMatch = trimmed.match(/^\u0001HINT(\d+)\u0001$/);
    if (hintMatch) {
      html.push(hintPlaceholders[Number(hintMatch[1])]);
      i++;
      continue;
    }

    // Horizontal rule
    if (/^---+$/.test(trimmed)) {
      html.push('<hr />');
      i++;
      continue;
    }

    // Headings
    const hMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (hMatch) {
      const level = hMatch[1].length;
      html.push(`<h${level}>${renderInline(hMatch[2], baseDir)}</h${level}>`);
      i++;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      html.push(
        `<blockquote>${quoteLines.map((l) => renderInline(l, baseDir)).join('<br/>')}</blockquote>`
      );
      continue;
    }

    // Table
    if (trimmed.startsWith('|') && i + 1 < lines.length && lines[i + 1].trim().match(/^\|[\s:-]+\|/)) {
      const parseRow = (row) =>
        row
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim());
      const headers = parseRow(trimmed);
      i += 2; // skip header & separator
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(parseRow(lines[i]));
        i++;
      }
      html.push(
        `<table><thead><tr>${headers
          .map((h) => `<th>${renderInline(h, baseDir)}</th>`)
          .join('')}</tr></thead><tbody>${rows
          .map(
            (r) =>
              `<tr>${r.map((c) => `<td>${renderInline(c, baseDir)}</td>`).join('')}</tr>`
          )
          .join('')}</tbody></table>`
      );
      continue;
    }

    // Standalone image
    if (/^!\[[^\]]*\]\([^)]+\)$/.test(trimmed)) {
      html.push(renderInline(trimmed, baseDir));
      i++;
      continue;
    }

    // Lists (supports 1-level nesting)
    const listMatch = line.match(/^(\s*)([-*]|\d+\.)\s+(.+)$/);
    if (listMatch) {
      const isOrdered = /\d+\./.test(listMatch[2]);
      const tag = isOrdered ? 'ol' : 'ul';
      const baseIndent = listMatch[1].length;
      const items = [];
      while (i < lines.length) {
        const cur = lines[i];
        const m = cur.match(/^(\s*)([-*]|\d+\.)\s+(.+)$/);
        if (!m) break;
        const indent = m[1].length;
        if (indent > baseIndent && items.length > 0) {
          const subTag = /\d+\./.test(m[2]) ? 'ol' : 'ul';
          const subItems = [];
          while (i < lines.length) {
            const sm = lines[i].match(/^(\s*)([-*]|\d+\.)\s+(.+)$/);
            if (!sm || sm[1].length <= baseIndent) break;
            subItems.push(`<li>${renderInline(sm[3], baseDir)}</li>`);
            i++;
          }
          items[items.length - 1] = items[items.length - 1].replace(
            /<\/li>$/,
            `<${subTag}>${subItems.join('')}</${subTag}></li>`
          );
          continue;
        }
        if (indent < baseIndent) break;
        items.push(`<li>${renderInline(m[3], baseDir)}</li>`);
        i++;
      }
      html.push(`<${tag}>${items.join('')}</${tag}>`);
      continue;
    }

    // Paragraph
    const pLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^#{1,4}\s/.test(lines[i].trim()) &&
      !/^---+$/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith('>') &&
      !lines[i].trim().startsWith('|') &&
      !/^\u0001HINT/.test(lines[i].trim()) &&
      !/^!\[[^\]]*\]\([^)]+\)$/.test(lines[i].trim()) &&
      !/^\s*([-*]|\d+\.)\s+/.test(lines[i])
    ) {
      pLines.push(lines[i].trim());
      i++;
    }
    html.push(`<p>${renderInline(pLines.join(' '), baseDir)}</p>`);
  }

  return html.join('\n');
}

const CSS = `
  @page {
    size: letter;
    margin: 16mm 15mm 18mm 15mm;
  }
  * { box-sizing: border-box; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    color: #0f172a;
    line-height: 1.55;
    font-size: 10.5pt;
    margin: 0;
    padding: 0;
  }
  .cover {
    page-break-after: always;
    min-height: 235mm;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    text-align: center;
    background: linear-gradient(145deg, #0b1220 0%, #111c35 55%, #0f2942 100%);
    color: #f8fafc;
    border-radius: 14px;
    padding: 36mm 20mm;
  }
  .cover-badge {
    display: inline-block;
    padding: 6px 14px;
    border-radius: 999px;
    background: rgba(59, 130, 246, 0.2);
    border: 1px solid rgba(96, 165, 250, 0.45);
    color: #93c5fd;
    font-size: 9pt;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    margin-bottom: 18px;
  }
  .cover img.logo {
    width: 118px;
    height: auto;
    margin-bottom: 22px;
    filter: drop-shadow(0 8px 24px rgba(37, 99, 235, 0.45));
  }
  .cover h1 {
    font-size: 28pt;
    font-weight: 800;
    margin: 0 0 12px 0;
    letter-spacing: -0.02em;
    color: #ffffff;
    border: none;
    padding: 0;
  }
  .cover .subtitle {
    font-size: 13pt;
    color: #cbd5e1;
    max-width: 440px;
    margin: 0 0 28px 0;
    line-height: 1.45;
  }
  .cover .meta {
    margin-top: 24px;
    padding-top: 18px;
    border-top: 1px solid rgba(148, 163, 184, 0.28);
    font-size: 9.5pt;
    color: #94a3b8;
  }
  .toc {
    page-break-after: always;
    padding: 8mm 4mm;
  }
  .toc h2 {
    font-size: 18pt;
    color: #0f172a;
    border-bottom: 2px solid #2563eb;
    padding-bottom: 8px;
    margin-top: 0;
  }
  .toc-list {
    list-style: none;
    padding: 0;
    margin: 18px 0 0 0;
  }
  .toc-list li {
    display: flex;
    align-items: baseline;
    gap: 12px;
    padding: 12px 14px;
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    margin-bottom: 10px;
    background: #f8fafc;
  }
  .toc-num {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 26px;
    height: 26px;
    border-radius: 8px;
    background: #2563eb;
    color: #ffffff;
    font-size: 10pt;
    font-weight: 800;
    flex-shrink: 0;
  }
  .toc-title { font-weight: 700; color: #0f172a; font-size: 11.5pt; }
  .toc-desc { color: #64748b; font-size: 9.5pt; margin-left: auto; text-align: right; max-width: 55%; }
  .section { page-break-before: always; }
  .section.first { page-break-before: auto; }
  h1 {
    font-size: 20pt;
    font-weight: 800;
    color: #0f172a;
    border-bottom: 3px solid #2563eb;
    padding-bottom: 6px;
    margin: 0 0 12px 0;
    letter-spacing: -0.02em;
  }
  h2 {
    font-size: 13.5pt;
    font-weight: 700;
    color: #1e293b;
    margin: 18px 0 8px 0;
    page-break-after: avoid;
  }
  h3 {
    font-size: 11.2pt;
    font-weight: 700;
    color: #334155;
    margin: 13px 0 6px 0;
    page-break-after: avoid;
  }
  p { margin: 6px 0 9px 0; color: #334155; }
  hr { border: none; border-top: 1px solid #e2e8f0; margin: 14px 0; }
  ul, ol { margin: 6px 0 10px 0; padding-left: 22px; color: #334155; }
  li { margin-bottom: 4px; }
  li > ul, li > ol { margin-top: 4px; margin-bottom: 4px; }
  code {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    background: #f1f5f9;
    border: 1px solid #e2e8f0;
    border-radius: 4px;
    padding: 1px 5px;
    font-size: 9pt;
    color: #0f172a;
  }
  .cross-ref { color: #1d4ed8; font-weight: 600; }
  blockquote {
    margin: 10px 0;
    padding: 9px 14px;
    border-left: 4px solid #64748b;
    background: #f8fafc;
    color: #334155;
    border-radius: 0 8px 8px 0;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    margin: 10px 0 14px 0;
    font-size: 9.8pt;
    page-break-inside: avoid;
  }
  th, td {
    border: 1px solid #e2e8f0;
    padding: 8px 10px;
    text-align: left;
  }
  th {
    background: #f1f5f9;
    color: #0f172a;
    font-weight: 700;
  }
  figure.screenshot {
    margin: 10px 0 14px 0;
    text-align: center;
    page-break-inside: avoid;
  }
  figure.screenshot img {
    max-width: 100%;
    max-height: 112mm;
    width: auto;
    height: auto;
    border-radius: 10px;
    border: 1px solid #cbd5e1;
    box-shadow: 0 4px 12px rgba(15, 23, 42, 0.08);
  }
  figcaption {
    font-size: 8.5pt;
    color: #64748b;
    margin-top: 5px;
    font-style: italic;
  }
  .hint {
    display: flex;
    gap: 10px;
    align-items: flex-start;
    padding: 10px 13px;
    border-radius: 10px;
    margin: 11px 0;
    page-break-inside: avoid;
    border: 1px solid;
    font-size: 9.8pt;
  }
  .hint-icon {
    width: 20px;
    height: 20px;
    border-radius: 999px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 9pt;
    font-weight: 800;
    color: #fff;
    flex-shrink: 0;
    margin-top: 1px;
  }
  .hint-label {
    display: block;
    font-weight: 800;
    font-size: 8.5pt;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    margin-bottom: 2px;
  }
  .hint-info { background: #eff6ff; border-color: #bfdbfe; color: #1e3a8a; }
  .hint-info .hint-icon { background: #2563eb; }
  .hint-warning { background: #fffbeb; border-color: #fde68a; color: #78350f; }
  .hint-warning .hint-icon { background: #d97706; }
  .hint-danger { background: #fef2f2; border-color: #fecaca; color: #7f1d1d; }
  .hint-danger .hint-icon { background: #dc2626; }
  .hint-tip { background: #f0fdf4; border-color: #bbf7d0; color: #14532d; }
  .hint-tip .hint-icon { background: #16a34a; }
`;

function buildCover({ badge, title, subtitle }) {
  const logoHtml = fs.existsSync(LOGO_PATH)
    ? `<img class="logo" src="${toFileUrl(LOGO_PATH)}" alt="LeagueOS" />`
    : '';
  return `<div class="cover">
    ${logoHtml}
    <div class="cover-badge">${escapeHtml(badge)}</div>
    <h1>${escapeHtml(title)}</h1>
    <p class="subtitle">${escapeHtml(subtitle)}</p>
    <div class="meta">Liga Municipal de Fútbol de Metepec A.C. · LeagueOS</div>
  </div>`;
}

async function renderPdf(browser, { outFile, badge, title, subtitle, docs, includeToc = false }) {
  const sectionsHtml = docs
    .map((d, idx) => {
      const md = fs.readFileSync(path.join(DOCS_DIR, d.file), 'utf8');
      return `<section class="section${idx === 0 && !includeToc ? ' first' : ''}">${markdownToHtml(
        md,
        DOCS_DIR
      )}</section>`;
    })
    .join('\n');

  const tocHtml = includeToc
    ? `<div class="toc">
        <h2>Contenido</h2>
        <ul class="toc-list">
          ${docs
            .map(
              (d, i) => `<li>
                <span class="toc-num">${i + 1}</span>
                <span class="toc-title">${escapeHtml(d.title)}</span>
                <span class="toc-desc">${escapeHtml(d.desc)}</span>
              </li>`
            )
            .join('')}
        </ul>
      </div>`
    : '';

  const fullHtml = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)}</title>
  <style>${CSS}</style>
</head>
<body>
  ${buildCover({ badge, title, subtitle })}
  ${tocHtml}
  ${sectionsHtml}
</body>
</html>`;

  const tmpHtml = path.join(OUT_DIR, `._tmp_${path.basename(outFile, '.pdf')}.html`);
  fs.writeFileSync(tmpHtml, fullHtml, 'utf8');

  const page = await browser.newPage();
  await page.goto(toFileUrl(tmpHtml), { waitUntil: 'networkidle' });

  // Verify every image loaded cleanly
  const imgReport = await page.evaluate(() =>
    [...document.querySelectorAll('img')].map((img) => ({
      src: img.getAttribute('src')?.split('/').slice(-2).join('/'),
      ok: img.complete && img.naturalWidth > 0,
    }))
  );
  const broken = imgReport.filter((r) => !r.ok);
  if (broken.length > 0) {
    console.error(`[ERROR] Imágenes rotas en ${outFile}:`, broken);
  }

  const outPath = path.join(OUT_DIR, outFile);
  await page.pdf({
    path: outPath,
    format: 'Letter',
    printBackground: true,
    margin: { top: '14mm', right: '14mm', bottom: '16mm', left: '14mm' },
    displayHeaderFooter: true,
    headerTemplate: '<div></div>',
    footerTemplate: `<div style="width:100%;font-size:8px;color:#94a3b8;padding:0 14mm;display:flex;justify-content:space-between;font-family:-apple-system,system-ui,sans-serif;">
      <span>LeagueOS · Liga de Metepec</span>
      <span>Página <span class="pageNumber"></span> de <span class="totalPages"></span></span>
    </div>`,
  });

  await page.close();
  fs.unlinkSync(tmpHtml);

  const stat = fs.statSync(outPath);
  console.log(
    `OK: ${outFile} (${(stat.size / 1024 / 1024).toFixed(2)} MB, ${imgReport.length} img, ${broken.length} rotas)`
  );
}

async function run() {
  const browser = await chromium.launch({ headless: true });
  try {
    await renderPdf(browser, {
      outFile: 'Manual-Representante-Liga-Metepec.pdf',
      badge: 'Guía para Representantes',
      title: 'Manual del Representante de Equipo',
      subtitle:
        'Paso a paso visual para iniciar sesión, dar de alta tu plantilla, importar jugadores por Excel y validar fotografías.',
      docs: [
        {
          file: 'representante.md',
          title: 'Representante de Equipo',
          desc: 'Gestión de plantilla y verificación de jugadores',
        },
      ],
      includeToc: false,
    });

    await renderPdf(browser, {
      outFile: 'Manual-Administrador-Liga-Metepec.pdf',
      badge: 'Guía para Administradores',
      title: 'Manual del Administrador de Liga',
      subtitle:
        'Referencia visual completa de los 6 módulos del Panel de Control: torneos, equipos, jugadores, resultados, campos y usuarios.',
      docs: [
        { file: 'torneos.md', title: 'Torneos', desc: 'Temporadas, formatos, categorías y estados' },
        { file: 'equipos.md', title: 'Gestión de Equipos', desc: 'Alta individual, carga masiva y credenciales PDF' },
        { file: 'jugadores.md', title: 'Directorio de Jugadores', desc: 'Regla de Liguilla, KPIs y búsqueda global' },
        { file: 'resultados.md', title: 'Resultados de Partidos', desc: 'Horarios, PDFs y cédula digital' },
        { file: 'campos.md', title: 'Catálogo de Campos', desc: 'Sedes, canchas y enlaces de ubicación' },
        { file: 'usuarios.md', title: 'Gestión de Usuarios', desc: 'Cuentas, árbitros y envío por WhatsApp' },
      ],
      includeToc: true,
    });
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error('Error generando PDFs:', err);
  process.exit(1);
});

/**
 * La Despistá · Endpoint de sincronización instantánea (Google Apps Script)
 * =========================================================================
 * Lee en directo la pestaña `carta` de la hoja activa de Google Sheets y
 * devuelve los datos en formato CSV (por defecto) o JSON (?format=json) sin
 * depender de la caché pública de "Publicar en la web".
 *
 * Columnas esperadas (8 columnas):
 *   categoria_id, categoria_nombre, categoria_icono, item_nombre,
 *   item_precio, item_descripcion, item_etiquetas, disponible
 *
 * Pasos de despliegue en Google Sheets:
 *   1. Abre tu hoja de cálculo y ve a: Extensiones -> Apps Script.
 *   2. Borra el código de ejemplo, pega este archivo completo y guarda.
 *   3. Pulsa: Implementar -> Nueva implementación -> Tipo: Aplicación web.
 *   4. Configura:
 *        - Ejecutar como: Yo
 *        - Quién tiene acceso: Cualquier persona
 *   5. Pulsa Implementar, autoriza los permisos y copia la URL terminada en `/exec`.
 *   6. Pega esa URL en la constante `SHEET_WEBAPP_URL` dentro de `app.js`.
 */

const SHEET_NAME = 'carta';
const EXPECTED_HEADERS = [
  'categoria_id',
  'categoria_nombre',
  'categoria_icono',
  'item_nombre',
  'item_precio',
  'item_descripcion',
  'item_etiquetas',
  'disponible',
];

/**
 * Endpoint HTTP GET para la carta digital.
 * - Por defecto devuelve CSV (`text/csv`) compatible con el parser de 8 columnas.
 * - Con `?format=json` devuelve un array JSON de objetos con las 8 columnas.
 *
 * @param {GoogleAppsScript.Events.DoGet} [e]
 * @returns {GoogleAppsScript.Content.TextOutput}
 */
function doGet(e) {
  const format =
    e && e.parameter && e.parameter.format
      ? String(e.parameter.format).trim().toLowerCase()
      : 'csv';

  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = resolveCartaSheet_(spreadsheet, SHEET_NAME);

  if (!sheet) {
    if (format === 'json') {
      return ContentService.createTextOutput(
        JSON.stringify({ error: "No se encontró la pestaña 'carta'.", rows: [] })
      ).setMimeType(ContentService.MimeType.JSON);
    }
    return ContentService.createTextOutput(EXPECTED_HEADERS.join(',')).setMimeType(
      ContentService.MimeType.CSV
    );
  }

  const values = sheet.getDataRange().getValues();
  const nonEmptyRows = filterNonEmptyRows_(values);

  if (format === 'json') {
    const records = rowsToObjects_(nonEmptyRows);
    return ContentService.createTextOutput(JSON.stringify(records)).setMimeType(
      ContentService.MimeType.JSON
    );
  }

  const csvText = rowsToCsv_(nonEmptyRows);
  return ContentService.createTextOutput(csvText).setMimeType(
    ContentService.MimeType.CSV
  );
}

/**
 * Localiza la pestaña `carta` (coincidencia exacta primero, luego insensible a mayúsculas).
 */
function resolveCartaSheet_(spreadsheet, targetName) {
  if (!spreadsheet) return null;
  const exact = spreadsheet.getSheetByName(targetName);
  if (exact) return exact;

  const lowerTarget = String(targetName || '').trim().toLowerCase();
  const sheets = spreadsheet.getSheets();
  for (let i = 0; i < sheets.length; i++) {
    if (sheets[i].getName().trim().toLowerCase() === lowerTarget) {
      return sheets[i];
    }
  }
  return null;
}

/**
 * Convierte cualquier valor de celda de Google Sheets a texto limpio.
 */
function serializeCell_(value) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'boolean') return value ? 'SI' : 'NO';
  if (typeof value === 'number') return String(value);
  if (value instanceof Date) {
    const tz =
      typeof Session !== 'undefined' && Session.getScriptTimeZone
        ? Session.getScriptTimeZone()
        : 'Europe/Madrid';
    return typeof Utilities !== 'undefined' && Utilities.formatDate
      ? Utilities.formatDate(value, tz, 'yyyy-MM-dd')
      : value.toISOString().slice(0, 10);
  }
  return String(value);
}

/**
 * Descarta filas completamente vacías para minimizar el tamaño de respuesta.
 */
function filterNonEmptyRows_(values) {
  if (!Array.isArray(values) || values.length === 0) return [];
  return values.filter(function (row) {
    if (!Array.isArray(row)) return false;
    for (let i = 0; i < row.length; i++) {
      if (serializeCell_(row[i]).trim() !== '') return true;
    }
    return false;
  });
}

/**
 * Determina el ancho útil según la fila de cabeceras para omitir columnas vacías a la derecha.
 */
function getEffectiveColumnCount_(headerRow) {
  let lastNonEmpty = -1;
  for (let i = 0; i < headerRow.length; i++) {
    if (serializeCell_(headerRow[i]).trim() !== '') {
      lastNonEmpty = i;
    }
  }
  return lastNonEmpty >= 0 ? lastNonEmpty + 1 : headerRow.length;
}

/**
 * Escapa una celda según RFC-4180 para salida CSV.
 */
function escapeCsvCell_(value) {
  const text = serializeCell_(value);
  if (/[",\r\n]/.test(text)) {
    return '"' + text.replace(/"/g, '""') + '"';
  }
  return text;
}

/**
 * Serializa la matriz de valores de la hoja en texto CSV RFC-4180.
 */
function rowsToCsv_(rows) {
  if (!Array.isArray(rows) || rows.length === 0) {
    return EXPECTED_HEADERS.join(',');
  }

  const colCount = getEffectiveColumnCount_(rows[0]);
  const lines = [];

  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    const cells = [];
    for (let c = 0; c < colCount; c++) {
      cells.push(escapeCsvCell_(c < row.length ? row[c] : ''));
    }
    lines.push(cells.join(','));
  }

  return lines.join('\n');
}

/**
 * Convierte la matriz de la hoja en un array de objetos indexados por cabecera normalizada.
 */
function rowsToObjects_(rows) {
  if (!Array.isArray(rows) || rows.length < 2) return [];

  const colCount = getEffectiveColumnCount_(rows[0]);
  const headers = [];
  for (let c = 0; c < colCount; c++) {
    headers.push(
      serializeCell_(rows[0][c])
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim()
        .replace(/[\s-]+/g, '_')
    );
  }

  const records = [];
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    const record = {};
    for (let c = 0; c < colCount; c++) {
      const key = headers[c];
      if (!key) continue;
      record[key] = c < row.length ? serializeCell_(row[c]).trim() : '';
    }
    records.push(record);
  }

  return records;
}

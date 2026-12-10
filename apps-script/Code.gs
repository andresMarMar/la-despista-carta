/**
 * La Despistá · Endpoint de sincronización instantánea (Google Apps Script)
 * =========================================================================
 * Lee en directo la carta de la hoja activa de Google Sheets y devuelve los
 * datos en formato CSV (por defecto) o JSON (?format=json) sin depender de
 * la caché pública de "Publicar en la web".
 *
 * Orden de búsqueda de pestaña con datos válidos:
 *   1. Pestaña `carta` (exacta mediante `getSheetByName('carta')` o insensible a mayúsculas).
 *   2. Pestaña `carta-curada` (exacta o insensible a mayúsculas).
 *   3. Primera pestaña del libro con filas de datos y la estructura de 8 columnas.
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
const FALLBACK_SHEET_NAMES = ['carta-curada'];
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
 * - Por defecto devuelve CSV (`text/csv`) con cabecera y todas las filas no vacías.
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
  const rows = resolveCartaRows_(spreadsheet);

  if (rows.length < 2) {
    if (format === 'json') {
      return ContentService.createTextOutput(
        JSON.stringify({
          error: "No se encontraron filas de datos válidas en 'carta' ni en pestañas alternativas.",
          rows: [],
        })
      ).setMimeType(ContentService.MimeType.JSON);
    }
    const headerFallback = rows.length === 1 ? rowsToCsv_(rows) : EXPECTED_HEADERS.join(',');
    return ContentService.createTextOutput(headerFallback).setMimeType(
      ContentService.MimeType.CSV
    );
  }

  if (format === 'json') {
    const records = rowsToObjects_(rows);
    return ContentService.createTextOutput(JSON.stringify(records)).setMimeType(
      ContentService.MimeType.JSON
    );
  }

  const csvText = rowsToCsv_(rows);
  return ContentService.createTextOutput(csvText).setMimeType(
    ContentService.MimeType.CSV
  );
}

/**
 * Resuelve la pestaña válida con datos reales (cabecera + al menos una fila de datos):
 * 1. `carta` mediante `getSheetByName('carta')` (y coincidencia insensible a mayúsculas).
 * 2. `carta-curada` (exacta o insensible a mayúsculas).
 * 3. Primera pestaña del libro con la estructura de 8 columnas y filas de datos.
 */
function resolveCartaRows_(spreadsheet) {
  if (!spreadsheet) return [];

  const visited = {};
  const fallbackCandidates = [];

  const markVisited = function (sheet) {
    if (!sheet) return false;
    const key =
      typeof sheet.getSheetId === 'function'
        ? 'id:' + sheet.getSheetId()
        : 'name:' + sheet.getName();
    if (visited[key]) return false;
    visited[key] = true;
    return true;
  };

  const inspectSheet = function (sheet) {
    if (!sheet || !markVisited(sheet)) return null;
    const rows = extractSheetRows_(sheet);
    if (hasValidDataRows_(rows)) {
      return rows;
    }
    if (rows.length >= 2) {
      fallbackCandidates.push(rows);
    }
    return null;
  };

  // 1. Buscar primero la pestaña `carta` con getSheetByName('carta')
  let matched = inspectSheet(spreadsheet.getSheetByName(SHEET_NAME));
  if (matched) return matched;

  const allSheets = typeof spreadsheet.getSheets === 'function' ? spreadsheet.getSheets() : [];

  // 1b. Variantes de mayúsculas/espacios del nombre `carta`
  for (let i = 0; i < allSheets.length; i++) {
    if (allSheets[i].getName().trim().toLowerCase() === SHEET_NAME) {
      matched = inspectSheet(allSheets[i]);
      if (matched) return matched;
    }
  }

  // 2. Buscar pestañas alternativas conocidas (`carta-curada`)
  for (let n = 0; n < FALLBACK_SHEET_NAMES.length; n++) {
    const targetName = FALLBACK_SHEET_NAMES[n];
    matched = inspectSheet(spreadsheet.getSheetByName(targetName));
    if (matched) return matched;

    for (let i = 0; i < allSheets.length; i++) {
      if (allSheets[i].getName().trim().toLowerCase() === targetName) {
        matched = inspectSheet(allSheets[i]);
        if (matched) return matched;
      }
    }
  }

  // 3. Usar la primera pestaña del libro que tenga filas de datos con las 8 columnas esperadas
  for (let i = 0; i < allSheets.length; i++) {
    matched = inspectSheet(allSheets[i]);
    if (matched) return matched;
  }

  // 4. Respaldo relajado si ninguna cumple las 8 cabeceras exactas pero contiene `item_nombre`
  for (let k = 0; k < fallbackCandidates.length; k++) {
    if (findHeaderIndex_(fallbackCandidates[k][0], 'item_nombre') >= 0) {
      return fallbackCandidates[k];
    }
  }

  return fallbackCandidates.length > 0 ? fallbackCandidates[0] : [];
}

/**
 * Extrae las filas útiles de una pestaña alineadas a su fila de cabeceras
 * y descartando filas vacías dentro de las columnas activas.
 */
function extractSheetRows_(sheet) {
  if (!sheet) return [];
  const dataRange = sheet.getDataRange();
  if (!dataRange) return [];

  const values = dataRange.getValues();
  const nonEmptyRows = filterNonEmptyRows_(values);
  if (nonEmptyRows.length === 0) return [];

  let headerIdx = 0;
  const maxScan = Math.min(nonEmptyRows.length, 5);
  for (let i = 0; i < maxScan; i++) {
    if (hasExpectedSchema_(nonEmptyRows[i])) {
      headerIdx = i;
      break;
    }
  }

  const aligned = nonEmptyRows.slice(headerIdx);
  const colCount = getEffectiveColumnCount_(aligned[0]);
  const cleaned = [aligned[0]];

  for (let r = 1; r < aligned.length; r++) {
    const row = aligned[r];
    if (hasNonEmptyCellInRange_(row, colCount)) {
      cleaned.push(row);
    }
  }

  return cleaned;
}

/**
 * Normaliza un nombre de columna para comparaciones insensibles a tildes, mayúsculas y guiones.
 */
function normalizeHeader_(value) {
  return serializeCell_(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[\s-]+/g, '_');
}

/**
 * Verifica que la fila de cabecera contenga las 8 columnas esperadas de la carta.
 */
function hasExpectedSchema_(headerRow) {
  if (!Array.isArray(headerRow) || headerRow.length === 0) return false;
  const headerSet = {};
  for (let i = 0; i < headerRow.length; i++) {
    const key = normalizeHeader_(headerRow[i]);
    if (key) headerSet[key] = true;
  }
  for (let j = 0; j < EXPECTED_HEADERS.length; j++) {
    if (!headerSet[EXPECTED_HEADERS[j]]) return false;
  }
  return true;
}

/**
 * Devuelve el índice de una columna normalizada dentro de la fila de cabecera, o -1.
 */
function findHeaderIndex_(headerRow, expectedKey) {
  if (!Array.isArray(headerRow)) return -1;
  for (let i = 0; i < headerRow.length; i++) {
    if (normalizeHeader_(headerRow[i]) === expectedKey) {
      return i;
    }
  }
  return -1;
}

/**
 * Comprueba que la matriz tenga cabecera válida de 8 columnas y al menos una fila de datos real.
 */
function hasValidDataRows_(rows) {
  if (!Array.isArray(rows) || rows.length < 2) return false;
  if (!hasExpectedSchema_(rows[0])) return false;

  const itemNameCol = findHeaderIndex_(rows[0], 'item_nombre');
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    if (!Array.isArray(row)) continue;
    if (itemNameCol >= 0) {
      if (serializeCell_(row[itemNameCol]).trim() !== '') return true;
    } else if (hasNonEmptyCellInRange_(row, row.length)) {
      return true;
    }
  }
  return false;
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
  return String(value).replace(/^\uFEFF/, '');
}

/**
 * Comprueba si una fila tiene al menos una celda no vacía en el rango [0, colCount).
 */
function hasNonEmptyCellInRange_(row, colCount) {
  if (!Array.isArray(row)) return false;
  const limit = Math.min(row.length, colCount);
  for (let i = 0; i < limit; i++) {
    if (serializeCell_(row[i]).trim() !== '') return true;
  }
  return false;
}

/**
 * Descarta filas completamente vacías para minimizar el tamaño de respuesta.
 */
function filterNonEmptyRows_(values) {
  if (!Array.isArray(values) || values.length === 0) return [];
  return values.filter(function (row) {
    return hasNonEmptyCellInRange_(row, Array.isArray(row) ? row.length : 0);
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
    headers.push(normalizeHeader_(rows[0][c]));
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

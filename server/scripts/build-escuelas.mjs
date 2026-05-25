#!/usr/bin/env node
/**
 * Descarga el Catálogo de Centros de Trabajo de SEP (datos.gob.mx) y genera
 * client/public/data/escuelas-veracruz.json en formato columnar, listo para
 * servirse como asset estático con compresión brotli.
 *
 * Uso:
 *   node server/scripts/build-escuelas.mjs <url-o-archivo>
 *
 * Sin argumentos, busca un CSV local en ./tmp/catalogo-sep.csv.
 * El CSV se decodifica como Windows-1252 (encoding histórico de SEP).
 *
 * Fuente:
 *   https://www.datos.gob.mx/busca/dataset/catalogo-de-centros-de-trabajo-de-sep
 * Licencia: Libre Uso MX — atribución a SEP en tu UI.
 */

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUTPUT_PATH = resolve(__dirname, '../../client/public/data/escuelas-veracruz.json');
const DEFAULT_LOCAL = resolve(__dirname, '../../tmp/catalogo-sep.csv');

const STATE_VERACRUZ_CODES = new Set(['30', 'VER', 'VERACRUZ', 'VERACRUZ DE IGNACIO DE LA LLAVE']);

// Solo planteles de los municipios operativos del distribuidor.
// Para ampliar cobertura, añade más nombres aquí (deben coincidir exactamente
// con el resultado de toTitleCase sobre el campo INMUEBLE_C_NOM_MUN).
const ALLOWED_MUNICIPIOS = new Set(['Veracruz', 'Boca del Río']);

async function fetchBuffer(source) {
  if (source.startsWith('http://') || source.startsWith('https://')) {
    console.log(`Descargando ${source}`);
    const response = await fetch(source);
    if (!response.ok) {
      throw new Error(`Descarga falló: ${response.status} ${response.statusText}`);
    }
    return Buffer.from(await response.arrayBuffer());
  }

  console.log(`Leyendo archivo local ${source}`);
  return readFile(source);
}

function decodeWindows1252(buffer) {
  return new TextDecoder('windows-1252').decode(buffer);
}

function parseRow(line) {
  if (!line) return [];
  const fields = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }
    if (ch === '"' && field === '') {
      inQuotes = true;
      continue;
    }
    if (ch === ',') {
      fields.push(field);
      field = '';
      continue;
    }
    field += ch;
  }
  fields.push(field);
  return fields;
}

function parseCSV(text) {
  return text
    .split(/\r?\n/)
    .map(parseRow)
    .filter((row) => row.length > 1);
}

function findColumn(headers, candidates) {
  for (const candidate of candidates) {
    const idx = headers.findIndex((h) => h.toLowerCase().trim() === candidate.toLowerCase());
    if (idx !== -1) return idx;
  }
  return -1;
}

const LOWER_WORDS = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'y', 'al', 'a']);

function toTitleCase(str) {
  const lower = str.toLowerCase();
  return lower
    .split(/(\s+)/)
    .map((token, i) => {
      if (!token || /^\s+$/.test(token)) return token;
      if (i > 0 && LOWER_WORDS.has(token)) return token;
      return token[0].toUpperCase() + token.slice(1);
    })
    .join('');
}

const NIVEL_MAP = {
  JN: 'Preescolar',
  CI: 'Preescolar',
  IN: 'Preescolar',
  EI: 'Preescolar',
  CC: 'Primaria',
  PR: 'Primaria',
  PB: 'Primaria',
  DI: 'Primaria',
  SC: 'Primaria',
  ES: 'Secundaria',
  ST: 'Secundaria',
  TV: 'Secundaria',
  SN: 'Secundaria',
  BA: 'Secundaria',
  BH: 'Media Superior',
  BT: 'Media Superior',
  CT: 'Media Superior',
  TS: 'Media Superior',
  MS: 'Media Superior',
  CB: 'Media Superior',
  BM: 'Media Superior',
  TH: 'Media Superior',
  TK: 'Media Superior',
  TC: 'Media Superior',
  TA: 'Media Superior',
  PT: 'Media Superior',
  ET: 'Media Superior',
  BC: 'Media Superior',
  BP: 'Media Superior',
  EX: 'Media Superior',
  UM: 'Superior',
  UN: 'Superior',
  NM: 'Superior',
  NS: 'Superior',
  SU: 'Superior',
  NL: 'Superior',
  IT: 'Superior',
  UT: 'Superior',
  UP: 'Superior',
  PO: 'Superior',
  LT: 'Superior',
  CA: 'Especial',
  US: 'Especial',
  CM: 'Especial',
  ML: 'Especial',
  ER: 'Especial',
  EE: 'Especial',
  UL: 'Formación para el trabajo',
  IC: 'Formación para el trabajo',
  UD: 'Formación para el trabajo',
  ZC: 'Formación para el trabajo',
  AR: 'Formación para el trabajo',
  IB: 'Formación para el trabajo',
  AL: 'Formación para el trabajo',
  SM: 'Formación para el trabajo',
};

function nivelFromCCT(cct) {
  if (!cct || cct.length < 5) return 'Otro';
  const code = cct.slice(3, 5);
  return NIVEL_MAP[code] || 'Otro';
}

async function main() {
  const source = process.argv[2] || DEFAULT_LOCAL;
  const buffer = await fetchBuffer(source);
  const text = decodeWindows1252(buffer);
  const rows = parseCSV(text);

  if (rows.length < 2) {
    throw new Error('CSV vacío o inválido');
  }

  const headers = rows[0].map((h) => h.trim());
  const idx = {
    cct: findColumn(headers, ['CV_CCT']),
    nombre: findColumn(headers, ['C_NOMBRE']),
    tipo: findColumn(headers, ['C_TIPO']),
    estatus: findColumn(headers, ['C_ESTATUS']),
    sostenimiento: findColumn(headers, ['SOSTENIMIENTO_C_CONTROL']),
    estado: findColumn(headers, ['INMUEBLE_C_NOM_ENT']),
    municipio: findColumn(headers, ['INMUEBLE_C_NOM_MUN']),
    localidad: findColumn(headers, ['INMUEBLE_C_NOM_LOC']),
  };

  if (idx.cct === -1 || idx.nombre === -1) {
    throw new Error(`Columnas requeridas no encontradas. Headers: ${headers.join(', ')}`);
  }

  const municipioDict = new Map();
  const nivelDict = new Map();
  const sostenimientoDict = new Map();

  const escuelas = [];
  const seen = new Set();
  let skippedNotSchool = 0;
  let skippedInactive = 0;
  let skippedOtherState = 0;
  let skippedOtherMunicipio = 0;

  for (let r = 1; r < rows.length; r += 1) {
    const row = rows[r];
    if (!row || row.length === 0) continue;

    if (idx.tipo !== -1) {
      const tipo = (row[idx.tipo] || '').trim().toUpperCase();
      if (tipo !== 'ESCUELA') {
        skippedNotSchool += 1;
        continue;
      }
    }

    if (idx.estatus !== -1) {
      const estatus = (row[idx.estatus] || '').trim().toUpperCase();
      if (estatus !== 'ACTIVO') {
        skippedInactive += 1;
        continue;
      }
    }

    const estadoRaw = (row[idx.estado] || '').toUpperCase().trim();
    if (idx.estado !== -1 && !estadoRaw.startsWith('VERACRUZ')) {
      skippedOtherState += 1;
      continue;
    }

    const cct = (row[idx.cct] || '').trim().toUpperCase();
    if (!cct || seen.has(cct)) continue;
    seen.add(cct);

    const nombreRaw = (row[idx.nombre] || '').trim();
    if (!nombreRaw) continue;
    const nombre = toTitleCase(nombreRaw);

    const municipio = toTitleCase((row[idx.municipio] || '').trim());
    if (ALLOWED_MUNICIPIOS.size > 0 && !ALLOWED_MUNICIPIOS.has(municipio)) {
      skippedOtherMunicipio += 1;
      continue;
    }

    const nivel = nivelFromCCT(cct);
    const sost = toTitleCase((row[idx.sostenimiento] || '').trim());

    if (!municipioDict.has(municipio)) municipioDict.set(municipio, municipioDict.size);
    if (!nivelDict.has(nivel)) nivelDict.set(nivel, nivelDict.size);
    if (!sostenimientoDict.has(sost)) sostenimientoDict.set(sost, sostenimientoDict.size);

    escuelas.push({
      c: cct,
      n: nombre,
      m: municipioDict.get(municipio),
      l: nivelDict.get(nivel),
      s: sostenimientoDict.get(sost),
    });
  }

  console.log(
    `  ${skippedNotSchool.toLocaleString('es-MX')} filas no-escuela (bibliotecas, supervisiones, etc.) omitidas`,
  );
  console.log(`  ${skippedInactive.toLocaleString('es-MX')} escuelas inactivas omitidas`);
  console.log(`  ${skippedOtherState.toLocaleString('es-MX')} filas de otros estados omitidas`);
  console.log(
    `  ${skippedOtherMunicipio.toLocaleString('es-MX')} filas de municipios fuera del alcance omitidas`,
  );

  escuelas.sort((a, b) => a.n.localeCompare(b.n, 'es'));

  const output = {
    _meta: {
      source: 'SEP — Catálogo de Centros de Trabajo (datos.gob.mx)',
      license: 'Libre Uso MX',
      generated_at: new Date().toISOString(),
      count: escuelas.length,
    },
    municipios: [...municipioDict.keys()],
    niveles: [...nivelDict.keys()],
    sostenimientos: [...sostenimientoDict.keys()],
    escuelas,
  };

  await mkdir(dirname(OUTPUT_PATH), { recursive: true });
  await writeFile(OUTPUT_PATH, JSON.stringify(output), 'utf8');

  const sizeKb = (Buffer.byteLength(JSON.stringify(output), 'utf8') / 1024).toFixed(1);
  console.log(`\n✓ Generado ${OUTPUT_PATH}`);
  console.log(`  ${escuelas.length.toLocaleString('es-MX')} escuelas`);
  console.log(`  ${municipioDict.size} municipios`);
  console.log(`  ${nivelDict.size} niveles`);
  console.log(`  ${sizeKb} KB raw (brotli lo deja en ~15-20% de ese tamaño)`);
}

main().catch((err) => {
  console.error('Error:', err.message);
  process.exit(1);
});

const DATA_URL = '/data/escuelas-veracruz.json';
const PRIORITY_MUNICIPIOS = new Set(['veracruz', 'boca del rio', 'medellin', 'alvarado']);

let cachedIndex = null;
let loadingPromise = null;

export function normalize(value) {
  return (value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export async function loadEscuelas() {
  if (cachedIndex) return cachedIndex;
  if (loadingPromise) return loadingPromise;

  loadingPromise = fetch(DATA_URL)
    .then((response) => (response.ok ? response.json() : null))
    .then((data) => {
      const base = data || { municipios: [], niveles: [], sostenimientos: [], escuelas: [] };
      const municipios = base.municipios || [];
      const niveles = base.niveles || [];
      const escuelas = (base.escuelas || []).map((escuela) => ({
        ...escuela,
        _normalizedName: normalize(escuela.n),
        _normalizedMunicipio: normalize(municipios[escuela.m] || ''),
      }));

      cachedIndex = { ...base, municipios, niveles, escuelas };
      return cachedIndex;
    })
    .catch(() => {
      cachedIndex = { municipios: [], niveles: [], sostenimientos: [], escuelas: [] };
      return cachedIndex;
    });

  return loadingPromise;
}

export function searchEscuelas(query, index, limit = 8) {
  if (!index || !query) return [];
  const q = normalize(query);
  if (q.length < 2) return [];

  const results = [];

  for (const escuela of index.escuelas) {
    const name = escuela._normalizedName;
    let score = 0;

    if (name.startsWith(q)) {
      score = 100;
    } else if (name.includes(` ${q}`)) {
      score = 70;
    } else if (name.includes(q)) {
      score = 40;
    } else {
      continue;
    }

    if (PRIORITY_MUNICIPIOS.has(escuela._normalizedMunicipio)) {
      score += 15;
    }

    results.push({ escuela, score });
    if (results.length > 200) break;
  }

  results.sort((a, b) => b.score - a.score || a.escuela.n.localeCompare(b.escuela.n, 'es'));

  return results.slice(0, limit).map(({ escuela }) => ({
    cct: escuela.c,
    nombre: escuela.n,
    municipio: index.municipios[escuela.m] || '',
    nivel: index.niveles[escuela.l] || '',
  }));
}

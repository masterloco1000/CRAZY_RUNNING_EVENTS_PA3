import { getDb } from './database.js';
import { ServiceError } from './inscripciones.service.js';

const categories = new Set([
  'Libre',
  'Máster',
  'Supermáster',
]);

const projection = {
  _id: 0,
  id: 1,
  event: 1,
  firstName: 1,
  lastName: 1,
  category: 1,
  createdAt: 1,
};

function escapeRegex(value) {
  return value.replace(
    /[.*+?^${}()|[\]\\]/g,
    '\\$&'
  );
}

function searchPattern(value) {
  const normalized = value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  const accents = {
    a: '[aáàäâã]',
    e: '[eéèëê]',
    i: '[iíìïî]',
    o: '[oóòöôõ]',
    u: '[uúùüû]',
    n: '[nñ]',
    c: '[cç]',
  };

  return [...normalized]
    .map(char =>
      accents[char] || escapeRegex(char)
    )
    .join('');
}

function readText(value, name, maxLength) {
  if (value === undefined) return '';

  if (
    typeof value !== 'string' ||
    value.length > maxLength
  ) {
    throw new ServiceError(
      400,
      `Parametro ${name} no valido.`
    );
  }

  return value.trim();
}

function readInteger(value, fallback, max) {
  if (value === undefined) return fallback;

  if (
    typeof value !== 'string' ||
    !/^\d+$/.test(value)
  ) {
    throw new ServiceError(
      400,
      'Parametro de paginacion no valido.'
    );
  }

  const number = Number(value);

  if (
    !Number.isSafeInteger(number) ||
    number < 1 ||
    number > max
  ) {
    throw new ServiceError(
      400,
      'Parametro de paginacion fuera de rango.'
    );
  }

  return number;
}

export async function listarInscripcionesPaginadas(
  query = {}
) {
  const requestedPage = readInteger(
    query.page,
    1,
    1000000
  );

  const pageSize = readInteger(
    query.pageSize,
    50,
    100
  );

  const event = readText(
    query.event,
    'event',
    80
  );

  const category = readText(
    query.category,
    'category',
    30
  );

  const search = readText(
    query.search,
    'search',
    100
  );

  const filter = {};

  if (event && event !== 'all') {
    if (!/^[a-z0-9-]+$/.test(event)) {
      throw new ServiceError(
        400,
        'Evento no valido.'
      );
    }

    filter.event = event;
  }

  if (category && category !== 'all') {
    if (!categories.has(category)) {
      throw new ServiceError(
        400,
        'Categoria no valida.'
      );
    }

    filter.category = category;
  }

  if (search) {
    const pattern = searchPattern(search);

    filter.$or = [
      {
        id: {
          $regex: escapeRegex(search),
          $options: 'i',
        },
      },
      {
        $expr: {
          $regexMatch: {
            input: {
              $concat: [
                { $ifNull: ['$firstName', ''] },
                ' ',
                { $ifNull: ['$lastName', ''] },
              ],
            },
            regex: pattern,
            options: 'i',
          },
        },
      },
    ];
  }

  const db = await getDb();

  const collection =
    db.collection('inscripciones');

  const total = await collection.countDocuments(
    filter
  );

  const totalPages = Math.max(
    1,
    Math.ceil(total / pageSize)
  );

  const page = Math.min(
    requestedPage,
    totalPages
  );

  const items = await collection
    .find(filter, { projection })
    .sort({
      createdAt: -1,
      id: -1,
    })
    .skip((page - 1) * pageSize)
    .limit(pageSize)
    .toArray();

  return {
    items,
    total,
    page,
    pageSize,
    totalPages,
    hasNext: page < totalPages,
    hasPrevious: page > 1,
  };
}

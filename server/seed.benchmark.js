import { createHash } from 'node:crypto';
import { performance } from 'node:perf_hooks';

import {
  getDb,
  closeDatabase,
} from './database.js';

const TOTAL_INSCRIPCIONES = 60000;
const TOTAL_RESULTADOS = 40000;
const BATCH_SIZE = 1000;

const EVENTS = [
  'always-run',
  'ilo-corre',
  'desafio-misti',
  'sunset-5k',
  'valle-trail',
  'city-night',
];

const FINISHED_EVENTS = [
  'always-run',
  'ilo-corre',
];

const CATEGORIES = [
  'Libre',
  'Máster',
  'Supermáster',
];

const FIRST_NAMES = [
  'Andrea',
  'Carlos',
  'María',
  'Javier',
  'Rosa',
  'Luis',
  'Elena',
  'Hugo',
  'Daniel',
  'Patricia',
  'Miguel',
  'Lucía',
  'Fernando',
  'Sofía',
  'Diego',
  'Valeria',
];

const LAST_NAMES = [
  'García',
  'Pérez',
  'Quispe',
  'Torres',
  'Medina',
  'Flores',
  'Ramírez',
  'Vargas',
  'Castillo',
  'Mendoza',
  'Rojas',
  'Salazar',
  'Chávez',
  'Gutiérrez',
  'Morales',
  'Herrera',
];

function randomInt(seed, max) {
  let value = seed >>> 0;

  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
  value = (value ^ (value >>> 16)) >>> 0;

  return value % max;
}

function formatTime(seconds) {
  const hours = Math.floor(seconds / 3600);

  const minutes =
    Math.floor((seconds % 3600) / 60);

  const remainingSeconds = seconds % 60;

  return [
    hours,
    minutes,
    remainingSeconds,
  ]
    .map(value => String(value).padStart(2, '0'))
    .join(':');
}

function createRegistration(index) {
  const event = EVENTS[index % EVENTS.length];

  const category =
    CATEGORIES[
      Math.floor(index / EVENTS.length) %
      CATEGORIES.length
    ];

  const firstName =
    FIRST_NAMES[
      randomInt(index + 101, FIRST_NAMES.length)
    ];

  const lastName =
    LAST_NAMES[
      randomInt(index + 999, LAST_NAMES.length)
    ];

  const document =
    String(90000000 + index);

  const fingerprint = createHash('sha256')
    .update(event + ':' + document)
    .digest('hex');

  const id =
    'LAB-INS-' + String(index + 1).padStart(6, '0');

  const baseDate = Date.UTC(2026, 0, 1);

  const createdAt = new Date(
    baseDate + index * 60000
  ).toISOString();

  return {
    _id: id,
    id,
    event,
    firstName,
    lastName,
    category,
    createdAt,
    fingerprint,
  };
}

function createResult(index) {
  const event =
    FINISHED_EVENTS[
      index % FINISHED_EVENTS.length
    ];

  const category =
    CATEGORIES[
      Math.floor(index / FINISHED_EVENTS.length) %
      CATEGORIES.length
    ];

  const firstName =
    FIRST_NAMES[
      randomInt(index + 500, FIRST_NAMES.length)
    ];

  const lastName =
    LAST_NAMES[
      randomInt(index + 1500, LAST_NAMES.length)
    ];

  const timeSeconds =
    1500 + randomInt(index + 3000, 5701);

  const id =
    'LAB-RES-' + String(index + 1).padStart(6, '0');

  const bib =
    String(index + 1).padStart(5, '0');

  return {
    _id: id,
    id,
    event,
    bib,
    name: firstName + ' ' + lastName,
    category,
    time: formatTime(timeSeconds),
    timeSeconds,
    gender: index % 4 < 2 ? 'F' : 'M',
  };
}

async function insertBatches(
  collection,
  total,
  generator
) {
  const started = performance.now();

  for (
    let offset = 0;
    offset < total;
    offset += BATCH_SIZE
  ) {
    const operations = [];

    const end = Math.min(
      offset + BATCH_SIZE,
      total
    );

    for (let index = offset; index < end; index++) {
      const record = generator(index);

      const { _id, ...fields } = record;

      operations.push({
        updateOne: {
          filter: { _id },
          update: {
            $setOnInsert: fields,
          },
          upsert: true,
        },
      });
    }

    await collection.bulkWrite(
      operations,
      { ordered: false }
    );

    if (end % 10000 === 0 || end === total) {
      console.log(
        `${collection.collectionName}: ` +
        `${end.toLocaleString('es-PE')} / ` +
        `${total.toLocaleString('es-PE')}`
      );
    }
  }

  const elapsed =
    (performance.now() - started) / 1000;

  return elapsed;
}

async function main() {
  const db = await getDb();

  console.log('========================================');
  console.log('CRAZY RUNNING EVENTS - PA3');
  console.log('GENERACION DE DATOS EXPERIMENTALES');
  console.log('========================================');

  const registrations =
    db.collection('lab_inscripciones');

  const results =
    db.collection('lab_resultados');

  const start = performance.now();

  const registrationTime = await insertBatches(
    registrations,
    TOTAL_INSCRIPCIONES,
    createRegistration
  );

  const resultTime = await insertBatches(
    results,
    TOTAL_RESULTADOS,
    createResult
  );

  const registrationCount =
    await registrations.countDocuments();

  const resultCount =
    await results.countDocuments();

  const total =
    registrationCount + resultCount;

  const elapsed =
    (performance.now() - start) / 1000;

  console.log('========================================');
  console.log('RESULTADOS REALES DE GENERACION');
  console.log('========================================');

  console.log(
    'Base de datos:',
    db.databaseName
  );

  console.log(
    'Inscripciones sinteticas:',
    registrationCount
  );

  console.log(
    'Resultados sinteticos:',
    resultCount
  );

  console.log(
    'Total de documentos:',
    total
  );

  console.log(
    'Tiempo inscripciones:',
    registrationTime.toFixed(3),
    'segundos'
  );

  console.log(
    'Tiempo resultados:',
    resultTime.toFixed(3),
    'segundos'
  );

  console.log(
    'Tiempo total:',
    elapsed.toFixed(3),
    'segundos'
  );

  console.log(
    'Indices de lab_inscripciones:',
    await registrations.indexes()
  );

  console.log(
    'Indices de lab_resultados:',
    await results.indexes()
  );

  if (
    registrationCount !== TOTAL_INSCRIPCIONES ||
    resultCount !== TOTAL_RESULTADOS
  ) {
    throw new Error(
      'La cantidad de documentos no coincide con lo esperado.'
    );
  }

  console.log('========================================');
  console.log('GENERACION COMPLETADA CORRECTAMENTE');
  console.log('========================================');
}

try {
  await main();
} catch (error) {
  console.error(
    'Error durante la generacion:',
    error
  );

  process.exitCode = 1;
} finally {
  await closeDatabase();
}

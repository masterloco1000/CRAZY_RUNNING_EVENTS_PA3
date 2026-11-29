import fs from 'node:fs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { performance } from 'node:perf_hooks';

import {
  getDb,
  closeDatabase,
} from './database.js';

const PHASE = process.argv[2] || 'antes';
const REPETITIONS = 5;
const PAGE_SIZE = 50;

if (!['antes', 'despues'].includes(PHASE)) {
  throw new Error(
    'Utiliza: node server/benchmark.js antes|despues'
  );
}

const registrationProjection = {
  _id: 0,
  id: 1,
  event: 1,
  firstName: 1,
  lastName: 1,
  category: 1,
  createdAt: 1,
};

const resultProjection = {
  _id: 0,
  id: 1,
  event: 1,
  bib: 1,
  name: 1,
  category: 1,
  time: 1,
  timeSeconds: 1,
};

const fingerprint = createHash('sha256')
  .update('sunset-5k:90012345')
  .digest('hex');

const queries = [
  {
    id: 'Q01',
    name: 'Busqueda por huella del DNI',
    collection: 'lab_inscripciones',
    filter: {
      fingerprint,
    },
    projection: registrationProjection,
  },
  {
    id: 'Q02',
    name: 'Participantes por evento y categoria',
    collection: 'lab_inscripciones',
    filter: {
      event: 'desafio-misti',
      category: 'Libre',
    },
    projection: registrationProjection,
    sort: {
      id: 1,
    },
  },
  {
    id: 'Q03',
    name: 'Ultimas 50 inscripciones de un evento',
    collection: 'lab_inscripciones',
    filter: {
      event: 'desafio-misti',
    },
    projection: registrationProjection,
    sort: {
      createdAt: -1,
      id: -1,
    },
    limit: 50,
  },
  {
    id: 'Q04',
    name: 'Resultado por evento y dorsal',
    collection: 'lab_resultados',
    filter: {
      event: 'always-run',
      bib: '12345',
    },
    projection: resultProjection,
  },
  {
    id: 'Q05',
    name: 'Los 50 corredores mas rapidos',
    collection: 'lab_resultados',
    filter: {
      event: 'ilo-corre',
    },
    projection: resultProjection,
    sort: {
      timeSeconds: 1,
      bib: 1,
    },
    limit: 50,
  },
  {
    id: 'Q06',
    name: 'Estadisticas por categoria',
    collection: 'lab_inscripciones',
    pipeline: [
      {
        $match: {
          event: 'desafio-misti',
        },
      },
      {
        $group: {
          _id: '$category',
          total: { $sum: 1 },
        },
      },
      {
        $sort: { _id: 1 },
      },
    ],
  },
  {
    id: 'Q07',
    name: 'Primera pagina de participantes',
    collection: 'lab_inscripciones',
    filter: {},
    sort: {
      createdAt: -1,
      id: -1,
    },
    ...(PHASE === 'despues'
      ? {
          projection: registrationProjection,
          limit: PAGE_SIZE,
        }
      : {}),
  },
];

function median(values) {
  const sorted = [...values].sort(
    (a, b) => a - b
  );

  return sorted[
    Math.floor(sorted.length / 2)
  ];
}

function round(value) {
  return Number(value.toFixed(3));
}

function normalizeRows(query, rows) {
  if (query.id === 'Q07') {
    rows = rows
      .slice(0, PAGE_SIZE)
      .map(row => ({
        id: row.id,
        event: row.event,
        firstName: row.firstName,
        lastName: row.lastName,
        category: row.category,
        createdAt: row.createdAt,
      }));
  }

  return rows.map(row =>
    Object.fromEntries(
      Object.entries(row).sort(
        ([a], [b]) => a.localeCompare(b)
      )
    )
  );
}

function checksum(rows) {
  return createHash('sha256')
    .update(JSON.stringify(rows))
    .digest('hex');
}

function findOptions(query) {
  const options = {};

  if (query.projection) {
    options.projection = query.projection;
  }

  if (query.sort) {
    options.sort = query.sort;
  }

  if (query.limit) {
    options.limit = query.limit;
  }

  return options;
}

async function executeQuery(db, query) {
  const collection = db.collection(
    query.collection
  );

  if (query.pipeline) {
    return collection.aggregate(
      query.pipeline
    ).toArray();
  }

  return collection.find(
    query.filter,
    findOptions(query)
  ).toArray();
}

async function explainQuery(db, query) {
  let command;

  if (query.pipeline) {
    command = {
      aggregate: query.collection,
      pipeline: query.pipeline,
      cursor: {},
    };
  } else {
    command = {
      find: query.collection,
      filter: query.filter,
      ...findOptions(query),
    };
  }

  return db.command({
    explain: command,
    verbosity: 'executionStats',
  });
}

function collectStages(node, output = new Set()) {
  if (!node || typeof node !== 'object') {
    return output;
  }

  if (typeof node.stage === 'string') {
    output.add(node.stage);
  }

  for (const value of Object.values(node)) {
    if (value && typeof value === 'object') {
      collectStages(value, output);
    }
  }

  return output;
}

function extractExplain(explain) {
  const cursor =
    explain.stages?.find(stage => stage.$cursor)
      ?.$cursor;

  const source =
    explain.executionStats
      ? explain
      : cursor;

  if (!source?.executionStats) {
    throw new Error(
      'No se encontraron estadisticas de ejecucion.'
    );
  }

  const stats = source.executionStats;

  const winningPlan =
    source.queryPlanner?.winningPlan || {};

  const stages = [
    ...collectStages(
      winningPlan.queryPlan || winningPlan
    ),
  ];

  return {
    engineTimeMs: stats.executionTimeMillis,
    docsExamined: stats.totalDocsExamined,
    keysExamined: stats.totalKeysExamined,
    engineReturned: stats.nReturned,
    plan: stages.join(' -> ') || 'Sin identificar',
  };
}

async function benchmark(db, query) {
  // Calentamiento.
  const warmupRows = await executeQuery(
    db,
    query
  );

  const expectedRows = normalizeRows(
    query,
    warmupRows
  );

  const expectedHash = checksum(
    expectedRows
  );

  const timings = [];

  let databaseRows = 0;
  let jsonBytes = 0;
  let usefulRows = 0;

  for (
    let i = 0;
    i < REPETITIONS;
    i++
  ) {
    const start = performance.now();

    const rows = await executeQuery(
      db,
      query
    );

    const normalized = normalizeRows(
      query,
      rows
    );

    const elapsed =
      performance.now() - start;

    timings.push(elapsed);

    assert.equal(
      checksum(normalized),
      expectedHash,
      'Los resultados variaron entre ejecuciones.'
    );

    databaseRows = rows.length;

    usefulRows = normalized.length;

    jsonBytes = Buffer.byteLength(
      JSON.stringify(rows),
      'utf8'
    );
  }

  const explain = await explainQuery(
    db,
    query
  );

  fs.writeFileSync(
    `evidencias/${PHASE}_${query.id}_explain.json`,
    JSON.stringify(explain, null, 2)
  );

  const execution = extractExplain(explain);

  return {
    id: query.id,
    name: query.name,
    collection: query.collection,
    repetitions: REPETITIONS,
    medianMs: round(median(timings)),
    minMs: round(Math.min(...timings)),
    maxMs: round(Math.max(...timings)),
    samplesMs: timings.map(round),
    ...execution,
    databaseRows,
    usefulRows,
    jsonBytes,
    resultHash: expectedHash,
  };
}

async function getStorage(db, name) {
  const stats = await db.command({
    collStats: name,
  });

  const indexes =
    await db.collection(name).indexes();

  return {
    collection: name,
    documents: stats.count,
    logicalMiB: round(
      stats.size / 1048576
    ),
    storageMiB: round(
      stats.storageSize / 1048576
    ),
    indexesMiB: round(
      stats.totalIndexSize / 1048576
    ),
    indexes,
  };
}

async function main() {
  fs.mkdirSync(
    'evidencias',
    { recursive: true }
  );

  const db = await getDb();

  const registrations =
    db.collection('lab_inscripciones');

  const results =
    db.collection('lab_resultados');

  assert.equal(
    await registrations.countDocuments(),
    60000
  );

  assert.equal(
    await results.countDocuments(),
    40000
  );

  const registrationIndexes =
    await registrations.indexes();

  const resultIndexes =
    await results.indexes();

  if (PHASE === 'antes') {
    assert.deepEqual(
      registrationIndexes.map(i => i.name),
      ['_id_'],
      'Existen indices secundarios en inscripciones.'
    );

    assert.deepEqual(
      resultIndexes.map(i => i.name),
      ['_id_'],
      'Existen indices secundarios en resultados.'
    );
  } else {
    assert.ok(
      registrationIndexes.length > 1 &&
      resultIndexes.length > 1,
      'Todavia no se han aplicado los indices secundarios.'
    );
  }

  console.log('====================================');
  console.log('CRAZY RUNNING EVENTS - PA3');
  console.log('BENCHMARK MONGODB');
  console.log('FASE:', PHASE.toUpperCase());
  console.log('====================================');

  console.log('Base de datos:', db.databaseName);
  console.log('Documentos experimentales: 100000');
  console.log('Repeticiones por consulta:', REPETITIONS);

  const measurements = [];

  for (const query of queries) {
    const result = await benchmark(
      db,
      query
    );

    measurements.push(result);

    console.log('');
    console.log(query.id, query.name);
    console.log('Plan:', result.plan);
    console.log('Mediana (ms):', result.medianMs);
    console.log('Motor (ms):', result.engineTimeMs);
    console.log('Documentos examinados:', result.docsExamined);
    console.log('Claves examinadas:', result.keysExamined);
    console.log('Filas obtenidas:', result.databaseRows);
    console.log('Filas utiles:', result.usefulRows);
    console.log('Tamano JSON (bytes):', result.jsonBytes);
  }

  const storage = [
    await getStorage(
      db,
      'lab_inscripciones'
    ),
    await getStorage(
      db,
      'lab_resultados'
    ),
  ];

  const report = {
    project: 'CRAZY RUNNING EVENTS - PA3',
    phase: PHASE,
    generatedAt: new Date().toISOString(),
    database: db.databaseName,
    repetitions: REPETITIONS,
    documents: 100000,
    measurements,
    storage,
  };

  const output =
    `evidencias/benchmark_${PHASE}.json`;

  fs.writeFileSync(
    output,
    JSON.stringify(report, null, 2)
  );

  console.log('');
  console.log('====================================');
  console.log('RESUMEN DE RENDIMIENTO');
  console.log('====================================');

  console.table(
    measurements.map(result => ({
      ID: result.id,
      Mediana_ms: result.medianMs,
      Motor_ms: result.engineTimeMs,
      Docs_examinados: result.docsExamined,
      Claves: result.keysExamined,
      Filas_BD: result.databaseRows,
      Filas_utiles: result.usefulRows,
      JSON_bytes: result.jsonBytes,
      Plan: result.plan,
    }))
  );

  console.log('');
  console.log('Informe guardado en:', output);
  console.log('BENCHMARK COMPLETADO');
}

try {
  await main();
} catch (error) {
  console.error('ERROR:', error);
  process.exitCode = 1;
} finally {
  await closeDatabase();
}

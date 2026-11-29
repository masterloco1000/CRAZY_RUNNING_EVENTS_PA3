import fs from 'node:fs';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';

import {
  getDb,
  closeDatabase,
} from './database.js';

const experimentalIndexes = {
  lab_inscripciones: [
    {
      key: { fingerprint: 1 },
      name: 'idx_fingerprint',
      unique: true,
    },
    {
      key: {
        event: 1,
        category: 1,
        id: 1,
      },
      name: 'idx_event_category_id',
    },
    {
      key: {
        event: 1,
        createdAt: -1,
        id: -1,
      },
      name: 'idx_event_created_id',
    },
    {
      key: {
        createdAt: -1,
        id: -1,
      },
      name: 'idx_created_id',
    },
  ],

  lab_resultados: [
    {
      key: {
        event: 1,
        bib: 1,
      },
      name: 'idx_event_bib',
    },
    {
      key: {
        event: 1,
        timeSeconds: 1,
        bib: 1,
      },
      name: 'idx_event_time_bib',
    },
  ],
};

const applicationIndexes = {
  inscripciones: [
    {
      key: {
        event: 1,
        category: 1,
        createdAt: -1,
        id: -1,
      },
      name: 'idx_event_category_created_id',
    },
    {
      key: {
        event: 1,
        createdAt: -1,
        id: -1,
      },
      name: 'idx_event_created_id',
    },
    {
      key: {
        createdAt: -1,
        id: -1,
      },
      name: 'idx_created_id',
    },
  ],

  resultados: [
    {
      key: {
        event: 1,
        bib: 1,
      },
      name: 'idx_event_bib',
    },
    {
      key: {
        event: 1,
        time: 1,
        bib: 1,
      },
      name: 'idx_event_time_bib',
    },
  ],
};

function round(value) {
  return Number(value.toFixed(3));
}

async function storage(db, name) {
  const stats = await db.command({
    collStats: name,
  });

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
    indexes: await db.collection(name).indexes(),
  };
}

async function createIndexes(db, definitions) {
  const measurements = [];

  for (const [name, indexes] of Object.entries(definitions)) {
    const collection = db.collection(name);

    console.log('');
    console.log('Coleccion:', name);

    for (const definition of indexes) {
      const { key, ...options } = definition;

      const started = performance.now();

      const indexName = await collection.createIndex(
        key,
        options
      );

      const elapsed = round(
        performance.now() - started
      );

      measurements.push({
        collection: name,
        index: indexName,
        key,
        elapsedMs: elapsed,
      });

      console.log(
        'Indice:', indexName,
        '| Tiempo:', elapsed, 'ms'
      );
    }
  }

  return measurements;
}

async function main() {
  fs.mkdirSync('evidencias', {
    recursive: true,
  });

  assert.ok(
    fs.existsSync('evidencias/benchmark_antes.json'),
    'No existe el benchmark inicial. No se aplicaran indices.'
  );

  const baseline = JSON.parse(
    fs.readFileSync(
      'evidencias/benchmark_antes.json',
      'utf8'
    )
  );

  assert.equal(baseline.phase, 'antes');
  assert.equal(baseline.measurements.length, 7);

  const db = await getDb();

  assert.equal(
    db.databaseName,
    'crazy_running_pa3'
  );

  assert.equal(
    await db.collection('lab_inscripciones').countDocuments(),
    60000
  );

  assert.equal(
    await db.collection('lab_resultados').countDocuments(),
    40000
  );

  console.log('========================================');
  console.log('CRAZY RUNNING EVENTS - PA3');
  console.log('OPTIMIZACION DE MONGODB');
  console.log('========================================');

  const names = [
    'lab_inscripciones',
    'lab_resultados',
    'inscripciones',
    'resultados',
  ];

  const before = [];

  for (const name of names) {
    before.push(await storage(db, name));
  }

  const started = performance.now();

  console.log('');
  console.log('INDICES EXPERIMENTALES');

  const experimental = await createIndexes(
    db,
    experimentalIndexes
  );

  console.log('');
  console.log('INDICES DE LA APLICACION');

  const application = await createIndexes(
    db,
    applicationIndexes
  );

  const elapsed = round(
    performance.now() - started
  );

  const after = [];

  for (const name of names) {
    after.push(await storage(db, name));
  }

  for (let i = 0; i < before.length; i++) {
    assert.equal(
      before[i].documents,
      after[i].documents,
      'Cambio inesperado en la cantidad de documentos.'
    );
  }

  const report = {
    project: 'CRAZY RUNNING EVENTS - PA3',
    generatedAt: new Date().toISOString(),
    database: db.databaseName,
    elapsedMs: elapsed,
    experimental,
    application,
    before,
    after,
  };

  fs.writeFileSync(
    'evidencias/optimizacion_indices.json',
    JSON.stringify(report, null, 2)
  );

  console.log('');
  console.log('========================================');
  console.log('COMPARACION DE ALMACENAMIENTO');
  console.log('========================================');

  console.table(
    after.map((item, index) => ({
      Coleccion: item.collection,
      Documentos: item.documents,
      Indices_antes: before[index].indexes.length,
      Indices_despues: item.indexes.length,
      MiB_antes: before[index].indexesMiB,
      MiB_despues: item.indexesMiB,
      MiB_adicionales: round(
        item.indexesMiB -
        before[index].indexesMiB
      ),
    }))
  );

  console.log('');
  console.log('Indices experimentales:', experimental.length);
  console.log('Indices de aplicacion:', application.length);
  console.log('Tiempo total (ms):', elapsed);

  console.log('Documentos conservados correctamente.');
  console.log('OPTIMIZACION COMPLETADA');

} 

try {
  await main();
} catch (error) {
  console.error('ERROR:', error);
  process.exitCode = 1;
} finally {
  await closeDatabase();
}

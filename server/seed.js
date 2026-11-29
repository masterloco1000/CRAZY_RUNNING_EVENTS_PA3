import { events, initialResults } from '../src/data/events.js';
import { getDb, closeDatabase } from './database.js';

async function inicializar() {
  const db = await getDb();

  console.log('====================================');
  console.log('CRAZY RUNNING EVENTS - PA3');
  console.log('INICIALIZACION DE MONGODB');
  console.log('====================================');

  await db.collection('eventos').bulkWrite(
    events.map((event, index) => ({
      updateOne: {
        filter: { _id: event.id },
        update: {
          $setOnInsert: {
            ...event,
            orden: index,
          },
        },
        upsert: true,
      },
    }))
  );

  await db.collection('resultados').bulkWrite(
    initialResults.map(result => ({
      updateOne: {
        filter: { _id: result.id },
        update: {
          $setOnInsert: result,
        },
        upsert: true,
      },
    }))
  );

  await db.collection('inscripciones').createIndex(
    { fingerprint: 1 },
    {
      unique: true,
      name: 'uq_inscripcion_fingerprint',
    }
  );

  const eventos = await db.collection('eventos').countDocuments();

  const resultados = await db.collection('resultados').countDocuments();

  const inscripciones = await db.collection('inscripciones').countDocuments();

  console.log('Base de datos:', db.databaseName);
  console.log('Eventos:', eventos);
  console.log('Resultados:', resultados);
  console.log('Inscripciones:', inscripciones);
  console.log('====================================');
  console.log('INICIALIZACION COMPLETADA');
  console.log('====================================');
}

try {
  await inicializar();
} catch (error) {
  console.error('Error de inicializacion:', error);
  process.exitCode = 1;
} finally {
  await closeDatabase();
}

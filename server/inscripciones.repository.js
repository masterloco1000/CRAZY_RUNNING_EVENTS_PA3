import { getDb } from './database.js';

async function obtenerColeccion() {
  const db = await getDb();

  return db.collection('inscripciones');
}

export async function leerInscripciones() {
  const collection = await obtenerColeccion();

  return collection
    .find({}, {
      projection: {
        _id: 0,
        id: 1,
        event: 1,
        firstName: 1,
        lastName: 1,
        category: 1,
        createdAt: 1,
      },
    })
    .sort({ createdAt: -1, id: -1 })
    .toArray();
}

export async function buscarPorFingerprint(fingerprint) {
  const collection = await obtenerColeccion();

  return collection.findOne(
    { fingerprint },
    { projection: { _id: 1 } }
  );
}

export async function contarInscripcionesPorEvento(eventId) {
  const collection = await obtenerColeccion();

  return collection.countDocuments({
    event: eventId,
  });
}

export async function guardarInscripcion(entry) {
  const collection = await obtenerColeccion();

  await collection.insertOne({
    _id: entry.id,
    ...entry,
  });

  return entry;
}

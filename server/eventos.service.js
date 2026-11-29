import { getDb } from './database.js';

export async function listarEventos() {
  const db = await getDb();

  return db.collection('eventos')
    .find({}, {
      projection: {
        _id: 0,
        orden: 0,
      },
    })
    .sort({ orden: 1 })
    .toArray();
}

export async function obtenerEvento(id) {
  const db = await getDb();

  return db.collection('eventos').findOne(
    { _id: id },
    {
      projection: {
        _id: 0,
        orden: 0,
      },
    }
  );
}

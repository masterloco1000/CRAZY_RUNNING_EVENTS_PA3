import { getDb } from './database.js';
import { listarEventos } from './eventos.service.js';

export async function listarResultados() {
  const db = await getDb();

  const [events, results] = await Promise.all([
    listarEventos(),

    db.collection('resultados')
      .find({}, {
        projection: {
          _id: 0,
          id: 1,
          event: 1,
          bib: 1,
          name: 1,
          category: 1,
          time: 1,
        },
      })
      .sort({
        event: 1,
        time: 1,
        bib: 1,
      })
      .toArray(),
  ]);

  const grouped = new Map();

  for (const result of results) {
    if (!grouped.has(result.event)) {
      grouped.set(result.event, []);
    }

    grouped.get(result.event).push(result);
  }

  return events.flatMap(event =>
    (grouped.get(event.id) || []).map(
      (result, index) => ({
        id: result.id,
        event: result.event,
        bib: result.bib,
        name: result.name,
        category: result.category,
        time: result.time,
        position: index + 1,
      })
    )
  );
}

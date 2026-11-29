import { events, initialResults } from '../src/data/events.js';

export function listarResultados() {
  return events.flatMap(event =>
    initialResults
      .filter(result => result.event === event.id)
      .sort((a, b) => a.time.localeCompare(b.time) || a.bib.localeCompare(b.bib))
      .map(({ id, event, bib, name, category, time }, index) => ({
        id,
        event,
        bib,
        name,
        category,
        time,
        position: index + 1,
      }))
  );
}
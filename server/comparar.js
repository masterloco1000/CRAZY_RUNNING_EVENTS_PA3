import fs from 'node:fs';
import assert from 'node:assert/strict';

const before = JSON.parse(
  fs.readFileSync(
    'evidencias/benchmark_antes.json',
    'utf8'
  )
);

const after = JSON.parse(
  fs.readFileSync(
    'evidencias/benchmark_despues.json',
    'utf8'
  )
);

const round = value =>
  Number(value.toFixed(3));

function reduction(initial, final) {
  return initial === 0
    ? null
    : round(
        (initial - final) / initial * 100
      );
}

assert.equal(before.measurements.length, 7);
assert.equal(after.measurements.length, 7);
assert.equal(before.documents, after.documents);

const comparison = before.measurements.map(old => {
  const optimized = after.measurements.find(
    item => item.id === old.id
  );

  assert.ok(optimized);

  assert.equal(
    old.resultHash,
    optimized.resultHash,
    'Resultados diferentes en ' + old.id
  );

  return {
    consulta: old.id,
    descripcion: old.name,
    antes_ms: old.medianMs,
    despues_ms: optimized.medianMs,

    reduccion_tiempo_pct: reduction(
      old.medianMs,
      optimized.medianMs
    ),

    aceleracion: optimized.medianMs > 0
      ? round(old.medianMs / optimized.medianMs)
      : null,

    documentos_antes: old.docsExamined,
    documentos_despues: optimized.docsExamined,

    reduccion_documentos_pct: reduction(
      old.docsExamined,
      optimized.docsExamined
    ),

    claves_antes: old.keysExamined,
    claves_despues: optimized.keysExamined,

    json_antes_bytes: old.jsonBytes,
    json_despues_bytes: optimized.jsonBytes,

    reduccion_json_pct: reduction(
      old.jsonBytes,
      optimized.jsonBytes
    ),

    plan_antes: old.plan,
    plan_despues: optimized.plan,

    resultados_equivalentes: true,
  };
});

const totalBefore = before.measurements.reduce(
  (sum, row) => sum + row.medianMs,
  0
);

const totalAfter = after.measurements.reduce(
  (sum, row) => sum + row.medianMs,
  0
);

const summary = {
  proyecto: 'CRAZY RUNNING EVENTS - PA3',
  documentos_experimentales: before.documents,
  repeticiones_por_consulta: before.repetitions,
  consultas: comparison.length,

  suma_medianas_antes_ms: round(totalBefore),
  suma_medianas_despues_ms: round(totalAfter),

  reduccion_acumulada_pct: reduction(
    totalBefore,
    totalAfter
  ),

  consultas_equivalentes: comparison.filter(
    item => item.resultados_equivalentes
  ).length,

  comparison,
};

fs.writeFileSync(
  'evidencias/comparacion_final.json',
  JSON.stringify(summary, null, 2)
);

const columns = Object.keys(comparison[0]);

function csvValue(value) {
  return '"' +
    String(value ?? '').replace(/"/g, '""') +
    '"';
}

const csv = [
  columns.map(csvValue).join(','),
  ...comparison.map(row =>
    columns.map(
      key => csvValue(row[key])
    ).join(',')
  ),
].join('\n');

fs.writeFileSync(
  'evidencias/comparacion_final.csv',
  '\uFEFF' + csv + '\n',
  'utf8'
);

console.log('====================================');
console.log('CRAZY RUNNING EVENTS - PA3');
console.log('COMPARACION FINAL');
console.log('====================================');

console.table(
  comparison.map(row => ({
    Consulta: row.consulta,
    Antes_ms: row.antes_ms,
    Despues_ms: row.despues_ms,
    Mejora_pct: row.reduccion_tiempo_pct,
    Aceleracion: row.aceleracion,
    Docs_antes: row.documentos_antes,
    Docs_despues: row.documentos_despues,
    Equivalentes: row.resultados_equivalentes,
  }))
);

console.log(
  'Suma medianas antes:',
  summary.suma_medianas_antes_ms,
  'ms'
);

console.log(
  'Suma medianas despues:',
  summary.suma_medianas_despues_ms,
  'ms'
);

console.log(
  'Reduccion acumulada:',
  summary.reduccion_acumulada_pct,
  '%'
);

console.log(
  'Consultas equivalentes:',
  summary.consultas_equivalentes + '/7'
);

console.log(
  'Archivos JSON y CSV generados correctamente.'
);

console.log('ANALISIS COMPARATIVO FINALIZADO');

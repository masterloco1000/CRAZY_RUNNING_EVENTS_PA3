import assert from 'node:assert/strict';
import { randomInt, randomUUID } from 'node:crypto';

const BASE = 'http://127.0.0.1:5173/api';

const ids = [];

const tag = 'LAB' + randomUUID()
  .replace(/-/g, '')
  .slice(0, 10);

async function request(method, path, data) {
  const options = {
    method,
    headers: {
      'Content-Type': 'application/json',
    },
  };

  if (data !== undefined) {
    options.body = JSON.stringify(data);
  }

  const response = await fetch(
    BASE + path,
    options
  );

  return {
    status: response.status,
    body: await response.json(),
  };
}

async function page(params) {
  const query = new URLSearchParams(params);

  const result = await request(
    'GET',
    '/inscripciones/paginadas?' + query
  );

  assert.equal(result.status, 200);

  return result.body;
}

async function main() {
  console.log('====================================');
  console.log('CRAZY RUNNING EVENTS - PA3');
  console.log('PRUEBAS DE PAGINACION');
  console.log('====================================');

  for (let i = 0; i < 3; i++) {
    const document = String(
      randomInt(10000000, 100000000)
    );

    const result = await request(
      'POST',
      '/inscripciones',
      {
        event: 'desafio-misti',
        firstName: 'Ándrea',
        lastName: tag,
        email: 'paginacion@example.test',
        document,
        gender: 'F',
        category: i === 2 ? 'Máster' : 'Libre',
        accept: true,
      }
    );

    assert.equal(result.status, 201);

    ids.push(result.body.id);
  }

  const first = await page({
    search: tag,
    page: '1',
    pageSize: '2',
  });

  assert.equal(first.total, 3);
  assert.equal(first.items.length, 2);
  assert.equal(first.totalPages, 2);
  assert.equal(first.hasNext, true);
  assert.equal(first.hasPrevious, false);

  console.log('[CORRECTO] Primera pagina');

  const second = await page({
    search: tag,
    page: '2',
    pageSize: '2',
  });

  assert.equal(second.items.length, 1);
  assert.equal(second.hasNext, false);
  assert.equal(second.hasPrevious, true);

  console.log('[CORRECTO] Segunda pagina');

  const recoveredIds = [
    ...first.items,
    ...second.items,
  ].map(item => item.id);

  assert.deepEqual(
    recoveredIds.sort(),
    [...ids].sort()
  );

  console.log('[CORRECTO] Sin omisiones ni duplicados');

  const category = await page({
    search: tag,
    category: 'Libre',
  });

  assert.equal(category.total, 2);

  console.log('[CORRECTO] Filtro por categoria');

  const event = await page({
    search: tag,
    event: 'desafio-misti',
  });

  assert.equal(event.total, 3);

  console.log('[CORRECTO] Filtro por evento');

  const accent = await page({
    search: 'andrea ' + tag,
  });

  assert.equal(accent.total, 3);

  console.log('[CORRECTO] Busqueda sin acentos');

  const code = await page({
    search: ids[0],
  });

  assert.equal(code.total, 1);
  assert.equal(code.items[0].id, ids[0]);

  console.log('[CORRECTO] Busqueda por codigo');

  const empty = await page({
    search: tag + 'inexistente',
  });

  assert.equal(empty.total, 0);
  assert.equal(empty.items.length, 0);

  console.log('[CORRECTO] Consulta sin coincidencias');

  const invalid = await request(
    'GET',
    '/inscripciones/paginadas?pageSize=1000'
  );

  assert.equal(invalid.status, 400);

  console.log('[CORRECTO] Limite de paginacion validado');

  for (const item of first.items) {
    assert.equal('fingerprint' in item, false);
    assert.equal('_id' in item, false);
  }

  console.log('[CORRECTO] Proyeccion de campos');

  console.log('====================================');
  console.log('Pruebas correctas: 10');
  console.log('Pruebas con errores: 0');
  console.log('PAGINACION VERIFICADA CORRECTAMENTE');
  console.log('====================================');
}

try {
  await main();
} catch (error) {
  console.error('[ERROR]', error.message);
  process.exitCode = 1;
} finally {
  for (const id of ids) {
    try {
      const result = await request(
        'DELETE',
        '/inscripciones/' + id
      );

      assert.ok(
        [200, 404].includes(result.status)
      );
    } catch (error) {
      console.error(
        'Error limpiando participante:',
        id,
        error.message
      );

      process.exitCode = 1;
    }
  }
}

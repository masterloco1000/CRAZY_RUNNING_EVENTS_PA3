import assert from 'node:assert/strict';

const BASE_URL = 'http://127.0.0.1:5173/api';

let passed = 0;
let failed = 0;
let participantId = null;

const document = String(
  Math.floor(Math.random() * 100000000)
).padStart(8, '0');

const participant = {
  event: 'desafio-misti',
  firstName: 'Participante',
  lastName: 'Prueba CRUD',
  email: 'crud@example.test',
  document,
  gender: 'M',
  category: 'Libre',
  accept: true,
};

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
    BASE_URL + path,
    options
  );

  const body = await response.json();

  return {
    status: response.status,
    body,
  };
}

async function test(name, operation) {
  try {
    await operation();

    passed++;

    console.log('[CORRECTO] ' + name);
  } catch (error) {
    failed++;

    console.log('[ERROR] ' + name);
    console.log('  ' + error.message);
  }
}

function requireParticipant() {
  assert.ok(
    participantId,
    'No existe un participante de prueba.'
  );
}

console.log('======================================');
console.log('CRAZY RUNNING EVENTS - PA3');
console.log('PRUEBAS AUTOMATIZADAS CRUD');
console.log('======================================');

try {
  await test(
    '01. Consultar eventos',
    async () => {
      const response = await request(
        'GET',
        '/eventos'
      );

      assert.equal(response.status, 200);
      assert.equal(response.body.length, 6);
    }
  );

  await test(
    '02. Consultar resultados deportivos',
    async () => {
      const response = await request(
        'GET',
        '/resultados'
      );

      assert.equal(response.status, 200);
      assert.equal(response.body.length, 8);
    }
  );

  await test(
    '03. Crear participante',
    async () => {
      const response = await request(
        'POST',
        '/inscripciones',
        participant
      );

      assert.equal(response.status, 201);

      participantId = response.body.id;

      assert.ok(participantId.startsWith('CR-'));
    }
  );

  await test(
    '04. Rechazar participante duplicado',
    async () => {
      requireParticipant();

      const response = await request(
        'POST',
        '/inscripciones',
        participant
      );

      assert.equal(response.status, 409);
    }
  );

  await test(
    '05. Consultar participante individual',
    async () => {
      requireParticipant();

      const response = await request(
        'GET',
        '/inscripciones/' + participantId
      );

      assert.equal(response.status, 200);

      assert.equal(
        response.body.id,
        participantId
      );
    }
  );

  await test(
    '06. Consultar listado de participantes',
    async () => {
      requireParticipant();

      const response = await request(
        'GET',
        '/inscripciones'
      );

      assert.equal(response.status, 200);

      assert.ok(
        response.body.some(
          item => item.id === participantId
        )
      );
    }
  );

  await test(
    '07. Actualizar participante',
    async () => {
      requireParticipant();

      const response = await request(
        'PUT',
        '/inscripciones/' + participantId,
        {
          firstName: 'Participante Editado',
          lastName: 'Prueba CRUD',
          category: 'Máster',
        }
      );

      assert.equal(response.status, 200);

      assert.equal(
        response.body.firstName,
        'Participante Editado'
      );

      assert.equal(
        response.body.category,
        'Máster'
      );
    }
  );

  await test(
    '08. Verificar actualizacion persistente',
    async () => {
      requireParticipant();

      const response = await request(
        'GET',
        '/inscripciones/' + participantId
      );

      assert.equal(response.status, 200);

      assert.equal(
        response.body.firstName,
        'Participante Editado'
      );

      assert.equal(
        response.body.category,
        'Máster'
      );

      assert.equal(
        response.body.event,
        participant.event
      );
    }
  );

  await test(
    '09. Rechazar categoria incorrecta',
    async () => {
      requireParticipant();

      const response = await request(
        'PUT',
        '/inscripciones/' + participantId,
        {
          firstName: 'Participante',
          lastName: 'Prueba CRUD',
          category: 'Categoria incorrecta',
        }
      );

      assert.equal(response.status, 400);
    }
  );

  await test(
    '10. Eliminar participante',
    async () => {
      requireParticipant();

      const response = await request(
        'DELETE',
        '/inscripciones/' + participantId
      );

      assert.equal(response.status, 200);
      assert.equal(response.body.success, true);
    }
  );

  await test(
    '11. Verificar eliminacion del participante',
    async () => {
      requireParticipant();

      const response = await request(
        'GET',
        '/inscripciones/' + participantId
      );

      assert.equal(response.status, 404);
    }
  );

  await test(
    '12. Rechazar DNI incorrecto',
    async () => {
      const response = await request(
        'POST',
        '/inscripciones',
        {
          ...participant,
          document: '123',
        }
      );

      assert.equal(response.status, 400);
    }
  );

  await test(
    '13. Rechazar inscripcion en evento finalizado',
    async () => {
      const response = await request(
        'POST',
        '/inscripciones',
        {
          ...participant,
          event: 'ilo-corre',
        }
      );

      assert.equal(response.status, 409);
    }
  );
} finally {
  if (participantId) {
    try {
      const result = await request(
        'DELETE',
        '/inscripciones/' + participantId
      );

      if (![200, 404].includes(result.status)) {
        failed++;
        console.error(
          '[ERROR] No se pudo limpiar el registro de prueba.'
        );
      }
    } catch (error) {
      failed++;
      console.error(
        '[ERROR] Limpieza pendiente:',
        error.message
      );
    }
  }
}

console.log('======================================');
console.log('RESULTADOS DE LAS PRUEBAS');
console.log('Pruebas correctas:', passed);
console.log('Pruebas con errores:', failed);
console.log('Total de pruebas ejecutadas:', passed + failed);
console.log('======================================');

if (failed === 0) {
  console.log('CRUD VERIFICADO CORRECTAMENTE');
} else {
  console.log('EXISTEN PRUEBAS PENDIENTES DE CORRECCION');
  process.exitCode = 1;
}

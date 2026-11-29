import { getDb } from './database.js';
import { ServiceError } from './inscripciones.service.js';

const categories = new Set([
  'Libre',
  'Máster',
  'Supermáster',
]);

const projection = {
  _id: 0,
  id: 1,
  event: 1,
  firstName: 1,
  lastName: 1,
  category: 1,
  createdAt: 1,
};

const clean = value =>
  typeof value === 'string' ? value.trim() : '';

async function obtenerColeccion() {
  const db = await getDb();

  return db.collection('inscripciones');
}

function validarId(id) {
  const value = clean(id);

  if (
    !/^CR-[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}$/.test(value)
  ) {
    throw new ServiceError(
      400,
      'El código de inscripción no es válido.'
    );
  }

  return value;
}

export async function obtenerInscripcion(id) {
  const codigo = validarId(id);

  const collection = await obtenerColeccion();

  const participant = await collection.findOne(
    { _id: codigo },
    { projection }
  );

  if (!participant) {
    throw new ServiceError(
      404,
      'No encontramos la inscripción solicitada.'
    );
  }

  return participant;
}

export async function actualizarInscripcion(id, body) {
  const codigo = validarId(id);

  const firstName = clean(body?.firstName);
  const lastName = clean(body?.lastName);
  const category = clean(body?.category);

  if (
    firstName.length < 2 ||
    firstName.length > 60 ||
    lastName.length < 2 ||
    lastName.length > 60
  ) {
    throw new ServiceError(
      400,
      'Ingresa nombres y apellidos de 2 a 60 caracteres.'
    );
  }

  if (!categories.has(category)) {
    throw new ServiceError(
      400,
      'La categoría seleccionada no es válida.'
    );
  }

  const collection = await obtenerColeccion();

  const participant = await collection.findOneAndUpdate(
    { _id: codigo },
    {
      $set: {
        firstName,
        lastName,
        category,
        updatedAt: new Date().toISOString(),
      },
    },
    {
      returnDocument: 'after',
      includeResultMetadata: false,
      projection,
    }
  );

  if (!participant) {
    throw new ServiceError(
      404,
      'No encontramos la inscripción solicitada.'
    );
  }

  return participant;
}

export async function eliminarInscripcion(id) {
  const codigo = validarId(id);

  const collection = await obtenerColeccion();

  const result = await collection.deleteOne({
    _id: codigo,
  });

  if (result.deletedCount === 0) {
    throw new ServiceError(
      404,
      'No encontramos la inscripción solicitada.'
    );
  }

  return {
    success: true,
    id: codigo,
    message: 'Inscripción eliminada correctamente.',
  };
}

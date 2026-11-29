import { createHash, randomUUID } from 'node:crypto';

import { obtenerEvento } from './eventos.service.js';

import {
  guardarInscripcion,
  leerInscripciones,
  buscarPorFingerprint,
  contarInscripcionesPorEvento,
} from './inscripciones.repository.js';

const categories = new Set([
  'Libre',
  'Máster',
  'Supermáster',
]);

const clean = value =>
  typeof value === 'string' ? value.trim() : '';

const eventLocks = new Map();

export class ServiceError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'ServiceError';
    this.status = status;
  }
}

function toPublic({
  id,
  event,
  firstName,
  lastName,
  category,
  createdAt,
}) {
  return {
    id,
    event,
    firstName,
    lastName,
    category,
    createdAt,
  };
}

async function ejecutarPorEvento(eventId, operation) {
  const previous =
    eventLocks.get(eventId) || Promise.resolve();

  const current = previous
    .catch(() => {})
    .then(operation);

  eventLocks.set(eventId, current);

  try {
    return await current;
  } finally {
    if (eventLocks.get(eventId) === current) {
      eventLocks.delete(eventId);
    }
  }
}

export async function listarInscripciones() {
  const entries = await leerInscripciones();

  return entries.map(toPublic);
}

export async function crearInscripcion(body) {
  const firstName = clean(body?.firstName);
  const lastName = clean(body?.lastName);
  const email = clean(body?.email);
  const document = clean(body?.document);
  const gender = clean(body?.gender);
  const category = clean(body?.category);

  const event = await obtenerEvento(
    clean(body?.event)
  );

  if (!event) {
    throw new ServiceError(
      404,
      'No encontramos el evento seleccionado.'
    );
  }

  if (event.status !== 'Próximamente') {
    throw new ServiceError(
      409,
      'El evento no admite inscripciones.'
    );
  }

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

  if (
    email.length > 120 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    throw new ServiceError(
      400,
      'Ingresa un correo electrónico válido.'
    );
  }

  if (!/^\d{8}$/.test(document)) {
    throw new ServiceError(
      400,
      'El DNI debe contener exactamente 8 dígitos.'
    );
  }

  if (
    !['F', 'M'].includes(gender) ||
    !categories.has(category)
  ) {
    throw new ServiceError(
      400,
      'Verifica el sexo y la categoría seleccionados.'
    );
  }

  if (body?.accept !== true) {
    throw new ServiceError(
      400,
      'Confirma que estás usando datos ficticios.'
    );
  }

  const fingerprint = createHash('sha256')
    .update(event.id + ':' + document)
    .digest('hex');

  return ejecutarPorEvento(event.id, async () => {
    const duplicate =
      await buscarPorFingerprint(fingerprint);

    if (duplicate) {
      throw new ServiceError(
        409,
        'Este DNI de prueba ya está registrado en el evento.'
      );
    }

    const inscritos =
      await contarInscripcionesPorEvento(event.id);

    if (inscritos >= event.capacity) {
      throw new ServiceError(
        409,
        'Se agotaron los cupos de demostración para este evento.'
      );
    }

    const entry = {
      id: 'CR-' + randomUUID().toUpperCase(),
      event: event.id,
      firstName,
      lastName,
      category,
      createdAt: new Date().toISOString(),
      fingerprint,
    };

    try {
      await guardarInscripcion(entry);
    } catch (error) {
      if (error.code === 11000) {
        throw new ServiceError(
          409,
          'Ya existe una inscripción con estos datos.'
        );
      }

      throw error;
    }

    return toPublic(entry);
  });
}

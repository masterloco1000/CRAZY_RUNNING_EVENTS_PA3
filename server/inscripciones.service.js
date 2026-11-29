import { createHash, randomUUID } from 'node:crypto';
import { events } from '../src/data/events.js';
import {
  guardarInscripcion,
  leerInscripciones,
} from './inscripciones.repository.js';

const categories = new Set(['Libre', 'Máster', 'Supermáster']);
const clean = value => typeof value === 'string' ? value.trim() : '';

export class ServiceError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function toPublic({ id, event, firstName, lastName, category, createdAt }) {
  return { id, event, firstName, lastName, category, createdAt };
}

export function listarInscripciones() {
  return leerInscripciones().map(toPublic);
}

export function crearInscripcion(body) {
  const firstName = clean(body?.firstName);
  const lastName = clean(body?.lastName);
  const email = clean(body?.email);
  const document = clean(body?.document);
  const gender = clean(body?.gender);
  const category = clean(body?.category);
  const event = events.find(item => item.id === clean(body?.event));

  if (!event) {
    throw new ServiceError(404, 'No encontramos el evento seleccionado.');
  }

  if (event.status !== 'Próximamente') {
    throw new ServiceError(409, 'El evento no admite inscripciones.');
  }

  if (
    firstName.length < 2 || firstName.length > 60 ||
    lastName.length < 2 || lastName.length > 60
  ) {
    throw new ServiceError(400, 'Ingresa nombres y apellidos de 2 a 60 caracteres.');
  }

  if (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new ServiceError(400, 'Ingresa un correo electrónico válido.');
  }

  if (!/^\d{8}$/.test(document)) {
    throw new ServiceError(400, 'El DNI debe contener exactamente 8 dígitos.');
  }

  if (!['F', 'M'].includes(gender) || !categories.has(category)) {
    throw new ServiceError(400, 'Verifica el sexo y la categoría seleccionados.');
  }

  if (body?.accept !== true) {
    throw new ServiceError(400, 'Confirma que estás usando datos ficticios.');
  }

  const entries = leerInscripciones();
  const fingerprint = createHash('sha256')
    .update(event.id + ':' + document)
    .digest('hex');

  if (entries.some(item => item.fingerprint === fingerprint)) {
    throw new ServiceError(409, 'Este DNI de prueba ya está registrado en el evento.');
  }

  if (entries.filter(item => item.event === event.id).length >= event.capacity) {
    throw new ServiceError(409, 'Se agotaron los cupos de demostración para este evento.');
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

  guardarInscripcion(entry, entries);
  return toPublic(entry);
}
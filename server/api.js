import express from 'express';
import { events } from '../src/data/events.js';
import {
  crearInscripcion,
  listarInscripciones,
  ServiceError,
} from './inscripciones.service.js';
import { listarResultados } from './resultados.service.js';

const api = express();

api.disable('x-powered-by');
api.use(express.json({ limit: '8kb' }));

api.get('/eventos', (_req, res) => {
  res.json(events);
});

api.get('/resultados', (_req, res) => {
  res.json(listarResultados());
});

api.get('/inscripciones', (_req, res) => {
  res.set('Cache-Control', 'no-store').json(listarInscripciones());
});

api.post('/inscripciones', (req, res) => {
  res.status(201).json(crearInscripcion(req.body));
});

api.use((error, _req, res, next) => {
  if (res.headersSent) return next(error);

  if (error instanceof ServiceError) {
    return res.status(error.status).json({ message: error.message });
  }

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'El cuerpo de la solicitud no es JSON válido.' });
  }

  if (error.type === 'entity.too.large') {
    return res.status(413).json({ message: 'La solicitud supera el tamaño permitido.' });
  }

  console.error('Error en la API:', error);
  return res.status(500).json({ message: 'No pudimos completar la operación.' });
});

export default api;
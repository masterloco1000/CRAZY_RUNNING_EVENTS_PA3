import express from 'express';
import { listarInscripcionesPaginadas } from './inscripciones.paginacion.service.js';

import {
  listarEventos,
} from './eventos.service.js';

import {
  crearInscripcion,
  listarInscripciones,
  ServiceError,
} from './inscripciones.service.js';

import {
  obtenerInscripcion,
  actualizarInscripcion,
  eliminarInscripcion,
} from './inscripciones.admin.service.js';

import {
  listarResultados,
} from './resultados.service.js';

const api = express();

api.disable('x-powered-by');

api.use(express.json({
  limit: '8kb',
}));

// CONSULTAR EVENTOS

api.get('/eventos', async (_req, res) => {
  const eventos = await listarEventos();

  res.json(eventos);
});

// CONSULTAR RESULTADOS

api.get('/resultados', async (_req, res) => {
  const resultados = await listarResultados();

  res.json(resultados);
});

// READ: LISTAR INSCRIPCIONES

api.get('/inscripciones', async (_req, res) => {
  const inscripciones =
    await listarInscripciones();

  res
    .set('Cache-Control', 'no-store')
    .json(inscripciones);
});

// READ: CONSULTAR UNA INSCRIPCION


api.get('/inscripciones/paginadas', async (req, res) => {
  const result = await listarInscripcionesPaginadas(
    req.query
  );

  res
    .set('Cache-Control', 'no-store')
    .status(200)
    .json(result);
});

api.get('/inscripciones/:id', async (req, res) => {
  const inscripcion =
    await obtenerInscripcion(req.params.id);

  res
    .set('Cache-Control', 'no-store')
    .json(inscripcion);
});

// CREATE: REGISTRAR PARTICIPANTE

api.post('/inscripciones', async (req, res) => {
  const inscripcion =
    await crearInscripcion(req.body);

  res.status(201).json(inscripcion);
});

// UPDATE: ACTUALIZAR PARTICIPANTE

api.put('/inscripciones/:id', async (req, res) => {
  const inscripcion =
    await actualizarInscripcion(
      req.params.id,
      req.body
    );

  res
    .set('Cache-Control', 'no-store')
    .status(200)
    .json(inscripcion);
});

// DELETE: ELIMINAR PARTICIPANTE

api.delete('/inscripciones/:id', async (req, res) => {
  const resultado =
    await eliminarInscripcion(req.params.id);

  res
    .set('Cache-Control', 'no-store')
    .status(200)
    .json(resultado);
});

// CONTROL DE ERRORES

api.use((error, _req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error instanceof ServiceError) {
    return res
      .status(error.status)
      .json({
        message: error.message,
      });
  }

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({
      message: 'El cuerpo de la solicitud no es JSON válido.',
    });
  }

  if (error.type === 'entity.too.large') {
    return res.status(413).json({
      message: 'La solicitud supera el tamaño permitido.',
    });
  }

  console.error('Error en la API:', error);

  return res.status(500).json({
    message: 'No pudimos completar la operación.',
  });
});

export default api;

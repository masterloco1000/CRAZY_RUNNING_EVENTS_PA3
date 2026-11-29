# CRAZY RUNNING EVENTS - PA3

## Universidad Continental

Asignatura: Programacion Web
Estudiante: Luis Elias Ortega Ponce
Producto Academico N. 3
Unidad 3 - Consolidado 2
Modalidad individual
2026

## Descripcion

Aplicacion web academica para la gestion de eventos
deportivos, inscripciones y resultados.

Desarrollada con React, Node.js, Express, Vite,
MongoDB, Docker y GitHub Codespaces.

## Funcionalidades

- Catalogo de eventos deportivos.
- Registro de participantes.
- Consulta de participantes.
- Actualizacion de participantes.
- Eliminacion de participantes.
- Validacion de inscripciones duplicadas.
- Busqueda por nombre y codigo.
- Filtros por evento y categoria.
- Paginacion desde MongoDB.
- Consulta de resultados deportivos.

## Experimento de optimizacion

- 60000 inscripciones sinteticas.
- 40000 resultados sinteticos.
- 100000 documentos experimentales.
- 7 consultas evaluadas.
- 5 repeticiones medidas por consulta.
- 11 indices secundarios implementados.

## Resultados originales

| Consulta | Antes (ms) | Despues (ms) | Mejora |
|---|---:|---:|---:|
| Q01 | 34.560 | 1.318 | 96.186% |
| Q02 | 65.686 | 34.093 | 48.097% |
| Q03 | 49.201 | 1.742 | 96.459% |
| Q04 | 19.035 | 0.977 | 94.867% |
| Q05 | 30.611 | 2.204 | 92.800% |
| Q06 | 19.578 | 4.632 | 76.341% |
| Q07 | 551.256 | 1.840 | 99.666% |

Suma de medianas iniciales: 769.927 ms.
Suma de medianas optimizadas: 46.806 ms.
Reduccion acumulada: 93.921%.

Consultas equivalentes: 7/7.
Pruebas CRUD: 13/13.
Pruebas de paginacion: 10/10.
Total de pruebas correctas: 23/23.

Los tiempos corresponden al laboratorio experimental,
no a la latencia global de la aplicacion.

## Instalacion

Ejecutar en GitHub Codespaces:

    npm ci

Si MongoDB ya existe:

    docker start mongodb-pa3

Si MongoDB no existe, crear el contenedor:

    docker run -d --name mongodb-pa3 --restart unless-stopped -p 127.0.0.1:27017:27017 -v mongodb_pa3_data:/data/db mongodb/mongodb-community-server:8.0-ubi8

Inicializar los datos:

    node server/seed.js

Iniciar la aplicacion:

    npm run dev

Abrir el puerto privado 5173 de Codespaces.

## Pruebas automatizadas

Con Vite activo, utilizar otra terminal:

    node tests/crud.test.js
    node tests/paginacion.test.js
    npm run build

## Reproduccion experimental

La secuencia siguiente debe ejecutarse solamente en
un entorno experimental nuevo, sin indices secundarios
y sin sobrescribir las evidencias originales:

    node server/seed.benchmark.js
    node server/benchmark.js antes
    node server/optimize.js
    node server/benchmark.js despues
    node server/comparar.js

No repetir la fase antes sobre las colecciones
que ya fueron optimizadas.

## Evidencias

Los archivos de texto originales del benchmark
respaldan los resultados del informe academico.

La carpeta evidencias/segunda_ejecucion contiene
los archivos actualizados durante una segunda
ejecucion de las consultas optimizadas.

## Seguridad y alcance

Proyecto exclusivamente academico con datos ficticios.

El modulo administrativo no cuenta con autenticacion
propia. Mantener el repositorio y los puertos privados.

No realiza pagos, inscripciones oficiales ni
cronometraje deportivo real.

## Autor

Luis Elias Ortega Ponce
Universidad Continental - 2026

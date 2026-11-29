# CRAZY RUNNING EVENTS — PA2

Plataforma web académica para consultar carreras, registrar participantes de prueba y visualizar clasificaciones de demostración.

| Dato | Información |
| --- | --- |
| Universidad | Universidad Continental |
| Asignatura | Programación Web |
| Entrega | Producto Académico N.° 2 — Evaluación Parcial |
| Estudiante | Luis Elias Ortega Ponce |
| Modalidad | Individual |

[Equipo de trabajo en StackBlitz: CRAZY RUNNING EVENTS — PA2](https://stackblitz.com/edit/vitejs-vite-nbcranko)

## Qué cambió desde el PA1

El PA1 utilizaba datos de ejemplo en React y guardaba las inscripciones en el navegador. En el PA2, React consulta el catálogo, los participantes y las clasificaciones mediante una API REST. El servidor valida las inscripciones, comprueba el cupo del evento, rechaza duplicados y guarda los registros de demostración en un archivo JSON temporal.

## Cómo ejecutar el proyecto

### En StackBlitz

1. Abre el enlace del editor y espera a que cargue la vista previa.
2. Si la aplicación no se inicia automáticamente, ejecuta estos comandos en la terminal:

   ```bash
   npm install
   npm run dev
   ```

3. Abre la vista previa de Vite. Si necesitas ver todas las columnas de las tablas, abre la vista previa en una pestaña aparte.

### Compilación

Para verificar que el frontend compila, ejecuta:

```bash
npm run build
```

La carpeta `dist` contiene los archivos compilados del frontend. Para demostrar la aplicación con la API, usa `npm run dev`. Abrir `dist/index.html` por sí solo no inicia el servidor.

## Arquitectura

```text
Interfaz React → petición HTTP → rutas de Express → capa de servicio
                                                         ↓
                                          datos de ejemplo o repositorio JSON
```

| Archivo | Responsabilidad |
| --- | --- |
| `src/App.jsx` | Gestiona la navegación, los formularios, los filtros y las peticiones `fetch` a la API. |
| `src/components/EventCard.jsx` | Presenta las tarjetas reutilizables del catálogo. |
| `src/data/events.js` | Contiene los datos de demostración de eventos y resultados. |
| `server/api.js` | Define las rutas HTTP y convierte los errores de la aplicación en respuestas JSON. |
| `server/inscripciones.service.js` | Valida datos, comprueba evento, cupo y duplicados, y define qué campos devuelve la API. |
| `server/inscripciones.repository.js` | Lee y escribe las inscripciones en un archivo JSON temporal del servidor. |
| `server/resultados.service.js` | Ordena los tiempos y calcula los puestos de forma independiente para cada carrera. |
| `vite.config.js` | Integra Express bajo `/api` en Vite para servir la interfaz y la API desde el mismo origen. |

## Rutas de la API

| Método | Ruta | Función |
| --- | --- | --- |
| `GET` | `/api/eventos` | Devuelve el catálogo de seis carreras de demostración. |
| `POST` | `/api/inscripciones` | Valida y crea una inscripción ficticia. Devuelve `201` si se registra correctamente. |
| `GET` | `/api/inscripciones` | Devuelve los registros de demostración sin mostrar correo ni DNI. |
| `GET` | `/api/resultados` | Devuelve ocho resultados ficticios con el puesto calculado por carrera. |

## Guion de demostración

1. **Eventos.** Abre el catálogo, busca `Ilo` y revisa la ficha de ILO CORRE.
2. **Inscripciones.** Registra a una persona ficticia en DESAFÍO MISTI. Comprueba que aparece un código `CR-…`.
3. **Participantes.** Busca el mismo código en el listado y comprueba que no se muestran el DNI ni el correo.
4. **Duplicados.** Repite la inscripción con el mismo DNI de prueba y el mismo evento. La API debe rechazarla sin crear otro registro.
5. **Persistencia.** Detén Vite y vuelve a ejecutar `npm run dev` sin cerrar la sesión de StackBlitz. Comprueba que el registro original sigue apareciendo una sola vez.
6. **Resultados.** Abre la clasificación, selecciona ILO CORRE y busca el dorsal `0101`. Debe quedar una sola fila, con María Quispe en el puesto `03`. El filtro no modifica el puesto calculado por el servidor.

## Alcance y limitaciones

El proyecto es una demostración académica. Usa únicamente nombres, correos y documentos ficticios. Las inscripciones pueden conservarse al reiniciar Vite dentro de la misma sesión, pero no se garantiza que se mantengan si StackBlitz crea una sesión nueva. El formulario de contacto solo valida datos en el navegador. No hay pagos, envío de correos ni conexión con el cronometraje real de CRAZY RUNNING.
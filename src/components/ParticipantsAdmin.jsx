import React, { useEffect, useState } from 'react';

import {
  ArrowUpRight,
  ArrowLeft,
  ArrowRight,
  Search,
  ChevronDown,
  Pencil,
  Trash2,
  CheckCircle2,
  X,
  Save,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';

const categories = [
  'Libre',
  'Máster',
  'Supermáster',
];

const PAGE_SIZE = 50;

const initialData = {
  items: [],
  total: 0,
  page: 1,
  pageSize: PAGE_SIZE,
  totalPages: 1,
  hasNext: false,
  hasPrevious: false,
};

const buttonRow = {
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: '10px',
};

export default function ParticipantsAdmin({
  events,
  onNew,
  requestJson,
}) {
  const [search, setSearch] = useState('');
  const [eventFilter, setEventFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);

  const [data, setData] = useState(initialData);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    setLoading(true);
    setLoadError('');

    const timeout = setTimeout(async () => {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(PAGE_SIZE),
        event: eventFilter,
        category: categoryFilter,
        search,
      });

      try {
        const result = await requestJson(
          '/api/inscripciones/paginadas?' + params,
          { signal: controller.signal }
        );

        if (
          !Array.isArray(result.items) ||
          !Number.isInteger(result.total) ||
          !Number.isInteger(result.page)
        ) {
          throw new Error(
            'Respuesta de paginacion no valida.'
          );
        }

        if (controller.signal.aborted) return;

        setData(result);

        if (result.page !== page) {
          setPage(result.page);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setLoadError(
            err.message ||
            'No pudimos consultar los participantes.'
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 250);

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [
    page,
    search,
    eventFilter,
    categoryFilter,
    refresh,
    requestJson,
  ]);

  function eventName(id) {
    return events.find(
      event => event.id === id
    )?.name || id;
  }

  function reload() {
    setRefresh(value => value + 1);
  }

  function clearMessages() {
    setError('');
    setNotice('');
  }

  function clearFilters() {
    setSearch('');
    setEventFilter('all');
    setCategoryFilter('all');
    setPage(1);
  }

  function startEdit(entry) {
    if (busy || loading) return;

    clearMessages();
    setDeleting(null);

    setEditing({
      id: entry.id,
      event: entry.event,
      firstName: entry.firstName,
      lastName: entry.lastName,
      category: entry.category,
    });
  }

  function changeField(field, value) {
    setEditing(old => ({
      ...old,
      [field]: value,
    }));
  }

  async function saveEdit(event) {
    event.preventDefault();

    if (!editing || busy) return;

    clearMessages();

    const firstName = editing.firstName.trim();
    const lastName = editing.lastName.trim();

    if (
      firstName.length < 2 ||
      firstName.length > 60 ||
      lastName.length < 2 ||
      lastName.length > 60
    ) {
      setError(
        'Ingresa nombres y apellidos de 2 a 60 caracteres.'
      );
      return;
    }

    if (!categories.includes(editing.category)) {
      setError('Selecciona una categoria valida.');
      return;
    }

    setBusy(true);

    try {
      await requestJson(
        '/api/inscripciones/' +
        encodeURIComponent(editing.id),
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            firstName,
            lastName,
            category: editing.category,
          }),
        }
      );

      setEditing(null);

      setNotice(
        'Participante actualizado correctamente.'
      );

      reload();
    } catch (err) {
      setError(
        err.message ||
        'No pudimos actualizar al participante.'
      );
    } finally {
      setBusy(false);
    }
  }

  function startDelete(entry) {
    if (busy || loading) return;

    clearMessages();
    setEditing(null);
    setDeleting(entry);
  }

  async function confirmDelete() {
    if (!deleting || busy) return;

    clearMessages();
    setBusy(true);

    try {
      await requestJson(
        '/api/inscripciones/' +
        encodeURIComponent(deleting.id),
        {
          method: 'DELETE',
        }
      );

      setDeleting(null);

      setNotice(
        'Participante eliminado correctamente.'
      );

      reload();
    } catch (err) {
      setError(
        err.message ||
        'No pudimos eliminar al participante.'
      );
    } finally {
      setBusy(false);
    }
  }

  const firstRow = data.total === 0
    ? 0
    : (data.page - 1) * data.pageSize + 1;

  const lastRow = Math.min(
    data.page * data.pageSize,
    data.total
  );

  return (
    <>
      <div className="data-panel">
        <div className="panel-head">
          <div>
            <h2>Registros de demostración</h2>

            {!loading && !loadError && (
              <p>
                {data.total} registro(s) coincidentes
              </p>
            )}
          </div>

          <button
            type="button"
            className="btn btn-outline btn-small"
            onClick={onNew}
            disabled={busy}
          >
            Nuevo registro
            <ArrowUpRight size={15} />
          </button>
        </div>

        {notice && (
          <div
            className="form-success"
            role="status"
            style={{ margin: '20px' }}
          >
            <CheckCircle2 size={20} />
            {notice}
          </div>
        )}

        <div className="filters filters-inside">
          <label className="search-field">
            <Search size={18} />

            <input
              value={search}
              maxLength={100}
              placeholder="Buscar nombre o código..."
              aria-label="Buscar participantes"
              onChange={e => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </label>

          <label className="select-field">
            <select
              value={eventFilter}
              aria-label="Filtrar por evento"
              onChange={e => {
                setEventFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">
                Todos los eventos
              </option>

              {events.map(event => (
                <option key={event.id} value={event.id}>
                  {event.name}
                </option>
              ))}
            </select>

            <ChevronDown size={15} />
          </label>

          <label className="select-field">
            <select
              value={categoryFilter}
              aria-label="Filtrar por categoría"
              onChange={e => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">
                Todas las categorías
              </option>

              {categories.map(category => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>

            <ChevronDown size={15} />
          </label>
        </div>

        <div
          style={{
            ...buttonRow,
            padding: '0 20px 20px',
            justifyContent: 'space-between',
          }}
        >
          <p className="results-count">
            Consulta paginada desde MongoDB
          </p>

          <div style={buttonRow}>
            <button
              type="button"
              className="btn btn-outline btn-small"
              onClick={clearFilters}
              disabled={busy}
            >
              Limpiar filtros
            </button>

            <button
              type="button"
              className="btn btn-outline btn-small"
              onClick={reload}
              disabled={busy || loading}
            >
              <RefreshCw size={15} />
              Actualizar
            </button>
          </div>
        </div>

        {loading && (
          <p className="empty-inline" role="status">
            Consultando participantes…
          </p>
        )}

        {!loading && loadError && (
          <div className="empty-inline">
            <p role="alert">{loadError}</p>

            <button
              type="button"
              className="btn btn-outline"
              onClick={reload}
            >
              Reintentar
            </button>
          </div>
        )}

        {!loading && !loadError && (
          <>
            {data.items.length > 0 ? (
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Código</th>
                      <th scope="col">Participante</th>
                      <th scope="col">Evento</th>
                      <th scope="col">Categoría</th>
                      <th scope="col">Acciones</th>
                    </tr>
                  </thead>

                  <tbody>
                    {data.items.map(entry => (
                      <tr key={entry.id}>
                        <td style={{
                          fontSize: '12px',
                          overflowWrap: 'anywhere',
                        }}>
                          {entry.id}
                        </td>

                        <td className="td-strong">
                          {entry.firstName} {entry.lastName}
                        </td>

                        <td>{eventName(entry.event)}</td>
                        <td>{entry.category}</td>

                        <td>
                          <div style={buttonRow}>
                            <button
                              type="button"
                              className="btn btn-outline btn-small"
                              onClick={() => startEdit(entry)}
                              disabled={busy}
                              aria-label={
                                `Editar ${entry.firstName} ${entry.lastName}`
                              }
                            >
                              <Pencil size={15} />
                              Editar
                            </button>

                            <button
                              type="button"
                              className="btn btn-outline btn-small"
                              style={{
                                color: '#ff8585',
                                borderColor: '#a84444',
                              }}
                              onClick={() => startDelete(entry)}
                              disabled={busy}
                              aria-label={
                                `Eliminar ${entry.firstName} ${entry.lastName}`
                              }
                            >
                              <Trash2 size={15} />
                              Eliminar
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="empty-inline">
                No encontramos participantes.
              </p>
            )}

            <div
              style={{
                ...buttonRow,
                padding: '20px',
                justifyContent: 'space-between',
              }}
            >
              <p className="results-count">
                Mostrando {firstRow}–{lastRow} de {data.total}
              </p>

              <div style={buttonRow}>
                <button
                  type="button"
                  className="btn btn-outline btn-small"
                  disabled={!data.hasPrevious || busy}
                  onClick={() => setPage(data.page - 1)}
                >
                  <ArrowLeft size={15} />
                  Anterior
                </button>

                <span>
                  Página {data.page} de {data.totalPages}
                </span>

                <button
                  type="button"
                  className="btn btn-outline btn-small"
                  disabled={!data.hasNext || busy}
                  onClick={() => setPage(data.page + 1)}
                >
                  Siguiente
                  <ArrowRight size={15} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {error && (
        <div
          className="form-error"
          role="alert"
          style={{ marginTop: '20px' }}
        >
          {error}
        </div>
      )}

      {editing && (
        <form
          className="form-card"
          style={{ marginTop: '24px' }}
          onSubmit={saveEdit}
          aria-busy={busy}
        >
          <span className="eyebrow lime">
            ACTUALIZAR INSCRIPCIÓN
          </span>

          <h2>Editar participante</h2>
          <p>Código: {editing.id}</p>

          <div className="form-row">
            <label className="field">
              Nombres

              <input
                value={editing.firstName}
                minLength={2}
                maxLength={60}
                required
                disabled={busy}
                onChange={e =>
                  changeField('firstName', e.target.value)
                }
              />
            </label>

            <label className="field">
              Apellidos

              <input
                value={editing.lastName}
                minLength={2}
                maxLength={60}
                required
                disabled={busy}
                onChange={e =>
                  changeField('lastName', e.target.value)
                }
              />
            </label>
          </div>

          <div className="form-row">
            <label className="field">
              Categoría

              <select
                value={editing.category}
                disabled={busy}
                onChange={e =>
                  changeField('category', e.target.value)
                }
              >
                {categories.map(category => (
                  <option key={category}>
                    {category}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              Evento

              <input
                value={eventName(editing.event)}
                readOnly
              />
            </label>
          </div>

          <div style={buttonRow}>
            <button
              type="submit"
              className="btn btn-lime"
              disabled={busy}
            >
              <Save size={18} />
              {busy ? 'Guardando…' : 'Guardar cambios'}
            </button>

            <button
              type="button"
              className="btn btn-outline"
              disabled={busy}
              onClick={() => {
                setEditing(null);
                clearMessages();
              }}
            >
              <X size={18} />
              Cancelar
            </button>
          </div>
        </form>
      )}

      {deleting && (
        <div
          className="form-card"
          style={{ marginTop: '24px' }}
          aria-busy={busy}
        >
          <span
            className="eyebrow"
            style={{ color: '#ff8585' }}
          >
            CONFIRMAR ELIMINACIÓN
          </span>

          <h2>¿Eliminar participante?</h2>

          <p>
            Se eliminará definitivamente la inscripción de
            {' '}
            <strong>
              {deleting.firstName} {deleting.lastName}
            </strong>
            {' '}del evento {eventName(deleting.event)}.
          </p>

          <p>Esta operación no se puede deshacer.</p>

          <div style={buttonRow}>
            <button
              type="button"
              className="btn"
              style={{
                background: '#b42318',
                color: '#ffffff',
              }}
              disabled={busy}
              onClick={confirmDelete}
            >
              <Trash2 size={18} />

              {busy
                ? 'Eliminando…'
                : 'Confirmar eliminación'}
            </button>

            <button
              type="button"
              className="btn btn-outline"
              disabled={busy}
              onClick={() => {
                setDeleting(null);
                clearMessages();
              }}
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      <div className="notice after-panel">
        <ShieldCheck size={18} />

        <p>
          Módulo académico de demostración.
          Las consultas recuperan hasta 50 registros por página.
          Utiliza exclusivamente datos ficticios.
        </p>
      </div>
    </>
  );
}

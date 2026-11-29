import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity, ArrowLeft, ArrowRight, ArrowUpRight, CalendarDays, CheckCircle2,
  ChevronDown, Flag, Footprints, MapPin, Menu, Search, ShieldCheck,
  SlidersHorizontal, Timer, Users, X,
} from 'lucide-react';
import EventCard from './components/EventCard.jsx';
import { formatDate } from './data/events.js';

async function requestJson(url, options) {
  const response = await fetch(url, options);
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('La API no está disponible. Inténtalo nuevamente.');
  }
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.message || 'No se pudo completar la solicitud.');
  }
  return data;
}

const emptyForm = {
  firstName: '', lastName: '', email: '', document: '',
  gender: '', category: 'Libre', accept: false,
};

function App() {
  const [catalog, setCatalog] = useState({ status: 'loading', events: [] });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadEvents() {
      try {
        const events = await requestJson('/api/eventos', { signal: controller.signal });
        if (!Array.isArray(events)) throw new Error('Catálogo inválido.');
        if (!controller.signal.aborted) setCatalog({ status: 'ready', events });
      } catch {
        if (!controller.signal.aborted) setCatalog({ status: 'error', events: [] });
      }
    }

    loadEvents();
    return () => controller.abort();
  }, [attempt]);

  function retry() {
    setCatalog({ status: 'loading', events: [] });
    setAttempt(value => value + 1);
  }

  if (catalog.status === 'loading') {
    return (
      <main id="main-content" className="section container page-section" aria-busy="true">
        <p role="status">Cargando eventos…</p>
      </main>
    );
  }

  if (catalog.status === 'error' || catalog.events.length === 0) {
    return (
      <main id="main-content" className="section container page-section">
        {catalog.status === 'error'
          ? <p role="alert">No pudimos cargar los eventos. Inténtalo nuevamente.</p>
          : <p role="status">Por el momento no hay eventos disponibles.</p>}
        <button type="button" className="btn btn-lime" onClick={retry}>Reintentar</button>
      </main>
    );
  }

  return <AppContent events={catalog.events} />;
}

function AppContent({ events }) {
  const [page, setPage] = useState('home');
  const [selected, setSelected] = useState(events[0].id);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [search, setSearch] = useState('');
  const [dist, setDist] = useState('Todas');
  const [registrationList, setRegistrationList] = useState({ status: 'loading', items: [] });
  const [refresh, setRefresh] = useState(0);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState(null);
  const [results, setResults] = useState({ status: 'loading', items: [] });
  const [resultsRetry, setResultsRetry] = useState(0);
  const [resultsEvent, setResultsEvent] = useState('all');
  const [resultsCategory, setResultsCategory] = useState('Todas');
  const [resultsSearch, setResultsSearch] = useState('');
  const [contact, setContact] = useState({ name: '', email: '', message: '' });
  const [contactNotice, setContactNotice] = useState('');

  useEffect(() => {
    if (page !== 'participants') return;
    const controller = new AbortController();
    setRegistrationList({ status: 'loading', items: [] });

    async function loadRegistrations() {
      try {
        const items = await requestJson('/api/inscripciones', { signal: controller.signal });
        if (!Array.isArray(items)) throw new Error('Respuesta inválida de la API.');
        if (!controller.signal.aborted) setRegistrationList({ status: 'ready', items });
      } catch {
        if (!controller.signal.aborted) setRegistrationList({ status: 'error', items: [] });
      }
    }

    loadRegistrations();
    return () => controller.abort();
  }, [page, refresh]);

  useEffect(() => {
    if (page !== 'results') return;
    const controller = new AbortController();
    setResults({ status: 'loading', items: [] });

    requestJson('/api/resultados', { signal: controller.signal })
      .then(items => {
        if (!Array.isArray(items)) throw new Error('Respuesta inválida de la API.');
        if (!controller.signal.aborted) setResults({ status: 'ready', items });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResults({ status: 'error', items: [] });
      });

    return () => controller.abort();
  }, [page, resultsRetry]);

  useEffect(() => {
    const names = {
      home: 'Inicio', events: 'Eventos', detail: 'Detalle', register: 'Inscripciones',
      participants: 'Participantes', results: 'Resultados', contact: 'Contacto',
    };
    document.title = `${names[page] || 'Inicio'} | CRAZY RUNNING EVENTS`;
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [page]);

  const upcoming = events.filter(event => event.status === 'Próximamente');
  const current = events.find(event => event.id === selected) || events[0];

  function go(target) {
    if (target === 'register' && !upcoming.some(event => event.id === selected)) {
      if (!upcoming.length) {
        setPage('events');
        setMobileMenu(false);
        return;
      }
      setSelected(upcoming[0].id);
    }
    setPage(target);
    setMobileMenu(false);
    setFormError('');
    setConfirmation(null);
  }

  function openEvent(id) {
    setSelected(id);
    go('detail');
  }

  const filtered = useMemo(() => events.filter(event =>
    (event.name + ' ' + event.location).toLowerCase().includes(search.toLowerCase()) &&
    (dist === 'Todas' || String(event.distance) === dist)
  ), [events, search, dist]);

  const filteredResults = useMemo(() => {
    const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const query = normalize(resultsSearch.trim());

    return results.items.filter(result =>
      (resultsEvent === 'all' || result.event === resultsEvent) &&
      (resultsCategory === 'Todas' || result.category === resultsCategory) &&
      (!query || normalize(result.name).includes(query) || result.bib.includes(query))
    );
  }, [results.items, resultsEvent, resultsCategory, resultsSearch]);

  async function submitRegistration(e) {
    e.preventDefault();
    if (submitting) return;
    setFormError('');
    setConfirmation(null);
    setSubmitting(true);

    try {
      const entry = await requestJson('/api/inscripciones', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, event: selected }),
      });
      setConfirmation(entry);
      setForm(emptyForm);
    } catch (error) {
      setFormError(error.message || 'No pudimos registrar la inscripción.');
    } finally {
      setSubmitting(false);
    }
  }

  function submitContact(e) {
    e.preventDefault();
    if (
      contact.name.trim().length < 2 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email) ||
      contact.message.trim().length < 10
    ) {
      setContactNotice('Revisa tus datos y escribe un mensaje de al menos 10 caracteres.');
      return;
    }
    setContactNotice('Formulario validado correctamente. Es una demostración: el mensaje no se envió a un servidor.');
    setContact({ name: '', email: '', message: '' });
  }

  const nav = [
    ['home', 'Inicio'], ['events', 'Eventos'], ['register', 'Inscripciones'],
    ['results', 'Resultados'], ['contact', 'Contacto'],
  ];

  return (
    <>
      <header className="site-header">
        <div className="container header-inner">
          <button className="brand" onClick={() => go('home')} aria-label="Ir al inicio">
            <span className="brand-logo"><Footprints size={22} strokeWidth={3} /></span>
            <span>CRAZY<span>RUNNING</span><small>EVENTS PLATFORM</small></span>
          </button>
          <nav className={`nav ${mobileMenu ? 'nav-open' : ''}`} aria-label="Navegación principal">
            {nav.map(([id, label]) => (
              <button key={id} onClick={() => go(id)} className={page === id || (page === 'detail' && id === 'events') ? 'active' : ''}>
                {label}
              </button>
            ))}
            <button className="nav-mobile-extra" onClick={() => go('participants')}>Participantes</button>
          </nav>
          <button className="header-cta" onClick={() => go('events')}>Explorar eventos <ArrowUpRight size={16} /></button>
          <button className="menu-toggle" onClick={() => setMobileMenu(value => !value)} aria-label={mobileMenu ? 'Cerrar menú' : 'Abrir menú'} aria-expanded={mobileMenu}>
            {mobileMenu ? <X /> : <Menu />}
          </button>
        </div>
      </header>

      <main id="main-content">
        {page === 'home' && (
          <>
            <section className="hero">
              <div className="container hero-grid">
                <div className="hero-copy">
                  <div className="pill"><span className="pulse" />UNA COMUNIDAD EN MOVIMIENTO</div>
                  <h1>NO EXISTEN<br />LOS <em>LÍMITES.</em><br /><span>SOLO METAS.</span></h1>
                  <p>Descubre experiencias que te impulsan a dar lo mejor. Eventos deportivos, nuevas rutas y la emoción de cruzar la meta.</p>
                  <div className="hero-actions">
                    <button className="btn btn-lime" onClick={() => go('events')}>Explorar carreras <ArrowUpRight size={18} /></button>
                    <button className="btn btn-outline" onClick={() => go('results')}>Ver resultados <ArrowRight size={18} /></button>
                  </div>
                  <div className="hero-numbers">
                    <div><strong>{String(events.length).padStart(2, '0')}</strong><span>Eventos demo</span></div>
                    <div><strong>{String(upcoming.length).padStart(2, '0')}</strong><span>Próximos eventos</span></div>
                    <div><strong>100%</strong><span>Pasión por correr</span></div>
                  </div>
                </div>
                <div className="hero-visual" aria-label="Composición gráfica de running">
                  <span className="visual-halo halo-a" /><span className="visual-halo halo-b" />
                  <div className="hero-vertical">ENDURANCE IS EVERYTHING / 2027</div>
                  <div className="hero-big">RUN</div>
                  <div className="runner-shape"><Footprints size={168} strokeWidth={1.1} /></div>
                  <div className="hero-card-float">
                    <Activity size={20} />
                    <div><strong>ENCUENTRA TU RETO</strong><span>Tu próxima meta comienza aquí.</span></div>
                  </div>
                </div>
              </div>
            </section>
            <div className="ticker">
              <div className="container ticker-content">
                <span>FUERZA</span><span>✳</span><span>DISCIPLINA</span><span>✳</span>
                <span>RESISTENCIA</span><span>✳</span><span>SUPERACIÓN</span><span>✳</span><span>COMUNIDAD</span>
              </div>
            </div>
            <section className="section container">
              <div className="section-heading">
                <div>
                  <span className="eyebrow lime">ELIGE TU PRÓXIMO DESAFÍO</span>
                  <h2>EVENTOS <i>DESTACADOS.</i></h2>
                  <p>Encuentra la carrera perfecta para tu próximo objetivo.</p>
                </div>
                <button className="text-link" onClick={() => go('events')}>Ver todos los eventos <ArrowUpRight size={20} /></button>
              </div>
              <div className="cards-grid">
                {upcoming.slice(0, 3).map(event => <EventCard key={event.id} event={event} onOpen={openEvent} />)}
              </div>
            </section>
            <section className="section why-section">
              <div className="container">
                <div className="section-heading">
                  <div><span className="eyebrow lime">LO QUE NOS MUEVE</span><h2>MÁS QUE <i>KILÓMETROS.</i></h2></div>
                </div>
                <div className="features-grid">
                  <div className="feature"><span><Flag /></span><h3>Experiencias únicas</h3><p>Eventos deportivos pensados para cada nivel, distancia y objetivo.</p></div>
                  <div className="feature"><span><Timer /></span><h3>Resultados claros</h3><p>Consulta clasificaciones de ejemplo en una interfaz sencilla e intuitiva.</p></div>
                  <div className="feature"><span><Users /></span><h3>Comunidad activa</h3><p>Comparte tu pasión y encuentra nuevas motivaciones en cada salida.</p></div>
                </div>
              </div>
            </section>
            <section className="container callout">
              <div>
                <span className="eyebrow">EL SIGUIENTE PASO ES TUYO</span>
                <h2>¿LISTO PARA <i>CORRER?</i></h2>
                <p>Encuentra un evento y comienza tu próxima aventura deportiva.</p>
              </div>
              <button className="btn btn-dark" onClick={() => go('events')}>Descubrir eventos <ArrowUpRight size={18} /></button>
            </section>
          </>
        )}

        {page === 'events' && (
          <section className="section container page-section">
            <PageTitle kicker="CALENDARIO DE CARRERAS" title="EXPLORA LOS EVENTOS." subtitle="Descubre tus próximos desafíos y filtra las carreras que más te interesan." />
            <div className="filters">
              <label className="search-field">
                <Search size={18} />
                <input placeholder="Buscar evento o ciudad..." value={search} onChange={e => setSearch(e.target.value)} aria-label="Buscar eventos" />
              </label>
              <label className="select-field">
                <SlidersHorizontal size={18} />
                <select value={dist} onChange={e => setDist(e.target.value)} aria-label="Filtrar por distancia">
                  <option>Todas</option><option value="5">5 km</option><option value="10">10 km</option>
                  <option value="15">15 km</option><option value="21">21 km</option>
                </select>
                <ChevronDown size={16} />
              </label>
            </div>
            <p className="results-count">{filtered.length} evento{filtered.length !== 1 ? 's' : ''} encontrado{filtered.length !== 1 ? 's' : ''}</p>
            {filtered.length ? (
              <div className="cards-grid">
                {filtered.map(event => <EventCard key={event.id} event={event} onOpen={openEvent} />)}
              </div>
            ) : (
              <EmptyState text="No encontramos eventos con esos filtros." action={() => { setSearch(''); setDist('Todas'); }} />
            )}
          </section>
        )}

        {page === 'detail' && (
          <section className="section container page-section">
            <button className="back" onClick={() => go('events')}><ArrowLeft size={17} /> Volver a eventos</button>
            <div className={`detail-art art-${current.gradient}`}>
              <div className="detail-orbit" />
              <span>CRAZY RUNNING / EVENTOS</span>
              <h1>{current.name}</h1><p>{current.subtitle}</p><strong>{current.distance}K</strong>
            </div>
            <div className="detail-layout">
              <div>
                <span className="eyebrow lime">ACERCA DE LA CARRERA</span>
                <h2>VIVE EL <i>DESAFÍO.</i></h2>
                <p>{current.description}</p>
                <div className="detail-info-grid">
                  <div><CalendarDays /><span>Fecha</span><strong>{formatDate(current.date)}</strong></div>
                  <div><MapPin /><span>Ubicación</span><strong>{current.location}</strong></div>
                  <div><Flag /><span>Distancia</span><strong>{current.distance} km</strong></div>
                  <div><Users /><span>Cupo de referencia</span><strong>{current.capacity} participantes</strong></div>
                </div>
                <div className="notice"><ShieldCheck size={19} /><p>Información para un proyecto universitario. Los eventos futuros son ficticios y los registros no constituyen inscripciones reales.</p></div>
              </div>
              <aside className="aside-card">
                <span className="eyebrow">TU PRÓXIMO RETO</span><h3>{current.name}</h3><p>{current.status}</p>
                <div className="aside-price">{current.price === 0 ? 'Gratuito' : `S/ ${current.price}`} <small>precio referencial</small></div>
                <button className="btn btn-lime" disabled={current.status === 'Finalizado'} onClick={() => go('register')}>
                  {current.status === 'Finalizado' ? 'Evento finalizado' : 'Inscripción de prueba'} <ArrowUpRight size={18} />
                </button>
              </aside>
            </div>
          </section>
        )}

        {page === 'register' && (
          <section className="section container page-section">
            <PageTitle kicker="FORMA PARTE DE LA EXPERIENCIA" title="INSCRIPCIONES." subtitle="Completa un registro de prueba en uno de los eventos próximos. No se cobra ni se realiza una inscripción real." />
            <div className="form-layout">
              <form className="form-card" onSubmit={submitRegistration} noValidate>
                <h2>Datos del participante</h2><p>Todos los campos indicados son obligatorios.</p>
                <div className="form-row">
                  <Field label="Nombres" value={form.firstName} onChange={value => setForm(old => ({ ...old, firstName: value }))} placeholder="Ej. Andrea" />
                  <Field label="Apellidos" value={form.lastName} onChange={value => setForm(old => ({ ...old, lastName: value }))} placeholder="Ej. Torres" />
                </div>
                <div className="form-row">
                  <Field label="Correo electrónico" type="email" value={form.email} onChange={value => setForm(old => ({ ...old, email: value }))} placeholder="correo@example.com" />
                  <Field label="DNI (8 dígitos)" value={form.document} onChange={value => setForm(old => ({ ...old, document: value.replace(/\D/g, '').slice(0, 8) }))} placeholder="00000042" />
                </div>
                <div className="form-row">
                  <label className="field">Sexo
                    <select value={form.gender} onChange={e => setForm(old => ({ ...old, gender: e.target.value }))} required>
                      <option value="">Seleccionar</option><option value="F">Femenino</option><option value="M">Masculino</option>
                    </select>
                  </label>
                  <label className="field">Categoría
                    <select value={form.category} onChange={e => setForm(old => ({ ...old, category: e.target.value }))}>
                      <option>Libre</option><option>Máster</option><option>Supermáster</option>
                    </select>
                  </label>
                </div>
                <label className="field">Evento
                  <select value={selected} onChange={e => setSelected(e.target.value)}>
                    {upcoming.map(event => <option key={event.id} value={event.id}>{event.name} — {event.distance}K</option>)}
                  </select>
                </label>
                <label className="checkbox-label">
                  <input type="checkbox" checked={form.accept} onChange={e => setForm(old => ({ ...old, accept: e.target.checked }))} />
                  <span>Confirmo que los datos son ficticios y se enviarán al servidor de demostración.</span>
                </label>
                {formError && <div className="form-error" role="alert">{formError}</div>}
                {confirmation && (
                  <div className="form-success" role="status">
                    <CheckCircle2 size={22} />
                    <div><strong>Registro de demostración creado</strong><br /><small>Código: {confirmation.id}</small></div>
                  </div>
                )}
                <button className="btn btn-lime" type="submit" disabled={submitting}>
                  {submitting ? 'Guardando…' : 'Crear registro de prueba'} <ArrowRight size={18} />
                </button>
              </form>
              <aside className="aside-card">
                <span className="eyebrow">REGISTRO ACADÉMICO</span><h3>¡SÚMATE AL RETO!</h3>
                <p>El servidor valida los datos, comprueba los cupos y rechaza documentos duplicados. Utiliza únicamente datos ficticios.</p>
                <div className="aside-benefits">
                  <span><CheckCircle2 size={17} /> Validación de campos</span>
                  <span><CheckCircle2 size={17} /> Comprobación de duplicados</span>
                  <span><CheckCircle2 size={17} /> Confirmación dinámica</span>
                </div>
                <button className="text-link" onClick={() => go('participants')}>Consultar participantes <ArrowUpRight size={18} /></button>
              </aside>
            </div>
          </section>
        )}

        {page === 'participants' && (
          <section className="section container page-section">
            <PageTitle kicker="REGISTROS DEL SERVIDOR" title="PARTICIPANTES." subtitle="Consulta los registros ficticios que devuelve la API. No son inscripciones oficiales." />
            <div className="data-panel">
              <div className="panel-head">
                <div>
                  <h2>Registros de demostración</h2>
                  {registrationList.status === 'ready' && <p>{registrationList.items.length} registro(s) en el servidor</p>}
                </div>
                <button className="btn btn-outline btn-small" onClick={() => go('register')}>Nuevo registro <ArrowUpRight size={15} /></button>
              </div>
              {registrationList.status === 'loading' && <p className="empty-inline" role="status">Cargando participantes…</p>}
              {registrationList.status === 'error' && (
                <div className="empty-inline">
                  <p role="alert">No pudimos consultar las inscripciones.</p>
                  <button type="button" className="btn btn-outline" onClick={() => setRefresh(value => value + 1)}>Reintentar</button>
                </div>
              )}
              {registrationList.status === 'ready' && (registrationList.items.length ? (
                <div className="table-scroll">
                  <table>
                    <thead><tr><th scope="col">Código</th><th scope="col">Participante</th><th scope="col">Evento</th><th scope="col">Categoría</th></tr></thead>
                    <tbody>
                      {registrationList.items.map(entry => (
                        <tr key={entry.id}>
                          <td>{entry.id}</td><td>{entry.firstName} {entry.lastName}</td>
                          <td>{events.find(event => event.id === entry.event)?.name || entry.event}</td>
                          <td>{entry.category}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="empty-inline">Todavía no hay registros. Puedes crear uno desde Inscripciones.</p>
              ))}
            </div>
          </section>
        )}

        {page === 'results' && (
          <section className="section container page-section">
            <PageTitle kicker="CADA SEGUNDO CUENTA" title="RESULTADOS." subtitle="Consulta las clasificaciones de demostración. Cada carrera tiene sus propios puestos." />
            <div className="data-panel" aria-busy={results.status === 'loading'}>
              <div className="panel-head">
                <div><h2>Clasificación por carrera</h2><p>Filtrar no cambia el puesto obtenido.</p></div>
                <span className="small-tag"><Timer size={16} /> CRONOMETRAJE DEMO</span>
              </div>
              {results.status === 'loading' && <p className="empty-inline" role="status">Cargando resultados…</p>}
              {results.status === 'error' && (
                <div className="empty-inline">
                  <p role="alert">No pudimos consultar los resultados.</p>
                  <button type="button" className="btn btn-outline" onClick={() => setResultsRetry(value => value + 1)}>Reintentar</button>
                </div>
              )}
              {results.status === 'ready' && (
                <>
                  <div className="filters filters-inside">
                    <label className="search-field">
                      <Search size={18} />
                      <input value={resultsSearch} onChange={e => setResultsSearch(e.target.value)} placeholder="Buscar nombre o dorsal" aria-label="Buscar resultados" />
                    </label>
                    <label className="select-field">
                      <select value={resultsEvent} onChange={e => setResultsEvent(e.target.value)} aria-label="Filtrar evento">
                        <option value="all">Todos los eventos</option>
                        {events.filter(event => event.status === 'Finalizado').map(event => (
                          <option key={event.id} value={event.id}>{event.name}</option>
                        ))}
                      </select>
                      <ChevronDown size={15} />
                    </label>
                    <label className="select-field">
                      <select value={resultsCategory} onChange={e => setResultsCategory(e.target.value)} aria-label="Filtrar categoría">
                        <option>Todas</option><option>Libre</option><option>Máster</option>
                      </select>
                      <ChevronDown size={15} />
                    </label>
                  </div>
                  {filteredResults.length ? (
                    <div className="table-scroll">
                      <table>
                        <thead><tr><th scope="col">Puesto</th><th scope="col">Dorsal</th><th scope="col">Atleta</th><th scope="col">Evento</th><th scope="col">Categoría</th><th scope="col">Tiempo</th></tr></thead>
                        <tbody>
                          {filteredResults.map(result => (
                            <tr key={result.id}>
                              <td><span className="rank">{String(result.position).padStart(2, '0')}</span></td>
                              <td>{result.bib}</td><td className="td-strong">{result.name}</td>
                              <td>{events.find(event => event.id === result.event)?.name || result.event}</td>
                              <td>{result.category}</td><td className="time-cell">{result.time}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="empty-inline" role="status">No hay resultados para esos filtros.</p>
                  )}
                </>
              )}
            </div>
            <div className="notice after-panel"><ShieldCheck size={18} /><p>Los nombres, dorsales y tiempos son ficticios y se usan con fines académicos.</p></div>
          </section>
        )}

        {page === 'contact' && (
          <section className="section container page-section">
            <PageTitle kicker="ESTAMOS PARA ESCUCHARTE" title="CONTACTO." subtitle="¿Tienes alguna consulta sobre la plataforma? Explora este formulario interactivo de demostración." />
            <div className="form-layout">
              <form className="form-card" onSubmit={submitContact} noValidate>
                <h2>Envíanos un mensaje</h2><p>Este formulario valida los datos localmente; no envía correos.</p>
                <Field label="Nombre completo" value={contact.name} onChange={value => setContact(old => ({ ...old, name: value }))} placeholder="Tu nombre" />
                <Field label="Correo electrónico" type="email" value={contact.email} onChange={value => setContact(old => ({ ...old, email: value }))} placeholder="correo@ejemplo.com" />
                <label className="field">Mensaje
                  <textarea rows="6" value={contact.message} onChange={e => setContact(old => ({ ...old, message: e.target.value }))} placeholder="Escribe tu consulta..." />
                </label>
                {contactNotice && <div className={contactNotice.startsWith('Formulario') ? 'form-success' : 'form-error'} role="status">{contactNotice}</div>}
                <button className="btn btn-lime" type="submit">Validar mensaje <ArrowRight size={18} /></button>
              </form>
              <aside className="aside-card">
                <span className="eyebrow">PROYECTO UNIVERSITARIO</span><h3>HABLEMOS DE RUNNING.</h3>
                <p>Una interfaz desarrollada como parte del Producto Académico 2 de Programación Web.</p>
                <div className="aside-benefits">
                  <span><Activity size={17} /> React + JavaScript</span>
                  <span><ShieldCheck size={17} /> HTML semántico</span>
                  <span><Footprints size={17} /> Diseño responsive</span>
                </div>
              </aside>
            </div>
          </section>
        )}
      </main>

      <footer className="footer">
        <div className="container">
          <div className="footer-top">
            <div>
              <button className="brand footer-brand" onClick={() => go('home')}>
                <span className="brand-logo"><Footprints size={22} /></span>
                <span>CRAZY<span>RUNNING</span><small>EVENTS PLATFORM</small></span>
              </button>
              <p>Una comunidad que transforma kilómetros en experiencias.</p>
            </div>
            <div>
              <h4>PLATAFORMA</h4>
              <button onClick={() => go('events')}>Eventos</button>
              <button onClick={() => go('register')}>Inscripciones</button>
              <button onClick={() => go('results')}>Resultados</button>
              <button onClick={() => go('participants')}>Participantes</button>
            </div>
            <div>
              <h4>INFORMACIÓN</h4>
              <button onClick={() => go('contact')}>Contacto</button>
              <span>Arequipa, Perú</span><span>Proyecto académico 2026</span>
            </div>
          </div>
          <div className="footer-bottom">
            <span>© 2026 CRAZY RUNNING EVENTS · Proyecto académico de demostración.</span>
            <span>Construido con React · HTML · CSS · JavaScript</span>
          </div>
        </div>
      </footer>
    </>
  );
}

function PageTitle({ kicker, title, subtitle }) {
  return (
    <div className="page-title">
      <span className="eyebrow lime">{kicker}</span><h1>{title}</h1><p>{subtitle}</p>
    </div>
  );
}

function Field({ label, value, onChange, placeholder, type = 'text' }) {
  return (
    <label className="field">
      {label}
      <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} required />
    </label>
  );
}

function EmptyState({ text, action }) {
  return (
    <div className="empty">
      <Search size={28} /><p>{text}</p>
      <button className="btn btn-lime" onClick={action}>Limpiar filtros</button>
    </div>
  );
}

export default App;
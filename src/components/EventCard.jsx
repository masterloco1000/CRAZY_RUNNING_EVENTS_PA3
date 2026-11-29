import React from 'react';
import {ArrowUpRight, CalendarDays, MapPin} from 'lucide-react';
import {formatDate} from '../data/events.js';
export default function EventCard({event,onOpen}){
 return <article className="event-card">
   <div className={`event-art art-${event.gradient}`}><span className="art-circle circle-one"/><span className="art-circle circle-two"/><div className="art-content"><span className="event-art-kicker">CRAZY RUNNING / EVENTS</span><strong>{event.name}</strong><small>{event.subtitle}</small></div><span className="distance-stamp">{event.distance}K</span></div>
   <div className="event-content"><div className="event-topline"><span className="eyebrow">{event.category} · {event.type}</span><span className={`status ${event.status==='Finalizado'?'muted':''}`}>{event.status}</span></div>
   <h3>{event.name}</h3><p className="meta"><CalendarDays size={16}/>{formatDate(event.date)}</p><p className="meta"><MapPin size={16}/>{event.location}</p>
   <button className="card-action" onClick={()=>onOpen(event.id)}>Ver detalles <ArrowUpRight size={17}/></button></div>
 </article>
}

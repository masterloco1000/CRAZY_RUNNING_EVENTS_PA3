// Datos ficticios de demostración. No representan inscripciones o carreras vigentes.
export const events = [
 {id:'always-run', name:'ALWAYS RUN', subtitle:'Desafía tus límites', location:'Yarabamba, Arequipa', date:'2026-09-27', distance:10, price:50, type:'Asfalto', category:'Ruta', capacity:300, gradient:'orange', status:'Finalizado', description:'Recorre las rutas de Yarabamba en una experiencia deportiva llena de energía.'},
 {id:'ilo-corre', name:'ILO CORRE', subtitle:'Corre junto al mar', location:'Ilo, Moquegua', date:'2026-10-10', distance:10, price:0, type:'Urbano', category:'Ruta', capacity:500, gradient:'blue', status:'Finalizado', description:'Una celebración del running frente al océano Pacífico.'},
 {id:'desafio-misti', name:'DESAFÍO MISTI', subtitle:'La ciudad a tus pies', location:'Arequipa, Arequipa', date:'2027-03-14', distance:15, price:65, type:'Mixto', category:'Trail', capacity:400, gradient:'purple', status:'Próximamente', description:'Vive el desafío de las alturas en un circuito diseñado para poner a prueba tu resistencia.'},
 {id:'sunset-5k', name:'SUNSET RUN', subtitle:'Corre al atardecer', location:'Cayma, Arequipa', date:'2027-02-20', distance:5, price:35, type:'Asfalto', category:'Ruta', capacity:250, gradient:'pink', status:'Próximamente', description:'Una carrera de cinco kilómetros para disfrutar con amigos y familia.'},
 {id:'valle-trail', name:'VALLE TRAIL', subtitle:'Explora nuevos caminos', location:'Characato, Arequipa', date:'2027-05-09', distance:21, price:90, type:'Sendero', category:'Trail', capacity:200, gradient:'green', status:'Próximamente', description:'Senderos, paisajes e inspiración para tus próximos kilómetros.'},
 {id:'city-night', name:'CITY NIGHT RUN', subtitle:'La ciudad nunca se detiene', location:'Cercado, Arequipa', date:'2027-06-12', distance:10, price:45, type:'Urbano', category:'Ruta', capacity:500, gradient:'teal', status:'Próximamente', description:'Vive el running nocturno con luces y música.'}
];
export const initialResults = [
 {id:1,event:'ilo-corre',bib:'0101',name:'María Quispe',category:'Libre',time:'00:39:42',gender:'F'},
 {id:2,event:'ilo-corre',bib:'0102',name:'Carlos Pérez',category:'Libre',time:'00:35:18',gender:'M'},
 {id:3,event:'ilo-corre',bib:'0103',name:'Andrea Torres',category:'Libre',time:'00:42:15',gender:'F'},
 {id:4,event:'ilo-corre',bib:'0104',name:'Luis Ramírez',category:'Máster',time:'00:37:57',gender:'M'},
 {id:5,event:'ilo-corre',bib:'0105',name:'Elena Flores',category:'Máster',time:'00:47:11',gender:'F'},
 {id:6,event:'always-run',bib:'0201',name:'Javier Medina',category:'Libre',time:'00:36:12',gender:'M'},
 {id:7,event:'always-run',bib:'0202',name:'Rosa Delgado',category:'Libre',time:'00:41:08',gender:'F'},
 {id:8,event:'always-run',bib:'0203',name:'Hugo Valdez',category:'Máster',time:'00:43:19',gender:'M'}
];
export const formatDate = iso => new Date(`${iso}T12:00:00`).toLocaleDateString('es-PE',{day:'numeric',month:'long',year:'numeric'});

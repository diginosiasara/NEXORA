import React, { useEffect, useMemo, useRef, useState } from "react";
import ecoUrl from "container:///mnt/data/src/assets/bef19355d3997c18-img-u7533135256634352879-1.png";
import mapaUrl from "container:///mnt/data/src/assets/0560d10eac389f54-img-u7533135256634352879-2.png";

type Mode = "inicio" | "wiki" | "cursos" | "juegos";
type WikiCat = "Plataforma" | "Contenido" | "Servicios" | "Interactividad" | "Ecosistema" | "Competencia Digital";

const nav = [
  { id: "inicio", label: "Inicio", emoji: "🏠" },
  { id: "bienvenida", label: "Bienvenida", emoji: "🎬" },
  { id: "ecosistema", label: "Ecosistema", emoji: "🌿" },
  { id: "competencia", label: "Competencia", emoji: "🎯" },
  { id: "evolucion", label: "Evolución", emoji: "🚀" },
  { id: "sistemas", label: "Sistemas", emoji: "🗺️" },
  { id: "quiz", label: "Quiz", emoji: "🧩" },
];
const modes: { id: Mode; label: string; emoji: string; desc: string }[] = [
  { id: "inicio", label: "INICIO", emoji: "🏠", desc: "El mapa del mundo" },
  { id: "wiki", label: "WIKI", emoji: "📖", desc: "24 fichas de colección" },
  { id: "cursos", label: "CURSOS", emoji: "🎓", desc: "4 mundos guiados" },
  { id: "juegos", label: "JUEGOS", emoji: "🎮", desc: "4 cabinas arcade" },
];
const temas = [
  { n: "01", emoji: "🗺️", title: "Planificar y gestionar cursos virtuales", text: "Diseña el camino antes de empezar: objetivos, personas, tiempos y recursos.", color: "#7C3AED" },
  { n: "02", emoji: "🧱", title: "Componentes fundamentales", text: "Plataforma, contenido, servicios e interacción: todo conectado.", color: "#171233" },
  { n: "03", emoji: "🪜", title: "Fases de implementación", text: "Del diagnóstico al seguimiento, paso a paso y sin improvisar.", color: "#FF6B9D" },
  { n: "04", emoji: "👥", title: "Equipos de gestión de entornos educativos", text: "Personas que cuidan el aprendizaje, la tecnología y la comunidad.", color: "#EA580C" },
];
const competencias = [
  { emoji: "💼", title: "Compromiso profesional", desc: "Trabajo en red, ética y mejora continua." },
  { emoji: "📚", title: "Recursos digitales", desc: "Crear, elegir y compartir materiales útiles." },
  { emoji: "🎨", title: "Pedagogía digital", desc: "Enseñar con sentido, no solo con pantallas." },
  { emoji: "📝", title: "Evaluación", desc: "Retroalimentación clara y a tiempo." },
  { emoji: "🌟", title: "Empoderamiento del alumnado", desc: "Autonomía, motivación y participación." },
  { emoji: "🚀", title: "Desarrollo de la competencia", desc: "Aprender a aprender en un mundo digital." },
];
const evolucion = [
  { emoji: "✉️", year: "Origen", title: "Educación a distancia", text: "Aprender sin compartir el mismo aula." },
  { emoji: "💾", year: "Años 80-90", title: "CBT", text: "Formación apoyada en el ordenador." },
  { emoji: "💻", year: "Años 2000", title: "LMS", text: "Cursos organizados en una plataforma." },
  { emoji: "🌍", year: "2010+", title: "MOOCs", text: "Cursos abiertos para miles de personas." },
  { emoji: "🤖", year: "Hoy", title: "IA y Aprendizaje Adaptativo", text: "El curso se adapta a cada estudiante." },
];
const sistemas = [
  { emoji: "🖥️", title: "Plataforma tecnológica", color: "#7C3AED", items: ["LMS · Gestión del Aprendizaje", "LXP · Experiencia de Aprendizaje", "Interoperabilidad y Estándares", "Accesibilidad"] },
  { emoji: "🎞️", title: "Contenido multimedia", color: "#171233", items: ["Diseño instruccional", "Formatos y Empaquetado", "Repositorios y Metadatos"] },
  { emoji: "🤝", title: "Servicios", color: "#FF6B9D", items: ["Comunicación y Colaboración", "Evaluación", "Analítica y Seguimiento", "Soporte y Gobernanza"] },
  { emoji: "💬", title: "Interactividad con el alumnado", color: "#0F766E", items: ["Prácticas Pedagógicas", "Estrategias de Interacción", "Gamificación y Desempeño", "Personalización y Adaptación"] },
];
const quizData = [
  { q: "¿Qué significa LMS?", emoji: "💻", options: ["Learning Management System", "Luz, Música y Sonido", "Libro Muy Simple"], answer: 0, why: "Un LMS organiza cursos, personas, actividades y calificaciones." },
  { q: "¿Cuál es una ventaja del e-learning?", emoji: "🌈", options: ["Solo se puede estudiar de noche", "Flexibilidad para aprender a tu ritmo", "Necesita siempre el mismo aula"], answer: 1, why: "La flexibilidad es una de sus grandes ventajas." },
  { q: "¿Qué parte es Gamificación?", emoji: "🎮", options: ["Un examen sin instrucciones", "Jugar sin aprender", "Puntos, retos y recompensas para aprender"], answer: 2, why: "La gamificación usa el juego para motivar y reforzar el aprendizaje." },
];
type WikiTerm = { term: string; cat: WikiCat; emoji: string; def: string; example: string; fact: string };
const wikiTerms: WikiTerm[] = [
  { term: "LMS", cat: "Plataforma", emoji: "💻", def: "Sistema que organiza cursos, alumnado, actividades y calificaciones en un solo lugar.", example: "El profesor publica la unidad, abre el foro y revisa las entregas desde el LMS.", fact: "Sin un LMS, un curso en línea sería como una escuela sin aulas ni horarios." },
  { term: "LXP", cat: "Plataforma", emoji: "🧭", def: "Plataforma centrada en la experiencia: recomienda contenidos según los intereses de cada persona.", example: "Al terminar un vídeo de diseño, la LXP sugiere un reto corto relacionado.", fact: "La LXP pone al estudiante en el centro, no solo al curso." },
  { term: "MOOC", cat: "Ecosistema", emoji: "🌍", def: "Curso en línea, abierto y masivo, pensado para que muchas personas aprendan a la vez.", example: "Un MOOC de fotografía puede reunir a miles de estudiantes en distintos países.", fact: "Algunos MOOC famosos han tenido más estudiantes que muchas universidades juntas." },
  { term: "CBT", cat: "Contenido", emoji: "💾", def: "Formación basada en el ordenador, una de las primeras formas de aprender con tecnología.", example: "Un programa con lecciones y ejercicios que se completaba en el ordenador del aula.", fact: "El CBT abrió el camino a los cursos en línea actuales." },
  { term: "SCORM", cat: "Contenido", emoji: "📦", def: "Estándar que permite que un contenido funcione en diferentes plataformas sin rehacerlo.", example: "Un paquete SCORM creado una vez se puede abrir en varios LMS.", fact: "SCORM es como un enchufe universal para contenidos educativos." },
  { term: "xAPI", cat: "Plataforma", emoji: "📡", def: "Estándar que registra experiencias de aprendizaje dentro y fuera de la plataforma.", example: "Registra que una estudiante practicó en una app, vio un vídeo y completó un reto.", fact: "Con xAPI, aprender en una app o en un juego también puede quedar registrado." },
  { term: "Metadatos", cat: "Contenido", emoji: "🏷️", def: "Datos que describen un recurso: tema, nivel, idioma, autor y duración.", example: "Buscar «fracciones, nivel inicial, vídeo de 5 minutos» funciona gracias a los metadatos.", fact: "Sin metadatos, encontrar un buen recurso sería buscar una aguja en un pajar." },
  { term: "Repositorio", cat: "Contenido", emoji: "🗄️", def: "Biblioteca digital donde se guardan, organizan y comparten recursos educativos.", example: "La docente busca una infografía en el repositorio y la reutiliza en su curso.", fact: "Un buen repositorio evita reinventar la rueda en cada curso." },
  { term: "Diseño Instruccional", cat: "Contenido", emoji: "✏️", def: "Método para planear qué se aprende, en qué orden y con qué actividades y evaluaciones.", example: "Primero el objetivo, luego el vídeo, después la práctica y al final la retroalimentación.", fact: "Un curso sin diseño instruccional es como un viaje sin mapa." },
  { term: "Interoperabilidad", cat: "Plataforma", emoji: "🔌", def: "Capacidad de que distintas herramientas y plataformas trabajen juntas sin fricción.", example: "La calificación de una actividad externa aparece automáticamente en el LMS.", fact: "La interoperabilidad ahorra copiar datos a mano una y otra vez." },
  { term: "Accesibilidad", cat: "Ecosistema", emoji: "♿", def: "Que todas las personas puedan usar el curso, sin barreras de visión, audición, movilidad o conexión.", example: "Vídeos con subtítulos, textos con buen contraste y navegación con teclado.", fact: "Diseñar accesible ayuda a todas las personas, no solo a algunas." },
  { term: "Gamificación", cat: "Interactividad", emoji: "🎮", def: "Usar puntos, retos, niveles y recompensas para motivar y reforzar el aprendizaje.", example: "Cada lección completada da puntos y desbloquea una insignia de «Explorador»", fact: "Jugar no es distraerse: bien diseñado, el juego ayuda a recordar mejor." },
  { term: "Personalización", cat: "Interactividad", emoji: "🎯", def: "Adaptar el camino, el ritmo y los recursos a cada estudiante.", example: "Quien ya domina el tema salta la introducción; quien lo necesita recibe un repaso.", fact: "Dos estudiantes pueden recorrer el mismo curso de formas distintas." },
  { term: "Aprendizaje Adaptativo", cat: "Interactividad", emoji: "🤖", def: "El sistema ajusta la dificultad y las ayudas según las respuestas de cada persona.", example: "Si fallas dos ejercicios, el sistema te muestra una pista y un ejemplo más sencillo.", fact: "Es como un entrenador que cambia el entrenamiento según cómo vas." },
  { term: "Analítica de Aprendizaje", cat: "Servicios", emoji: "📊", def: "Uso de datos del curso para entender cómo aprenden las personas y mejorar.", example: "El panel muestra qué lección cuesta más y dónde el grupo se atasca.", fact: "Los datos no sustituyen al docente: le dan pistas para ayudar mejor." },
  { term: "Evaluación Formativa", cat: "Servicios", emoji: "📝", def: "Evaluación durante el proceso para dar retroalimentación y mejorar, no solo para poner nota.", example: "Un quiz corto al final de cada lección con comentarios inmediatos.", fact: "La mejor evaluación es la que te dice qué hacer después." },
  { term: "Competencia Digital", cat: "Competencia Digital", emoji: "🎓", def: "Capacidad de usar la tecnología con criterio para buscar, crear, comunicar y aprender.", example: "Elegir fuentes fiables, crear un vídeo y compartirlo con respeto.", fact: "Ser competente no es saber muchos botones: es saber decidir." },
  { term: "Empoderamiento", cat: "Competencia Digital", emoji: "🌟", def: "Que el alumnado gane autonomía, confianza y voz para dirigir su aprendizaje.", example: "La estudiante elige su proyecto, lo presenta y recibe comentarios de su grupo.", fact: "Cuando alguien se siente capaz, aprende con más ganas." },
  { term: "Brecha Digital", cat: "Ecosistema", emoji: "📶", def: "Diferencia en acceso a dispositivos, conexión y habilidades digitales.", example: "Dos estudiantes con la misma motivación, pero con conexiones muy distintas.", fact: "Cerrar la brecha es tarea de toda la comunidad, no solo de la escuela." },
  { term: "Sostenibilidad", cat: "Ecosistema", emoji: "🌱", def: "Que el proyecto educativo se pueda mantener en lo económico, social y ambiental.", example: "Materiales reutilizables, equipos cuidados y horarios realistas para el equipo.", fact: "Un buen ecosistema sano se cuida hoy y puede crecer mañana." },
  { term: "E-learning", cat: "Ecosistema", emoji: "💻", def: "Aprendizaje mediado por tecnología, sin necesidad de compartir aula ni horario.", example: "Un curso con vídeos, foros y actividades que se hace desde casa.", fact: "E-learning no es «subir PDFs»: es diseñar experiencias." },
  { term: "B-learning", cat: "Ecosistema", emoji: "🔀", def: "Aprendizaje combinado: parte presencial y parte en línea, cada una con su mejor papel.", example: "Teoría y vídeos en línea; práctica y debate en el aula.", fact: "Mezclar bien es mejor que elegir solo un formato." },
  { term: "M-learning", cat: "Ecosistema", emoji: "📱", def: "Aprendizaje desde el móvil, en momentos cortos y en cualquier lugar.", example: "Repasar vocabulario en el autobús con una app de 5 minutos.", fact: "El móvil bien usado puede ser una mochila llena de clases." },
  { term: "IA Educativa", cat: "Plataforma", emoji: "✨", def: "Inteligencia artificial que apoya al aprendizaje: tutorías, retroalimentación y materiales adaptados.", example: "La IA sugiere un ejemplo distinto cuando el primero no se entiende.", fact: "La IA ayuda más cuando la persona sigue al mando de sus decisiones." },
];
const wikiCats: ("Todas" | WikiCat)[] = ["Todas", "Plataforma", "Contenido", "Servicios", "Interactividad", "Ecosistema", "Competencia Digital"];
const catColor = (c: WikiCat) => c === "Plataforma" ? "#7C3AED" : c === "Contenido" ? "#171233" : c === "Servicios" ? "#FF6B9D" : c === "Interactividad" ? "#0F766E" : c === "Ecosistema" ? "#5B21B6" : "#D97706";
const rarityOf = (i:number) => i % 5 === 4 ? {label:"ÉPICA", color:"#FF6B9D", bg:"#FFE4EE"} : i % 3 === 1 ? {label:"RARA", color:"#7C3AED", bg:"#EDEBFF"} : {label:"COMÚN", color:"#0F766E", bg:"#CCFBF1"};

type Lesson = { title: string; bullets: string[]; example: string; retro: string };
type Course = { id: string; num: string; title: string; emoji: string; color: string; desc: string; lessons: Lesson[]; quiz: { q: string; options: string[]; answer: number; why: string }[] };
const courses: Course[] = [
  { id: "c1", num: "Curso 1", title: "Introducción y Ecosistema", emoji: "🌿", color: "#171233", desc: "Qué es el e-learning y cómo se conectan objetivos, personas y tecnología.", lessons: [
    { title: "¿Qué es el e-learning?", bullets: ["Aprender con tecnología, sin compartir aula ni horario.", "No es solo subir archivos: es diseñar experiencias.", "Combina contenido, personas y acompañamiento."], example: "Un curso con vídeo, foro y reto semanal desde casa.", retro: "Si puedes explicarlo en una frase, ya lo tienes." },
    { title: "El ecosistema en un vistazo", bullets: ["Objetivos que dan dirección.", "Personas que aprenden, enseñan y acompañan.", "Tecnología y sostenibilidad que lo sostienen."], example: "Un mapa con objetivos, personas y herramientas conectadas.", retro: "Todo está conectado: si falla una parte, se nota en el resto." },
    { title: "Ventajas y retos reales", bullets: ["Flexibilidad y accesibilidad para más personas.", "Brecha digital y aislamiento como retos a cuidar.", "La comunidad hace la diferencia."], example: "Una estudiante repasa de noche; otra necesita subtítulos.", retro: "Un buen curso prevé los retos antes de que aparezcan." },
  ], quiz: [
    { q: "¿Qué define mejor al e-learning?", options: ["Subir PDFs a internet", "Diseñar experiencias de aprendizaje con tecnología", "Estudiar solo de noche"], answer: 1, why: "El e-learning diseña experiencias, no solo archivos." },
    { q: "¿Qué parte del ecosistema da dirección?", options: ["Los objetivos", "El color del curso", "El número de vídeos"], answer: 0, why: "Los objetivos dicen qué aprender y para qué." },
    { q: "¿Qué ayuda contra el aislamiento?", options: ["Más PDFs", "Comunidad y acompañamiento", "Cerrar el foro"], answer: 1, why: "La comunidad mantiene vivo el aprendizaje." },
  ]},
  { id: "c2", num: "Curso 2", title: "Plataformas y Contenido", emoji: "🧱", color: "#7C3AED", desc: "LMS, LXP, estándares y contenido que se entiende y se reutiliza.", lessons: [
    { title: "Plataformas: LMS y LXP", bullets: ["El LMS organiza cursos, personas y calificaciones.", "La LXP recomienda y pone al estudiante en el centro.", "Ambas necesitan interoperabilidad."], example: "El LMS muestra tu progreso; la LXP te sugiere el siguiente reto.", retro: "Elige la herramienta según lo que quieres lograr." },
    { title: "Estándares que conectan", bullets: ["SCORM: contenido que funciona en varias plataformas.", "xAPI: registra experiencias dentro y fuera del curso.", "Interoperabilidad: herramientas que hablan entre sí."], example: "Un paquete SCORM se abre en dos LMS distintos sin rehacerlo.", retro: "Los estándares evitan repetir trabajo." },
    { title: "Contenido con sentido", bullets: ["Diseño instruccional: objetivo, orden y actividades.", "Metadatos para encontrar cada recurso.", "Repositorios para reutilizar y compartir."], example: "Un vídeo de 5 minutos etiquetado por tema y nivel.", retro: "Un recurso bien etiquetado se encuentra y se reutiliza." },
    { title: "Accesibilidad desde el inicio", bullets: ["Subtítulos, contraste y navegación con teclado.", "Lenguaje claro y alternativas al vídeo.", "Probar con personas reales."], example: "Un vídeo con subtítulos ayuda a quien estudia sin sonido.", retro: "Accesible para algunas personas es mejor para todas." },
  ], quiz: [
    { q: "¿Qué hace SCORM?", options: ["Crea vídeos", "Permite usar el mismo contenido en varias plataformas", "Pone notas"], answer: 1, why: "SCORM es el estándar de portabilidad del contenido." },
    { q: "¿Para qué sirven los metadatos?", options: ["Para decorar", "Para describir y encontrar recursos", "Para borrar cursos"], answer: 1, why: "Tema, nivel e idioma ayudan a encontrar el recurso." },
    { q: "¿Qué hace una LXP?", options: ["Solo guarda notas", "Recomienda contenidos según intereses", "Cierra el curso"], answer: 1, why: "La LXP centra la experiencia en la persona." },
  ]},
  { id: "c3", num: "Curso 3", title: "Servicios e Interactividad", emoji: "🤝", color: "#FF6B9D", desc: "Comunicación, evaluación, analítica, gamificación y personalización.", lessons: [
    { title: "Servicios que acompañan", bullets: ["Comunicación y colaboración en foros y grupos.", "Soporte y gobernanza que dan seguridad.", "Analítica para detectar dónde ayudar."], example: "El panel avisa de que una lección cuesta más de lo esperado.", retro: "Los servicios se notan cuando todo fluye." },
    { title: "Evaluar para mejorar", bullets: ["Evaluación formativa durante el proceso.", "Retroalimentación clara y a tiempo.", "La nota es una parte, no el todo."], example: "Quiz corto con comentarios inmediatos al terminar la lección.", retro: "La mejor evaluación te dice qué hacer después." },
    { title: "Interactividad viva", bullets: ["Gamificación: puntos, retos y recompensas.", "Personalización: ritmo y camino propios.", "Aprendizaje adaptativo: dificultad que se ajusta."], example: "Completar un reto desbloquea la insignia «Explorador».", retro: "Interactuar es participar, no solo mirar." },
  ], quiz: [
    { q: "¿Qué es la evaluación formativa?", options: ["Solo la nota final", "Evaluar durante el proceso para mejorar", "No evaluar nunca"], answer: 1, why: "Acompaña y da retroalimentación a tiempo." },
    { q: "¿Qué hace la gamificación?", options: ["Distraer", "Motivar con puntos, retos y recompensas", "Quitar puntos"], answer: 1, why: "El juego bien diseñado refuerza el aprendizaje." },
    { q: "¿Qué ajusta el aprendizaje adaptativo?", options: ["El color", "La dificultad y las ayudas según tus respuestas", "El horario del centro"], answer: 1, why: "Se adapta a cómo vas avanzando." },
  ]},
  { id: "c4", num: "Curso 4", title: "Gestión, Fases y Equipos", emoji: "👥", color: "#0F766E", desc: "Planificar, implementar y cuidar el curso con un equipo que colabora.", lessons: [
    { title: "Planificar antes de empezar", bullets: ["Objetivos, personas, tiempos y recursos.", "Qué se mide y cómo se sabrá si funcionó.", "Riesgos previstos: conexión, tiempo, apoyo."], example: "Un plan de 4 semanas con metas y responsables claros.", retro: "Planificar es cuidar el tiempo de todas las personas." },
    { title: "Fases de implementación", bullets: ["Diagnóstico: dónde estamos.", "Diseño y creación del curso.", "Puesta en marcha y seguimiento."], example: "Primero se prueba con un grupo pequeño y luego se abre.", retro: "Paso a paso, sin improvisar." },
    { title: "Equipos que cuidan el aprendizaje", bullets: ["Docentes, diseño, tecnología y comunidad.", "Cada rol aporta una mirada distinta.", "Comunicación clara y decisiones compartidas."], example: "La docente, la diseñadora y el técnico revisan juntos la semana 1.", retro: "Nadie gestiona un ecosistema solo." },
    { title: "Sostenibilidad y mejora continua", bullets: ["Reutilizar materiales y cuidar recursos.", "Escuchar al alumnado y ajustar.", "Celebrar lo que funciona y corregir lo demás."], example: "Cada trimestre se revisa qué lección necesita un cambio.", retro: "Un curso vivo siempre está mejorando." },
  ], quiz: [
    { q: "¿Qué va primero al planificar?", options: ["Elegir colores", "Definir objetivos, personas, tiempos y recursos", "Comprar muchos vídeos"], answer: 1, why: "El plan empieza por el sentido, no por los adornos." },
    { q: "¿Qué fase va después del diagnóstico?", options: ["Olvidar el curso", "Diseño y creación", "Cerrar todo"], answer: 1, why: "Diagnóstico, diseño, puesta en marcha y seguimiento." },
    { q: "¿Qué hace sostenible un curso?", options: ["Gastar sin control", "Reutilizar, cuidar recursos y mejorar", "No escuchar a nadie"], answer: 1, why: "Sostenible es mantener y mejorar con cuidado." },
  ]},
];
const lightningPool = [
  { q: "¿Qué significa LMS?", options: ["Learning Management System", "Libro Muy Simple", "Luz, Música y Sonido"], answer: 0 },
  { q: "¿Qué significa MOOC?", options: ["Curso abierto y masivo en línea", "Música en línea", "Móvil sin curso"], answer: 0 },
  { q: "¿Qué estándar hace portable el contenido?", options: ["SCORM", "PDF", "JPEG"], answer: 0 },
  { q: "¿Qué registra experiencias fuera de la plataforma?", options: ["xAPI", "Papel", "Pizarra"], answer: 0 },
  { q: "¿Qué describe un recurso con tema y nivel?", options: ["Metadatos", "Contraseña", "Calendario"], answer: 0 },
  { q: "¿Qué usa puntos y retos para motivar?", options: ["Gamificación", "Castigo", "Silencio"], answer: 0 },
  { q: "¿Qué combina presencial y en línea?", options: ["B-learning", "Cine", "Radio"], answer: 0 },
  { q: "¿Qué aprendizaje usa el móvil?", options: ["M-learning", "Teatro", "Correo postal"], answer: 0 },
  { q: "¿Qué ajusta la dificultad según tus respuestas?", options: ["Aprendizaje adaptativo", "Examen único", "Horario fijo"], answer: 0 },
  { q: "¿Qué plataforma recomienda contenidos?", options: ["LXP", "Impresora", "Calculadora"], answer: 0 },
  { q: "¿Qué es la evaluación formativa?", options: ["Evaluar durante el proceso para mejorar", "Solo la nota final", "No evaluar"], answer: 0 },
  { q: "¿Qué es la brecha digital?", options: ["Diferencia en acceso y habilidades digitales", "Un juego", "Un color"], answer: 0 },
];
const memoryPairs = [
  { term: "LMS", def: "Organiza cursos y calificaciones" },
  { term: "MOOC", def: "Curso abierto y masivo" },
  { term: "SCORM", def: "Contenido portable entre plataformas" },
  { term: "Gamificación", def: "Puntos y retos para motivar" },
  { term: "Metadatos", def: "Datos que describen un recurso" },
  { term: "B-learning", def: "Mezcla presencial y en línea" },
  { term: "xAPI", def: "Registra experiencias de aprendizaje" },
  { term: "Repositorio", def: "Biblioteca de recursos educativos" },
];
const classifyItems = [
  { label: "LMS", cat: "Plataforma" }, { label: "LXP", cat: "Plataforma" }, { label: "Interoperabilidad", cat: "Plataforma" },
  { label: "SCORM", cat: "Contenido" }, { label: "Metadatos", cat: "Contenido" }, { label: "Diseño Instruccional", cat: "Contenido" },
  { label: "Analítica de Aprendizaje", cat: "Servicios" }, { label: "Evaluación Formativa", cat: "Servicios" }, { label: "Soporte y Gobernanza", cat: "Servicios" },
  { label: "Gamificación", cat: "Interactividad" }, { label: "Personalización", cat: "Interactividad" }, { label: "Aprendizaje Adaptativo", cat: "Interactividad" },
];
const hangmanWords = ["LMS", "MOOC", "SCORM", "GAMIFICACION", "APRENDIZAJE", "PLATAFORMA", "METADATOS", "REPOSITORIO", "ADAPTATIVO", "ECOSISTEMA"];
const hangmanHints: Record<string, string> = { LMS: "Organiza cursos y calificaciones", MOOC: "Curso abierto y masivo", SCORM: "Contenido portable", GAMIFICACION: "Puntos y retos para motivar", APRENDIZAJE: "Lo que buscamos en cada curso", PLATAFORMA: "Donde vive el curso en línea", METADATOS: "Datos que describen un recurso", REPOSITORIO: "Biblioteca de recursos", ADAPTATIVO: "Se ajusta a cada estudiante", ECOSISTEMA: "Todo conectado" };
const letters = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ".split("");
function shuffle<T>(arr: T[]): T[] { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
async function api(action: string, args: Record<string, unknown>) {
  const res = await fetch("actions", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action, args }) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json?.error) throw new Error(json?.error || "No se pudo guardar");
  return json.data;
}
function Reveal({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { const el = ref.current; if (!el) return; const obs = new IntersectionObserver((es) => es.forEach(e => { if (e.isIntersecting) { el.classList.add("is-in"); obs.disconnect(); } }), { threshold: 0.12 }); obs.observe(el); return () => obs.disconnect(); }, []);
  return <div ref={ref} className={`reveal ${className}`}>{children}</div>;
}
function SectionHead({ kicker, title, sub, emoji }: { kicker: string; title: string; sub: string; emoji: string }) {
  return <Reveal className="mx-auto max-w-3xl text-center px-4"><span className="token-btn inline-flex items-center gap-2 bg-[var(--yellow)] px-4 py-2 text-xs font-black uppercase tracking-[0.16em] text-[#171233]">{emoji} {kicker}</span><h2 className="mt-4 text-[clamp(2rem,6vw,3.6rem)] font-extrabold">{title}</h2><p className="mt-3 text-base font-bold text-[var(--muted)] sm:text-lg [overflow-wrap:anywhere]">{sub}</p></Reveal>;
}
function Confetti(){ return <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">{["#FFE45E","#FF6B9D","#7C3AED","#FFB86B","#2DD4BF"].map((c,i)=>(<span key={i} className="confetti-piece" style={{left:`${8+i*18}%`,background:c,animationDelay:`${i*0.08}s`}}/>))}</div>; }

export default function App() {
  const [progress, setProgress] = useState(0);
  const [menu, setMenu] = useState(false);
  const [mode, setMode] = useState<Mode>("inicio");
  const [dark, setDark] = useState(false);
  const [query, setQuery] = useState("");
  const [answers, setAnswers] = useState<(number | null)[]>([null, null, null]);
  const [activeComp, setActiveComp] = useState(2);
  const [showResult, setShowResult] = useState(false);
  const [active, setActive] = useState(0);
  const [showConfetti, setShowConfetti] = useState(false);
  const [levelUp, setLevelUp] = useState(false);
  const score = answers.reduce((acc, a, i) => acc + (a === quizData[i].answer ? 1 : 0), 0);
  const answered = answers.filter(a => a !== null).length;
  const [completed, setCompleted] = useState<string[]>([]);
  const [points, setPoints] = useState(0);
  const [recordId, setRecordId] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const [wikiCat, setWikiCat] = useState<"Todas" | WikiCat>("Todas");
  const [wikiLetter, setWikiLetter] = useState<string>("Todas");
  const [selectedWiki, setSelectedWiki] = useState<WikiTerm | null>(null);
  const [openCourse, setOpenCourse] = useState<string | null>(null);
  const [courseQuiz, setCourseQuiz] = useState<Record<string, (number | null)[]>>({});
  const [courseQuizDone, setCourseQuizDone] = useState<string[]>([]);
  const [diploma, setDiploma] = useState<string | null>(null);
  const [gameTab, setGameTab] = useState<"relampago" | "memoria" | "clasifica" | "ahorcado">("relampago");
  const [lq, setLq] = useState<{ list: typeof lightningPool; idx: number; time: number; picked: number | null; score: number; streak: number; best: number; done: boolean; started: boolean }>({ list: [], idx: 0, time: 20, picked: null, score: 0, streak: 0, best: 0, done: false, started: false });
  const [mem, setMem] = useState<{ cards: { id: number; pair: number; text: string; kind: string }[]; flipped: number[]; matched: number[]; tries: number; started: boolean; seconds: number; done: boolean }>({ cards: [], flipped: [], matched: [], tries: 0, started: false, seconds: 0, done: false });
  const [classState, setClassState] = useState<{ remaining: typeof classifyItems; assigned: { label: string; cat: string; ok: boolean }[]; selected: string | null; msg: string; correct: number; wrong: number }>({ remaining: shuffle(classifyItems), assigned: [], selected: null, msg: "Toca un concepto y luego su caja. También puedes arrastrarlo.", correct: 0, wrong: 0 });
  const [hang, setHang] = useState<{ word: string; guessed: string[]; lives: number; won: boolean | null }>({ word: "MOOC", guessed: [], lives: 6, won: null });
  const [activeLesson, setActiveLesson] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [activeSub, setActiveSub] = useState("Mapa del campus");
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onScroll = () => { const h = document.documentElement; const max = h.scrollHeight - h.clientHeight; setProgress(max > 0 ? Math.min(100, (h.scrollTop / max) * 100) : 0); };
    onScroll(); window.addEventListener("scroll", onScroll, { passive: true }); return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    (async () => {
      try {
        const data = await api("records.list", { collection: "learning_progress" }) as { records: { id: string; value: { completed?: string[]; points?: number } }[] };
        if (data?.records?.[0]) { setRecordId(data.records[0].id); setCompleted(data.records[0].value.completed || []); setPoints(data.records[0].value.points || 0); setSaveMsg("Progreso guardado ✓"); }
      } catch { setSaveMsg("Sin conexión: tu progreso se guarda en esta sesión."); }
      setLoaded(true);
    })();
  }, []);
  const saveProgress = async (nextCompleted: string[], nextPoints: number) => {
    if (!loaded) return;
    try {
      const value = { completed: nextCompleted, points: nextPoints };
      if (recordId) await api("records.replace", { collection: "learning_progress", id: recordId, value });
      else { const created = await api("records.create", { collection: "learning_progress", value, idempotency_key: "learning-progress-v1" }) as { id: string }; if (created?.id) setRecordId(created.id); }
      setSaveMsg("Progreso guardado ✓");
    } catch { setSaveMsg("No se pudo guardar en el servidor; sigue en esta sesión."); }
  };
  const level = Math.floor(points / 300) + 1;
  const xpInLevel = points % 300;
  const addPoints = (n: number) => { const next = points + n; const oldLevel = Math.floor(points/300)+1; const newLevel = Math.floor(next/300)+1; if(newLevel>oldLevel){ setLevelUp(true); setTimeout(()=>setLevelUp(false),2800); } setPoints(next); saveProgress(completed, next); };
  const toggleLesson = (key: string) => {
    const wasDone = completed.includes(key);
    const next = wasDone ? completed.filter(c => c !== key) : [...completed, key];
    setCompleted(next); saveProgress(next, points);
    if (!wasDone) { setShowConfetti(true); setTimeout(()=>setShowConfetti(false),1000); setSaveMsg("Lección guardada ✓"); }
  };
  const go = (id: string) => { document.getElementById(id)?.scrollIntoView({ behavior: "smooth" }); setMenu(false); };
  const setModeAndTop = (m: Mode) => { setMode(m); setMenu(false); setActiveSub(m === "inicio" ? "Mapa del campus" : m === "wiki" ? "Todas" : m === "cursos" ? "Mi progreso" : "Quiz Relámpago"); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const goSub = (id: string, label: string) => { setActiveSub(label); document.getElementById(id)?.scrollIntoView({ behavior: "smooth" }); setMenu(false); };
  const goWikiCat = (cat: "Todas" | WikiCat | "Al azar") => { if (cat === "Al azar") { setSelectedWiki(wikiTerms[Math.floor(Math.random() * wikiTerms.length)]); setWikiCat("Todas"); setWikiLetter("Todas"); setActiveSub("Al azar"); setMode("wiki"); setMenu(false); window.scrollTo({ top: 0, behavior: "smooth" }); return; } setWikiCat(cat as "Todas" | WikiCat); setActiveSub(cat); setMode("wiki"); setMenu(false); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const goCourse = (courseId: string | "progreso") => { setMode("cursos"); setMenu(false); if (courseId === "progreso") { setActiveSub("Mi progreso"); setOpenCourse(null); window.scrollTo({ top: 0, behavior: "smooth" }); return; } setActiveSub(`Curso ${courseId.slice(1)}`); setOpenCourse(courseId); setTimeout(() => document.getElementById(`curso-${courseId}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 80); };
  const goGame = (tab: "relampago" | "memoria" | "clasifica" | "ahorcado" | "ranking") => { setMode("juegos"); setMenu(false); if (tab === "ranking") { setActiveSub("Ranking"); window.scrollTo({ top: 0, behavior: "smooth" }); setTimeout(() => document.getElementById("ranking")?.scrollIntoView({ behavior: "smooth", block: "start" }), 80); return; } setActiveSub(tab === "relampago" ? "Quiz Relámpago" : tab === "memoria" ? "Memoria" : tab === "clasifica" ? "Clasifica" : "Ahorcado"); setGameTab(tab); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const choose = (qi: number, oi: number) => { if (answers[qi] !== null) return; const next = [...answers]; next[qi] = oi; setAnswers(next); if (next.every(v => v !== null)) setShowResult(true); };
  const resetQuiz = () => { setAnswers([null, null, null]); setShowResult(false); };
  const q = query.trim().toLowerCase();
  const wikiFiltered = useMemo(() => wikiTerms.filter(t => (!q || (t.term + " " + t.def + " " + t.example).toLowerCase().includes(q)) && (wikiCat === "Todas" || t.cat === wikiCat) && (wikiLetter === "Todas" || t.term.startsWith(wikiLetter))), [q, wikiCat, wikiLetter]);
  const courseFiltered = useMemo(() => courses.filter(c => !q || (c.title + " " + c.desc + " " + c.lessons.map(l => l.title).join(" ")).toLowerCase().includes(q)), [q]);
  const totalLessons = courses.reduce((a, c) => a + c.lessons.length, 0);
  const totalPct = Math.round((completed.length / totalLessons) * 100);
  const medal = points >= 1200 ? "Oro 🥇" : points >= 600 ? "Plata 🥈" : points >= 200 ? "Bronce 🥉" : "Semilla 🌱";
  const nextMedal = points >= 1200 ? null : points >= 600 ? { name: "Oro", at: 1200 } : points >= 200 ? { name: "Plata", at: 600 } : { name: "Bronce", at: 200 };
  const azLetters = useMemo(() => Array.from(new Set(wikiTerms.map(t => t.term[0]))).sort(), []);
  const randomWiki = () => { const t = wikiTerms[Math.floor(Math.random() * wikiTerms.length)]; setSelectedWiki(t); setWikiCat("Todas"); setWikiLetter("Todas"); };
  const startLightning = () => setLq({ list: shuffle(lightningPool).slice(0, 10), idx: 0, time: 20, picked: null, score: 0, streak: 0, best: 0, done: false, started: true });
  useEffect(() => {
    if (!lq.started || lq.done || lq.picked !== null) return;
    if (lq.time <= 0) { setLq(s => s.idx + 1 >= s.list.length ? { ...s, done: true } : { ...s, idx: s.idx + 1, time: 20, streak: 0 }); return; }
    const t = setTimeout(() => setLq(s => ({ ...s, time: s.time - 1 })), 1000); return () => clearTimeout(t);
  }, [lq]);
  const answerLightning = (oi: number) => {
    if (lq.picked !== null || lq.done) return;
    const cur = lq.list[lq.idx]; const ok = oi === cur.answer; const gained = ok ? 100 + lq.streak * 20 : 0;
    if (ok) addPoints(gained);
    setLq(s => ({ ...s, picked: oi, score: s.score + gained, streak: ok ? s.streak + 1 : 0, best: Math.max(s.best, ok ? s.streak + 1 : s.streak) }));
    setTimeout(() => setLq(s => s.idx + 1 >= s.list.length ? { ...s, done: true, picked: null } : { ...s, idx: s.idx + 1, time: 20, picked: null }), 1100);
  };
  useEffect(() => { if (!mem.started || mem.done) return; const t = setInterval(() => setMem(s => ({ ...s, seconds: s.seconds + 1 })), 1000); return () => clearInterval(t); }, [mem.started, mem.done]);
  const startMemory = () => {
    const cards = shuffle(memoryPairs.flatMap((p, i) => [{ id: i * 2, pair: i, text: p.term, kind: "Término" }, { id: i * 2 + 1, pair: i, text: p.def, kind: "Definición" }]));
    setMem({ cards, flipped: [], matched: [], tries: 0, started: true, seconds: 0, done: false });
  };
  const flipCard = (id: number) => {
    if (mem.flipped.includes(id) || mem.matched.includes(id) || mem.flipped.length >= 2 || mem.done) return;
    const flipped = [...mem.flipped, id]; setMem(s => ({ ...s, flipped }));
    if (flipped.length === 2) {
      const [a, b] = flipped.map(i => mem.cards.find(c => c.id === i)!);
      if (a.pair === b.pair) { addPoints(50); setMem(s => ({ ...s, matched: [...s.matched, a.id, b.id], flipped: [], tries: s.tries + 1, done: [...s.matched, a.id, b.id].length === 16 })); }
      else setTimeout(() => setMem(s => ({ ...s, flipped: [], tries: s.tries + 1 })), 900);
    }
  };
  const assignClassify = (cat: string, labelOverride?: string) => {
    const chosen = labelOverride || classState.selected;
    if (!chosen) { setClassState(s => ({ ...s, msg: "Primero toca un concepto." })); return; }
    const item = classState.remaining.find(x => x.label === chosen); if (!item) return; const ok = item.cat === cat;
    if (ok) addPoints(30);
    setClassState(s => ({ ...s, remaining: s.remaining.filter(x => x.label !== item.label), assigned: [...s.assigned, { label: item.label, cat, ok }], selected: null, correct: s.correct + (ok ? 1 : 0), wrong: s.wrong + (ok ? 0 : 1), msg: ok ? `✅ ¡Bien! ${item.label} va en ${cat}.` : `❌ ${item.label} no va en ${cat}. Va en ${item.cat}.` }));
  };
  const resetClassify = () => setClassState({ remaining: shuffle(classifyItems), assigned: [], selected: null, msg: "Toca un concepto y luego su caja. También puedes arrastrarlo.", correct: 0, wrong: 0 });
  const guessHang = (L: string) => {
    if (hang.won !== null || hang.guessed.includes(L)) return;
    const guessed = [...hang.guessed, L]; const wrong = !hang.word.includes(L); const lives = wrong ? hang.lives - 1 : hang.lives;
    const won = hang.word.split("").every(ch => guessed.includes(ch)); const lost = lives <= 0;
    if (won) addPoints(150);
    setHang({ ...hang, guessed, lives, won: won ? true : lost ? false : null });
  };
  const newHang = () => { const w = hangmanWords[Math.floor(Math.random() * hangmanWords.length)]; setHang({ word: w, guessed: [], lives: 6, won: null }); };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
      if (typing) { if (e.key === "Escape") (target as HTMLElement).blur(); return; }
      if (e.key === "/") { e.preventDefault(); setSearchOpen(true); setTimeout(() => searchRef.current?.focus(), 30); return; }
      if (e.key === "1") setModeAndTop("inicio");
      if (e.key === "2") setModeAndTop("wiki");
      if (e.key === "3") setModeAndTop("cursos");
      if (e.key === "4") setModeAndTop("juegos");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const courseQuizAnswer = (courseId: string, qi: number, oi: number) => {
    const cur = courseQuiz[courseId] || Array(courses.find(c => c.id === courseId)!.quiz.length).fill(null);
    if (cur[qi] !== null) return; const next = [...cur]; next[qi] = oi;
    setCourseQuiz({ ...courseQuiz, [courseId]: next });
    if (next.every(v => v !== null)) {
      const course = courses.find(c => c.id === courseId)!; const sc = next.reduce((a, v, i) => a + (v === course.quiz[i].answer ? 1 : 0), 0);
      if (sc >= 2 && !courseQuizDone.includes(courseId)) { setCourseQuizDone([...courseQuizDone, courseId]); addPoints(100); }
    }
  };

  return (
    <div data-safe-area-inset-root style={{ boxSizing: "border-box", paddingTop: "var(--safe-area-inset-top)" }} className={`min-h-screen paper overflow-x-clip ${dark ? "night" : ""}`}>
      <div className="fixed inset-x-0 top-0 z-[70] h-2 bg-black/10" aria-hidden="true"><div className="h-full bg-gradient-to-r from-[#7C3AED] via-[#FF6B9D] to-[#2DD4BF] transition-[width] duration-150" style={{ width: `${progress}%` }} /></div>

      {/* GAME HEADER — MENÚ SUPERIOR FIJO */}
      <header data-safe-area-sticky-top style={{ top: "var(--safe-area-inset-top)" }} className="sticky z-50 border-b-[3px] border-[#FFE45E] bg-[#171233]/90 text-[#F6F5FF] shadow-[0_10px_24px_rgba(0,0,0,.35)] backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-3 pt-2 sm:px-6 sm:pt-3">
          <div className="flex items-center justify-between gap-2 sm:gap-3">
            <button onClick={() => setModeAndTop("inicio")} className="flex min-w-0 items-center gap-2 text-left" title="Ir a Inicio (1) · Mapa del campus">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border-[3px] border-[#F6F5FF] bg-[#FFE45E] text-2xl shadow-[3px_3px_0_#7C3AED]">🎓</span>
              <span className="min-w-0 leading-none"><strong className="block truncate text-base font-extrabold tracking-tight sm:text-lg">CAMPUS LÚDICO <span className="hidden text-[#FFE45E] md:inline">| E-Learning</span></strong><small className="mt-1 flex items-center gap-1 text-[10px] font-black uppercase tracking-[0.14em] text-[#FFE45E]"><span className="nav-twinkle">⭐</span> Wiki · Cursos · Juegos</small></span>
            </button>
            <nav className="hidden items-center gap-2 lg:flex" aria-label="Modos">
              {modes.map((m, i) => { const tip = m.id === "inicio" ? "Mapa del campus" : m.id === "wiki" ? "Enciclopedia" : m.id === "cursos" ? "Tu aventura" : "Juega y gana XP"; const activeM = mode === m.id; return <button key={m.id} onClick={() => setModeAndTop(m.id)} aria-pressed={activeM} title={`${tip} · Atajo ${i + 1}`} className={`group/nav relative rounded-[18px] border-[3px] px-3 py-2 text-center transition hover:-translate-y-1 ${activeM ? "-translate-y-1 border-[#171233] bg-[#FFE45E] text-[#171233] shadow-[4px_5px_0_rgba(0,0,0,.45)]" : "border-white/20 bg-white/10 text-white hover:bg-white/20"}`}><span className="block text-2xl leading-none">{m.emoji}</span><span className="mt-1 flex items-center justify-center gap-1 text-xs font-black tracking-wide">{m.label}<kbd className={`rounded-md px-1.5 py-0.5 text-[10px] ${activeM ? "bg-[#171233] text-[#FFE45E]" : "bg-white/20 text-white"}`}>{i + 1}</kbd></span>{activeM && <span className="absolute -top-2.5 left-1/2 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full bg-[#FF6B9D] px-2 py-0.5 text-[9px] font-black text-white shadow">● JUGANDO AQUÍ</span>}<span className="nav-tooltip absolute -bottom-9 left-1/2 z-20 whitespace-nowrap rounded-full border-2 border-[#171233] bg-white px-3 py-1 text-xs font-black text-[#171233] shadow">{tip} · Tecla {i + 1}</span></button>; })}
            </nav>
            <div className="flex shrink-0 items-center gap-2">
              <div className="hidden items-center gap-2 rounded-full border-2 border-white/30 bg-white/10 px-3 py-1.5 xl:flex" title="Mini HUD: nivel, monedas, racha y XP"><span className="font-black text-sm">⭐ Nv {level}</span><span className="font-black text-sm">🪙 {points}</span><span className="font-black text-sm">🔥 {completed.length}</span><span className="flex items-center gap-1"><span className="h-2.5 w-16 overflow-hidden rounded-full bg-black/40"><span className="block h-full rounded-full bg-gradient-to-r from-[#7C3AED] via-[#FF6B9D] to-[#2DD4BF]" style={{ width: `${(xpInLevel / 300) * 100}%` }} /></span><span className="text-[10px] font-black">{Math.round((xpInLevel / 300) * 100)}%</span></span></div>
              <button onClick={() => { setSearchOpen(!searchOpen); setTimeout(() => searchRef.current?.focus(), 30); }} className="grid h-10 w-10 place-items-center rounded-full bg-white text-lg text-[#171233] shadow" aria-label="Buscar (tecla /)" title="Buscar · Atajo /">🔍</button>
              <button onClick={()=>setDark(!dark)} className="token-btn flex h-10 items-center gap-1 bg-white px-2.5 text-sm font-black text-[#171233] sm:px-3" aria-label={dark?"Cambiar a modo día":"Cambiar a modo noche de estudio"} title={dark?"Modo día":"Noche de estudio"}><span>{dark?"☀️":"🌙"}</span><span className="hidden sm:inline">{dark?"Día":"Noche"}</span></button>
            </div>
          </div>
          {searchOpen && <div className="nav-slide pb-2 pt-2"><label className="flex items-center gap-2 rounded-full border-[3px] border-[#FFE45E] bg-white px-4 py-2.5 text-[#171233] shadow-[4px_4px_0_rgba(124,58,237,.45)]"><span aria-hidden="true">🔍</span><span className="sr-only">Buscar en la wiki y en los cursos</span><input ref={searchRef} value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar… p. ej. LMS, gamificación ( / )" className="w-full bg-transparent text-sm font-bold outline-none placeholder:text-slate-400" /><kbd className="hidden shrink-0 rounded-md bg-[#F6F5FF] px-2 py-0.5 text-xs font-black sm:inline">/</kbd>{query && <button onClick={() => setQuery("")} className="shrink-0 rounded-full bg-[#F6F5FF] px-3 py-1 text-xs font-black">✕ Limpiar</button>}<button onClick={() => { setSearchOpen(false); setQuery(""); }} className="shrink-0 rounded-full bg-[#171233] px-3 py-1 text-xs font-black text-white">Cerrar</button></label>{q && <div className="mt-2 flex flex-wrap items-center gap-2 text-sm"><span className="font-black">Resultados para “{query}”:</span><span className="rounded-full bg-[#FFE45E] px-3 py-1 font-black text-[#171233]">{wikiFiltered.length} términos</span><span className="rounded-full bg-[#7C3AED] px-3 py-1 font-black text-white">{courseFiltered.length} cursos</span><button onClick={() => setModeAndTop("wiki")} className="rounded-full bg-white px-3 py-1 font-black text-[#171233]">Ver en la Wiki →</button><button onClick={() => setModeAndTop("cursos")} className="rounded-full bg-white px-3 py-1 font-black text-[#171233]">Ver en Cursos →</button></div>}</div>}
        </div>
        <div className="bg-[#FFE45E] text-[#171233]">
          <nav className="submenu-scroll mx-auto flex max-w-7xl items-center gap-1.5 overflow-x-auto px-3 py-2 sm:px-6" aria-label="Submenú contextual">
            {mode === "inicio" && [{ label: "Ecosistema", id: "ecosistema" }, { label: "Competencia", id: "competencia" }, { label: "Evolución", id: "evolucion" }, { label: "Sistemas", id: "sistemas" }, { label: "Quiz", id: "quiz" }].map(s => <button key={s.label} onClick={() => goSub(s.id, s.label)} aria-pressed={activeSub === s.label} className={`shrink-0 whitespace-nowrap rounded-full border-2 px-3.5 py-1.5 text-xs font-black sm:text-sm ${activeSub === s.label ? "border-[#171233] bg-[#171233] text-white shadow" : "border-[#171233]/20 bg-white/70 hover:bg-white"}`}>📍 {s.label}</button>)}
            {mode === "wiki" && (["Todas", "Plataforma", "Contenido", "Servicios", "Interactividad", "Al azar"] as const).map(s => <button key={s} onClick={() => goWikiCat(s as "Todas" | WikiCat | "Al azar")} aria-pressed={activeSub === s} className={`shrink-0 whitespace-nowrap rounded-full border-2 px-3.5 py-1.5 text-xs font-black sm:text-sm ${activeSub === s ? "border-[#171233] bg-[#171233] text-white shadow" : "border-[#171233]/20 bg-white/70 hover:bg-white"}`}>{s === "Al azar" ? "🎲 Al azar" : s}</button>)}
            {mode === "cursos" && [{ label: "Curso 1", id: "c1" }, { label: "Curso 2", id: "c2" }, { label: "Curso 3", id: "c3" }, { label: "Curso 4", id: "c4" }, { label: "Mi progreso", id: "progreso" }].map(s => <button key={s.label} onClick={() => goCourse(s.id as string | "progreso")} aria-pressed={activeSub === s.label} className={`shrink-0 whitespace-nowrap rounded-full border-2 px-3.5 py-1.5 text-xs font-black sm:text-sm ${activeSub === s.label ? "border-[#171233] bg-[#171233] text-white shadow" : "border-[#171233]/20 bg-white/70 hover:bg-white"}`}>🎓 {s.label}</button>)}
            {mode === "juegos" && [{ label: "Quiz Relámpago", id: "relampago" }, { label: "Memoria", id: "memoria" }, { label: "Clasifica", id: "clasifica" }, { label: "Ahorcado", id: "ahorcado" }, { label: "Ranking", id: "ranking" }].map(s => <button key={s.label} onClick={() => goGame(s.id as "relampago" | "memoria" | "clasifica" | "ahorcado" | "ranking")} aria-pressed={activeSub === s.label} className={`shrink-0 whitespace-nowrap rounded-full border-2 px-3.5 py-1.5 text-xs font-black sm:text-sm ${activeSub === s.label ? "border-[#171233] bg-[#171233] text-white shadow" : "border-[#171233]/20 bg-white/70 hover:bg-white"}`}>🎮 {s.label}</button>)}
          </nav>
        </div>
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-3 py-2 sm:px-6">
          <nav aria-label="Migajas" className="min-w-0 truncate text-xs font-bold text-white/80 sm:text-sm"><span>Campus Lúdico</span><span className="mx-1 text-[#FFE45E]">›</span><span className="font-black text-white">{mode === "inicio" ? "Inicio" : mode === "wiki" ? "Wiki" : mode === "cursos" ? "Cursos" : "Juegos"}</span><span className="mx-1 text-[#FFE45E]">›</span><span className="text-[#FFE45E] [overflow-wrap:anywhere]">{activeSub}</span></nav>
          <div className="flex items-center gap-2"><span className="whitespace-nowrap text-[11px] font-black text-white sm:text-xs">Has completado {totalPct}% del campus</span><span className="h-2 w-20 overflow-hidden rounded-full bg-black/40 sm:w-28"><span className="block h-full rounded-full bg-gradient-to-r from-[#7C3AED] via-[#FF6B9D] to-[#2DD4BF] transition-all" style={{ width: `${totalPct}%` }} /></span><span className="text-[11px] font-black text-[#FFE45E]">{totalPct}%</span></div>
        </div>
      </header>

      {levelUp && <div className="fixed left-1/2 top-24 z-[90] -translate-x-1/2 rounded-full border-[3px] border-[#171233] bg-[#FFE45E] px-6 py-3 text-center font-black text-[#171233] shadow-[6px_6px_0_#7C3AED]" style={{animation:"pop .5s ease both"}} role="status">🎉 ¡SUBIDA DE NIVEL! Ahora eres Nivel {level} 🚀</div>}

      <main className="pb-24 md:pb-0">
        <div key={mode} className="section-enter">
        {mode === "inicio" && (<>
          {/* HERO — MAPA DE MUNDO */}
          <section id="inicio" className="relative overflow-hidden">
            <div className="absolute left-[4%] top-[10%] text-3xl floaty">☁️</div><div className="absolute right-[6%] top-[8%] text-2xl floaty" style={{animationDelay:"-1s"}}>⭐</div><div className="absolute left-[12%] top-[42%] text-xl floaty" style={{animationDelay:"-2s"}}>✏️</div><div className="absolute right-[10%] top-[48%] text-3xl floaty" style={{animationDelay:"-.5s"}}>🎲</div><div className="absolute bottom-[12%] left-[38%] text-2xl floaty">📚</div>
            <div className="relative mx-auto max-w-7xl px-4 pb-12 pt-8 sm:px-6 sm:pt-12">
              <div className="text-center">
                <span className="token-btn inline-flex items-center gap-2 bg-white px-4 py-2 text-xs font-black uppercase tracking-[0.18em]">🎮 Nueva partida · Aprender · Crear · Gestionar</span>
                <h1 className="mx-auto mt-5 max-w-4xl text-[clamp(2.7rem,8vw,5.2rem)] font-extrabold leading-[0.9]">TE DAMOS LA<br /><span className="text-[#DB2777]">BIENVENIDA</span> AL<br />MAPA DE <span className="text-[#7C3AED]">E-LEARNING</span></h1>
                <p className="mx-auto mt-4 max-w-xl text-lg font-bold text-[var(--muted)] [overflow-wrap:anywhere]">Elige una isla, supera sus niveles y colecciona fichas. Planificar cursos virtuales, con personas, tecnología y mucho corazón.</p>
              </div>

              {/* World map */}
              <div className="relative mx-auto mt-8 max-w-5xl">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <button onClick={() => setModeAndTop("wiki")} className="game-card relative overflow-hidden p-5 text-left" title="Isla Wiki: 24 fichas de colección">
                    <span className="absolute right-3 top-3 rounded-full bg-[#FF6B9D] px-2 py-1 text-[10px] font-black text-white">¡NUEVA!</span>
                    <div className="text-5xl bounce-soft">🏝️📖</div><p className="mt-2 text-xs font-black tracking-widest text-[#7C3AED]">ISLA 01 · WIKI</p><h3 className="text-2xl font-extrabold">Enciclopedia viva</h3><p className="mt-1 text-sm font-bold text-[var(--muted)]">24 fichas por rareza. Colecciónalas todas.</p><span className="token-btn mt-4 inline-block bg-[#7C3AED] px-4 py-2 text-xs font-black text-white">Explorar isla →</span>
                    <div className="mt-4 text-4xl">🧑‍🚀 <span className="text-base">¡Vamos!</span></div>
                  </button>
                  <button onClick={() => setModeAndTop("cursos")} className="game-card relative overflow-hidden p-5 text-left lg:mt-10" title="Isla Cursos: 4 mundos y niveles">
                    <div className="text-5xl bounce-soft" style={{animationDelay:"-.4s"}}>🌋🎓</div><p className="mt-2 text-xs font-black tracking-widest text-[#0F766E]">ISLA 02 · CURSOS</p><h3 className="text-2xl font-extrabold">Mapa de niveles</h3><p className="mt-1 text-sm font-bold text-[var(--muted)]">4 mundos · {totalLessons} lecciones · Diplomas al final.</p><span className="token-btn mt-4 inline-block bg-[#171233] px-4 py-2 text-xs font-black text-white">Jugar niveles →</span>
                    <div className="mt-4 flex items-center gap-2"><span className="text-2xl">🪙</span><strong className="text-sm">{totalPct}% completado</strong></div>
                  </button>
                  <button onClick={() => setModeAndTop("juegos")} className="game-card relative overflow-hidden p-5 text-left" title="Isla Juegos: 4 cabinas arcade">
                    <span className="absolute right-3 top-3 rounded-full bg-[#FFE45E] px-2 py-1 text-[10px] font-black text-[#171233]">★ POPULAR</span>
                    <div className="text-5xl bounce-soft" style={{animationDelay:"-.8s"}}>🕹️🎮</div><p className="mt-2 text-xs font-black tracking-widest text-[#FF6B9D]">ISLA 03 · JUEGOS</p><h3 className="text-2xl font-extrabold">Sala arcade</h3><p className="mt-1 text-sm font-bold text-[var(--muted)]">4 cabinas, puntos, rachas y medallas.</p><span className="token-btn mt-4 inline-block bg-[#FF6B9D] px-4 py-2 text-xs font-black text-white">Entrar al arcade →</span>
                    <div className="mt-4 text-sm font-black">⭐ {points} puntos · {medal}</div>
                  </button>
                  <button onClick={() => go("quiz")} className="game-card relative overflow-hidden p-5 text-left lg:mt-10" title="Isla Quiz: reto rápido">
                    <div className="text-5xl bounce-soft" style={{animationDelay:"-1.2s"}}>🏰🧩</div><p className="mt-2 text-xs font-black tracking-widest text-[#DB2777]">ISLA 04 · QUIZ</p><h3 className="text-2xl font-extrabold">Castillo del quiz</h3><p className="mt-1 text-sm font-bold text-[var(--muted)]">3 preguntas, feedback al instante y sin presión.</p><span className="token-btn mt-4 inline-block bg-[#FF6B9D] px-4 py-2 text-xs font-black text-white">Reto rápido →</span>
                    <div className="mt-4 text-sm font-black">Marcador: {score} / 3</div>
                  </button>
                </div>
                <div className="dotted-path mt-6 hidden lg:block" aria-hidden="true" />
                <div className="mt-4 flex flex-wrap items-center justify-center gap-3"><p className="rounded-full border-[3px] border-[#171233] bg-white px-4 py-2 text-sm font-black shadow-[4px_4px_0_#C4B5FD]">⭐ Tu progreso: {points} puntos · {medal} · {completed.length}/{totalLessons} lecciones</p><p className="rounded-full bg-[#FFE45E] px-4 py-2 text-sm font-black">{saveMsg}</p></div>
                <div className="mt-4 flex flex-wrap justify-center gap-2">{["🗺️ Planificar", "🧱 Componentes", "🪜 Fases", "👥 Equipos"].map(c => <span key={c} className="chip rounded-full border-2 border-[#171233] bg-white px-3 py-1 text-sm font-extrabold">{c}</span>)}</div>
              </div>
            </div>
            <div className="bg-[#171233] py-3 text-center text-xs font-black uppercase tracking-[0.22em] text-[#FFE45E]">Desliza y descubre · Ecosistema · Competencia · Evolución · Sistemas · Quiz</div>
          </section>

          <section id="bienvenida" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-14 sm:px-6 sm:py-20">
            <SectionHead kicker="🎬 Bienvenida" title="Cuatro ideas para empezar" sub="Si tuvieras que quedarte con lo esencial, empieza por aquí. Corto, claro y con sentido." emoji="👋" />
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{temas.map((t, i) => <Reveal key={t.title}><button onClick={() => setActive(i)} className={`game-card h-full w-full p-5 text-left ${active === i ? "!bg-[#FFE45E]" : ""}`} aria-pressed={active === i} title={`Tema ${t.n}: ${t.title}`}><span className="text-5xl">{t.emoji}</span><div className="mt-4 text-xs font-black tracking-widest" style={{ color: t.color }}>TEMA {t.n}</div><h3 className="mt-1 text-xl font-extrabold leading-tight [overflow-wrap:anywhere]">{t.title}</h3><p className="mt-2 text-sm font-semibold leading-relaxed text-[var(--muted)] [overflow-wrap:anywhere]">{t.text}</p><span className="mt-4 inline-block rounded-full border-2 border-[#171233] bg-white px-3 py-1 text-xs font-black">{active === i ? "✓ Seleccionado" : "Toca para explorar"}</span></button></Reveal>)}</div>
            <Reveal className="mt-5"><div className="relative overflow-hidden rounded-[20px] border-[3px] border-[#171233] bg-[#171233] p-5 text-white shadow-[6px_6px_0_#C4B5FD] sm:flex sm:items-center sm:justify-between sm:p-6"><p className="text-lg font-extrabold [overflow-wrap:anywhere]"><span className="text-[#FFE45E]">Tema activo:</span> {temas[active].title} <span className="text-2xl">{temas[active].emoji}</span></p><button onClick={() => go("ecosistema")} className="token-btn mt-3 shrink-0 bg-[#FFE45E] px-5 py-3 text-sm font-black text-[#171233] sm:mt-0">Seguir al ecosistema →</button></div></Reveal>
          </section>

          <section id="ecosistema" className="scroll-mt-24 bg-[#EDEBFF]/60 py-14 sm:py-20">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <SectionHead kicker="🌿 El ecosistema" title="Todo está conectado" sub="La infografía resume el ecosistema: objetivos, personas, tecnología y sostenibilidad en un mismo mapa de aprendizaje." emoji="🗺️" />
              <Reveal className="mt-10"><figure className="game-card overflow-hidden !shadow-[8px_8px_0_#C4B5FD] p-3 sm:p-5"><img src={ecoUrl} alt="Infografía El ecosistema del aprendizaje en línea" className="w-full rounded-[14px] object-contain" /><figcaption className="px-2 pb-2 pt-4 text-center text-sm font-bold text-[var(--muted)] [overflow-wrap:anywhere]">Infografía: <strong>El ecosistema del aprendizaje en línea</strong> · Observa cómo se conectan objetivos, personas y tecnología.</figcaption></figure></Reveal>
              <div className="mt-6 grid gap-4 md:grid-cols-2">
                <Reveal><div className="game-card h-full !bg-[#7C3AED] p-6 text-white"><div className="flex items-center justify-between"><h3 className="text-2xl font-extrabold">🎯 OBJETIVOS</h3><span className="text-4xl">✨</span></div><div className="mt-4 flex flex-wrap gap-2">{["Pedagógicos", "Institucionales", "Tecnológicos", "Centrados en el alumnado"].map(x => <span key={x} className="rounded-full border-2 border-white/50 bg-white/15 px-3 py-2 text-sm font-extrabold">{x}</span>)}</div><p className="mt-4 text-sm font-semibold [overflow-wrap:anywhere]">Cada objetivo da dirección: qué aprender, para qué y con qué apoyo.</p></div></Reveal>
                <Reveal><div className="game-card h-full !bg-[#0F766E] p-6 text-white"><div className="flex items-center justify-between"><h3 className="text-2xl font-extrabold">🌱 SOSTENIBILIDAD</h3><span className="text-4xl">🌍</span></div><div className="mt-4 grid grid-cols-3 gap-2 text-center">{[["💰", "Económica"], ["🤝", "Social"], ["🍃", "Ambiental"]].map(([e, t]) => <div key={t} className="rounded-2xl bg-white/15 p-3"><div className="text-3xl">{e}</div><div className="mt-1 text-xs font-black">{t}</div></div>)}</div><p className="mt-4 text-sm font-semibold [overflow-wrap:anywhere]">Un ecosistema sano se cuida hoy y puede seguir creciendo mañana.</p></div></Reveal>
              </div>
              <Reveal className="mt-4"><div className="game-card overflow-hidden"><div className="grid sm:grid-cols-2"><div className="bg-[#EDEBFF] p-6"><h3 className="text-2xl font-extrabold text-[#5B21B6]">✅ VENTAJAS</h3><div className="mt-4 space-y-3">{[["⏰", "Flexibilidad", "Aprende cuando te venga mejor."], ["♿", "Accesibilidad", "Más personas pueden participar."]].map(([e, t, d]) => <div key={t} className="flex gap-3 rounded-2xl border-2 border-[#171233] bg-white p-3"><span className="text-3xl">{e}</span><span><strong className="block">{t}</strong><small className="font-semibold text-[var(--muted)]">{d}</small></span></div>)}</div></div><div className="bg-[#FFE4EE] p-6"><h3 className="text-2xl font-extrabold text-[#DB2777]">⚠️ DESVENTAJAS</h3><div className="mt-4 space-y-3">{[["📶", "Brecha digital", "No todas las personas tienen la misma conexión."], ["😔", "Aislamiento", "Sin comunidad, aprender cuesta más."]].map(([e, t, d]) => <div key={t} className="flex gap-3 rounded-2xl border-2 border-[#171233] bg-white p-3"><span className="text-3xl">{e}</span><span><strong className="block">{t}</strong><small className="font-semibold text-[var(--muted)]">{d}</small></span></div>)}</div></div></div></div></Reveal>
            </div>
          </section>

          <section id="competencia" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-14 sm:px-6 sm:py-20">
            <SectionHead kicker="🎯 Competencia digital" title="Seis piezas, una rueda" sub="Toca una pieza para ver su idea clave. La competencia digital docente gira, crece y se comparte." emoji="🔄" />
            <div className="mt-10 grid items-center gap-8 lg:grid-cols-[1fr_1.1fr]">
              <Reveal><div className="relative mx-auto aspect-square w-full max-w-[430px]"><div className="wheel relative h-full w-full rounded-full border-[4px] border-[#171233] bg-gradient-to-br from-[#7C3AED] via-[#FF6B9D] to-[#FFB86B] p-3 shadow-[8px_8px_0_#C4B5FD]"><div className="relative h-full w-full rounded-full bg-white/10">{competencias.map((c, i) => { const a = (i * 60 - 90) * Math.PI / 180; const x = 50 + 36 * Math.cos(a); const y = 50 + 36 * Math.sin(a); return <button key={c.title} onClick={() => setActiveComp(i)} className={`absolute z-10 grid h-20 w-20 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-[3px] bg-white text-3xl shadow-lg transition sm:h-24 sm:w-24 sm:text-4xl ${activeComp === i ? "border-[#FFE45E] scale-110" : "border-[#171233]"}`} style={{ left: `${x}%`, top: `${y}%` }} aria-label={c.title} title={c.title}>{c.emoji}</button>; })}</div></div><div className="absolute left-1/2 top-1/2 z-20 w-[48%] -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-[#171233] bg-white p-5 text-center text-[#171233] shadow-2xl"><div className="text-4xl">🎓</div><p className="mt-1 text-sm font-black leading-tight sm:text-base">COMPETENCIA<br />DIGITAL</p><p className="text-xs font-bold text-[#7C3AED]">{activeComp + 1} de 6</p></div></div></Reveal>
              <div><Reveal><div className="game-card p-6 sm:p-8"><span className="text-6xl">{competencias[activeComp].emoji}</span><h3 className="mt-4 text-3xl font-extrabold [overflow-wrap:anywhere]">{competencias[activeComp].title}</h3><p className="mt-2 text-lg font-semibold text-[var(--muted)] [overflow-wrap:anywhere]">{competencias[activeComp].desc}</p><div className="mt-6 flex flex-wrap gap-2">{competencias.map((c, i) => <button key={c.title} onClick={() => setActiveComp(i)} title={c.title} className={`rounded-full border-2 px-3 py-2 text-xs font-black ${i === activeComp ? "border-[#171233] bg-[#7C3AED] text-white" : "border-[#171233] bg-white"}`}>{i + 1}. {c.title}</button>)}</div></div></Reveal><div className="mt-4 grid grid-cols-3 gap-3 text-center"><div className="game-card p-4"><div className="text-2xl">👩‍🏫</div><p className="text-xs font-black">ENSEÑA</p></div><div className="game-card p-4"><div className="text-2xl">🧠</div><p className="text-xs font-black">PIENSA</p></div><div className="game-card p-4"><div className="text-2xl">💬</div><p className="text-xs font-black">COMPARTE</p></div></div></div>
            </div>
          </section>

          <section id="evolucion" className="scroll-mt-24 border-y-[3px] border-[#171233] bg-[#171233] py-14 text-white sm:py-20">
            <div className="mx-auto max-w-7xl px-4 sm:px-6"><SectionHead kicker="🚀 Evolución" title="De la carta al algoritmo" sub="La educación a distancia no nació ayer: cada etapa abrió una puerta nueva para aprender." emoji="⏳" /></div>
            <Reveal className="mx-auto mt-10 max-w-7xl px-4 sm:px-6"><div className="timeline-track flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4">{evolucion.map((e, i) => <article key={e.title} className="w-[260px] shrink-0 snap-start rounded-[20px] border-[3px] border-white/30 bg-white/10 p-5 sm:w-[300px]"><div className="flex items-center justify-between"><span className="text-5xl">{e.emoji}</span><span className="rounded-full bg-[#FFE45E] px-3 py-1 text-xs font-black text-[#171233]">{e.year}</span></div><div className="mt-4 text-xs font-black tracking-widest text-[#FFE45E]">PASO {i + 1}</div><h3 className="mt-1 text-2xl font-extrabold [overflow-wrap:anywhere]">{e.title}</h3><p className="mt-2 text-sm font-semibold text-white/80 [overflow-wrap:anywhere]">{e.text}</p><div className="mt-4 h-2 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-gradient-to-r from-[#7C3AED] via-[#FF6B9D] to-[#2DD4BF]" style={{ width: `${((i + 1) / evolucion.length) * 100}%` }} /></div></article>)}</div><p className="mt-2 text-center text-xs font-bold uppercase tracking-[0.2em] text-white/60">← Desliza para viajar en el tiempo →</p></Reveal>
          </section>

          <section id="sistemas" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-14 sm:px-6 sm:py-20">
            <SectionHead kicker="🗺️ Sistemas de e-learning" title="El mapa completo" sub="Cuatro grandes columnas sostienen un buen sistema. Pasa el cursor o toca cada tarjeta: se eleva para que la explores." emoji="🧭" />
            <Reveal className="mt-10"><figure className="game-card overflow-hidden p-3 sm:p-5"><img src={mapaUrl} alt="Mapa Sistema de E-learning" className="w-full rounded-[14px] object-contain" /><figcaption className="px-2 pb-2 pt-4 text-center text-sm font-bold text-[var(--muted)] [overflow-wrap:anywhere]">Mapa: <strong>Sistema de E-learning</strong> · Plataforma, contenido, servicios e interacción trabajan juntos.</figcaption></figure></Reveal>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{sistemas.map(s => <Reveal key={s.title}><article className="game-card h-full p-5"><div className="flex h-14 w-14 items-center justify-center rounded-2xl border-[3px] border-[#171233] text-3xl text-white" style={{ background: s.color }}>{s.emoji}</div><h3 className="mt-4 text-xl font-extrabold leading-tight [overflow-wrap:anywhere]">{s.title}</h3><ul className="mt-4 space-y-2">{s.items.map(item => <li key={item} className="flex gap-2 rounded-xl bg-[#F6F5FF] px-3 py-2 text-sm font-bold text-[#171233] [overflow-wrap:anywhere]"><span>✓</span><span>{item}</span></li>)}</ul></article></Reveal>)}</div>
            <Reveal><details className="mt-5 rounded-[20px] border-[3px] border-[#171233] bg-[#EDEBFF] p-5 shadow-[5px_5px_0_#C4B5FD]"><summary className="flex items-center justify-between gap-3 text-left font-black text-[#5B21B6]"><span>💡 ¿Qué hace que un sistema funcione de verdad?</span><span className="text-xl">＋</span></summary><p className="mt-3 font-semibold text-slate-600 [overflow-wrap:anywhere]">Cuando la tecnología es fácil, el contenido tiene sentido, los servicios acompañan y la interacción mantiene viva la comunidad, el aprendizaje florece.</p></details></Reveal>
          </section>

          <section id="quiz" className="scroll-mt-24 bg-[#EDEBFF] py-14 sm:py-20">
            <div className="mx-auto max-w-5xl px-4 sm:px-6">
              <SectionHead kicker="🧩 Quiz rápido" title="¿Cuánto has aprendido?" sub="Tres preguntas, feedback al instante y sin nota ni presión. ¡A jugar!" emoji="🎮" />
              <Reveal className="mt-8 flex flex-wrap items-center justify-between gap-2 rounded-[20px] border-[3px] border-[#171233] bg-white px-5 py-3 shadow-[5px_5px_0_#C4B5FD]"><span className="font-black">⭐ Marcador: {score} / 3</span><span className="rounded-full bg-[#EDEBFF] px-3 py-1 text-xs font-black text-[#5B21B6]">Respondidas: {answered} / 3</span><button onClick={resetQuiz} className="token-btn bg-[#F6F5FF] px-4 py-2 text-xs font-black">↻ Repetir</button></Reveal>
              <div className="mt-5 space-y-4">{quizData.map((item, qi) => <Reveal key={item.q}><article className="game-card p-5 sm:p-6"><div className="flex items-start gap-3"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border-2 border-[#171233] bg-[#FFE45E] text-2xl">{item.emoji}</span><div><span className="text-xs font-black tracking-widest text-[#7C3AED]">PREGUNTA {qi + 1}</span><h3 className="text-xl font-extrabold [overflow-wrap:anywhere] sm:text-2xl">{item.q}</h3></div></div><div className="mt-4 grid gap-2 sm:grid-cols-3">{item.options.map((opt, oi) => { const picked = answers[qi] === oi; const isCorrect = oi === item.answer; const revealed = answers[qi] !== null; const style = picked ? (isCorrect ? "border-[#0F766E] bg-[#CCFBF1] text-[#0F766E]" : "border-rose-500 bg-rose-100 text-rose-800") : revealed && isCorrect ? "border-[#0F766E] bg-[#CCFBF1]" : "border-[#171233] bg-white"; return <button key={opt} disabled={answers[qi] !== null} onClick={() => choose(qi, oi)} className={`quiz-option rounded-2xl border-[3px] px-4 py-3 text-left text-sm font-extrabold ${style} disabled:cursor-default`}>{picked ? (isCorrect ? "✅ " : "❌ ") : revealed && isCorrect ? "✅ " : ""}{opt}</button>; })}</div>{answers[qi] !== null && <p className={`mt-4 rounded-2xl border-2 border-[#171233] px-4 py-3 text-sm font-bold ${answers[qi] === item.answer ? "bg-[#CCFBF1] text-[#0F766E]" : "bg-amber-100 text-amber-900"}`}>{answers[qi] === item.answer ? "🎉 ¡Correcto! " : "💡 Casi… "}{item.why}</p>}</article></Reveal>)}</div>
              {showResult && <Reveal><div className="mt-5 rounded-[20px] border-[3px] border-[#171233] bg-[#171233] p-6 text-center text-white shadow-[6px_6px_0_#C4B5FD]"><div className="text-5xl">{score === 3 ? "🏆" : score === 2 ? "🌟" : "💪"}</div><h3 className="mt-2 text-2xl font-extrabold">Has conseguido {score} de 3</h3><p className="mt-1 font-semibold text-white/80">{score === 3 ? "¡Increíble! Dominas el ecosistema." : score === 2 ? "¡Muy bien! Solo falta un pasito." : "Buen comienzo: vuelve a las tarjetas y prueba otra vez."}</p><button onClick={() => go("inicio")} className="token-btn mt-4 bg-white px-6 py-3 text-sm font-black text-[#171233]">Volver al inicio ↑</button></div></Reveal>}
            </div>
          </section>
        </>)}

        {mode === "wiki" && (
          <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
            <SectionHead kicker="📖 Modo Wiki · Colección" title="La wiki del e-learning" sub="Toca una ficha para girarla y abrir su definición, ejemplo y «¿Sabías que?». Filtra por categoría o por letra. ¡Colecciónalas todas!" emoji="🔎" />
            <div className="mt-8 flex flex-wrap gap-3">
              <button onClick={randomWiki} className="token-btn bg-gradient-to-r from-[#FFE45E] to-[#FF6B9D] px-6 py-3 text-sm font-black text-[#171233]">🎲 Ficha al azar</button>
              <span className="rounded-full border-[3px] border-[#171233] bg-white px-4 py-3 text-sm font-black shadow-[3px_3px_0_#C4B5FD]">Mostrando {wikiFiltered.length} de 24 fichas</span>
              {selectedWiki && <span className="rounded-full bg-[#CCFBF1] px-4 py-3 text-sm font-black text-[#0F766E]">Abierto: {selectedWiki.term}</span>}
            </div>
            <div className="mt-5 rounded-[20px] border-[3px] border-[#171233] bg-white p-3 shadow-[4px_4px_0_#C4B5FD]"><p className="px-2 text-xs font-black uppercase tracking-widest">Rareza · <span className="text-[#0F766E]">■ Común</span> · <span className="text-[#7C3AED]">■ Rara</span> · <span className="text-[#FF6B9D]">■ Épica</span></p><div className="mt-2 flex flex-wrap gap-2" aria-label="Filtrar por categoría">{wikiCats.map(c => <button key={c} onClick={() => setWikiCat(c)} aria-pressed={wikiCat === c} title={`Filtrar por ${c}`} className={`rounded-full border-2 px-4 py-2 text-sm font-black ${wikiCat === c ? "border-[#171233] bg-[#171233] text-white" : "border-[#171233] bg-[#F6F5FF]"}`}>{c}</button>)}</div></div>
            <div className="mt-6 grid gap-6 lg:grid-cols-[220px_1fr]">
              <aside className="game-card h-fit p-5 lg:sticky lg:top-40">
                <h3 className="font-black">📚 Índice A–Z</h3><p className="mt-1 text-xs font-bold text-[var(--muted)]">Toca una letra para filtrar.</p>
                <div className="mt-4 flex flex-wrap gap-2">{["Todas", ...azLetters].map(L => <button key={L} onClick={() => setWikiLetter(L)} aria-pressed={wikiLetter === L} className={`h-10 min-w-10 rounded-xl border-2 px-2 text-sm font-black ${wikiLetter === L ? "border-[#171233] bg-[#7C3AED] text-white" : "border-[#171233] bg-[#F6F5FF]"}`}>{L === "Todas" ? "Todo" : L}</button>)}</div>
                <div className="mt-5 rounded-2xl border-2 border-[#171233] bg-[#EDEBFF] p-4"><p className="text-sm font-black text-[#5B21B6]">💡 Consejo de juego</p><p className="mt-1 text-sm font-semibold text-slate-600">Usa el buscador de arriba para encontrar términos y cursos a la vez.</p></div>
              </aside>
              <div>
                {wikiFiltered.length === 0 ? <div className="game-card p-8 text-center"><p className="text-4xl">🔍</p><h3 className="mt-2 text-xl font-extrabold">Sin resultados</h3><p className="mt-1 font-semibold text-[var(--muted)]">Prueba otra palabra, otra letra o la categoría «Todas».</p><button onClick={() => { setQuery(""); setWikiCat("Todas"); setWikiLetter("Todas"); }} className="token-btn mt-4 bg-[#7C3AED] px-5 py-3 text-sm font-black text-white">Limpiar filtros</button></div> : <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{wikiFiltered.map((t, idx) => { const r = rarityOf(idx); const globalIdx = wikiTerms.indexOf(t); return <button key={t.term} onClick={() => setSelectedWiki(t)} title={`Abrir ficha ${t.term} · ${r.label}`} className="game-card relative overflow-hidden p-5 text-left" style={{borderColor:r.color}}><div className="absolute inset-x-0 top-0 h-1.5" style={{background:r.color}} /><div className="flex items-start justify-between"><span className="text-4xl">{t.emoji}</span><span className="flex flex-col items-end gap-1"><span className="rounded-full px-2 py-1 text-[10px] font-black text-white" style={{background:r.color}}>★ {r.label}</span><span className="rounded-full px-3 py-1 text-[11px] font-black text-white" style={{ background: catColor(t.cat) }}>{t.cat}</span></span></div>{globalIdx < 3 && <span className="absolute left-3 top-14 rotate-[-8deg] rounded-full bg-[#FF6B9D] px-2 py-1 text-[10px] font-black text-white shadow">¡NUEVA!</span>}<h3 className="mt-4 text-2xl font-extrabold [overflow-wrap:anywhere]">{t.term}</h3><p className="mt-1 text-xs font-black text-[var(--muted)]">FICHA Nº {String(globalIdx+1).padStart(2,"0")} / 24</p><p className="mt-2 line-clamp-3 min-h-[60px] text-sm font-semibold leading-relaxed text-[var(--muted)] [overflow-wrap:anywhere]">{t.def}</p><span className="mt-4 inline-block rounded-full border-2 border-[#171233] bg-[#FFE45E] px-3 py-1 text-xs font-black">🃏 Girar ficha →</span></button>; })}</div>}
              </div>
            </div>
          </section>
        )}

        {mode === "cursos" && (
          <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
            <SectionHead kicker="🎓 Modo Cursos · Mapa de niveles" title="Cuatro mundos, paso a paso" sub="Completa las lecciones, supera el mini-quiz y consigue tu diploma animado. Tu progreso se guarda." emoji="📚" />
            <div id="mi-progreso" className="mx-auto mt-8 max-w-4xl scroll-mt-48 rounded-[20px] border-[3px] border-[#171233] bg-[#171233] p-5 text-white shadow-[6px_6px_0_#C4B5FD] sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-xl font-extrabold">🗺️ Progreso total</h3><span className="rounded-full bg-white/15 px-3 py-1 text-sm font-black">{completed.length}/{totalLessons} lecciones · {totalPct}%</span></div>
              <div className="mt-3 h-5 overflow-hidden rounded-full border-2 border-white/30 bg-black/30"><div className="h-full rounded-full bg-gradient-to-r from-[#7C3AED] via-[#FF6B9D] to-[#2DD4BF] transition-all" style={{ width: `${totalPct}%` }} /></div>
              <p className="mt-3 text-sm font-semibold text-white/85">{saveMsg} · ⭐ {points} puntos · Medalla: {medal}</p>
              {nextMedal && <p className="mt-1 text-sm font-bold text-[#FFE45E]">Te faltan {nextMedal.at - points} puntos para la medalla {nextMedal.name}.</p>}
            </div>
            <div className="mt-6 grid gap-6 md:grid-cols-2">{courseFiltered.map(c => {
              const doneCount = c.lessons.filter((_, i) => completed.includes(`${c.id}-${i}`)).length; const pct = Math.round((doneCount / c.lessons.length) * 100); const isOpen = openCourse === c.id; const finished = doneCount === c.lessons.length; const quizPassed = courseQuizDone.includes(c.id);
              return <article key={c.id} id={`curso-${c.id}`} className="game-card relative scroll-mt-48 overflow-hidden p-5 sm:p-6">
                {showConfetti && <Confetti/>}
                <div className="flex items-start justify-between gap-3"><span className="text-5xl">{c.emoji}</span><span className="rounded-full border-2 border-[#171233] px-3 py-1 text-xs font-black text-white" style={{ background: c.color }}>{c.num}</span></div>
                <h3 className="mt-3 text-2xl font-extrabold [overflow-wrap:anywhere]">{c.title}</h3><p className="mt-2 text-sm font-semibold text-[var(--muted)] [overflow-wrap:anywhere]">{c.desc}</p>
                <div className="mt-4 flex items-center justify-between text-xs font-black"><span>🪙 {doneCount}/{c.lessons.length} lecciones</span><span>{pct}% · +100 pts con el quiz</span></div>
                <div className="mt-1 h-4 overflow-hidden rounded-full border-2 border-[#171233] bg-[#F6F5FF]"><div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: c.color }} /></div>
                <div className="mt-3 flex flex-wrap gap-2"><span className={`rounded-full border-2 px-3 py-1 text-xs font-black ${finished ? "border-[#0F766E] bg-[#CCFBF1] text-[#0F766E]" : "border-[#171233] bg-amber-100 text-amber-800"}`}>{finished ? "✅ Mundo completado" : "📖 En curso"}</span><span className={`rounded-full border-2 px-3 py-1 text-xs font-black ${quizPassed ? "border-[#5B21B6] bg-[#EDEBFF] text-[#5B21B6]" : "bg-white text-slate-600"}`}>{quizPassed ? "🏅 Mini-quiz superado" : "🧩 Mini-quiz pendiente"}</span></div>
                <button onClick={() => setOpenCourse(isOpen ? null : c.id)} aria-expanded={isOpen} className="token-btn mt-4 w-full py-3 text-sm font-black text-white" style={{ background: c.color }}>{isOpen ? "Ocultar niveles ↑" : "Abrir mundo y niveles →"}</button>
                {isOpen && <div className="mt-6">
                  <p className="text-center text-xs font-black uppercase tracking-widest text-[var(--muted)]">Camino en zigzag · toca un nodo para ver la lección</p>
                  <div className="mt-4 space-y-2">
                  {c.lessons.map((l, li) => { const key = `${c.id}-${li}`; const done = completed.includes(key); const locked = li>0 && !completed.includes(`${c.id}-${li-1}`); const isActive = activeLesson===key; const offsets = ["sm:ml-0","sm:ml-12","sm:ml-24","sm:ml-8"]; return <div key={key} className={offsets[li%4]}><div className="flex items-center gap-3"><button onClick={()=>setActiveLesson(isActive?null:key)} title={locked?`Nivel ${li+1} bloqueado: completa el anterior`:`Nivel ${li+1}: ${l.title}`} className={`level-node relative grid h-16 w-16 shrink-0 place-items-center rounded-full border-[3px] text-2xl font-black shadow-[3px_3px_0_#C4B5FD] ${done ? "bg-[#FFE45E] border-[#171233]" : locked ? "bg-slate-200 border-slate-400 text-slate-500" : "bg-white border-[#171233]"}`}>{locked ? "🔒" : done ? "⭐" : l.title[0]}</button><div className="min-w-0 flex-1"><p className="text-xs font-black tracking-widest" style={{color:c.color}}>NIVEL {li+1} {locked?"· BLOQUEADO":done?"· ¡SUPERADO!":"· DISPONIBLE"}</p><h4 className="font-extrabold leading-tight [overflow-wrap:anywhere]">{l.title}</h4></div>{done && <span className="shrink-0 text-xl">✅</span>}</div>
                  {isActive && <div className={`mt-3 rounded-2xl border-2 p-4 ${done ? "border-[#0F766E] bg-[#CCFBF1]" : "border-[#171233] bg-[#F6F5FF]"}`}><ul className="space-y-1">{l.bullets.map(b => <li key={b} className="flex gap-2 text-sm font-semibold text-slate-600 [overflow-wrap:anywhere]"><span>•</span><span>{b}</span></li>)}</ul><p className="mt-3 rounded-xl border-2 border-[#171233] bg-white p-3 text-sm font-bold"><span className="text-[#7C3AED]">Ejemplo:</span> {l.example}</p><p className="mt-2 rounded-xl bg-amber-100 p-3 text-sm font-bold text-amber-900">💡 Mini-retro: {l.retro}</p><button onClick={() => toggleLesson(key)} className={`token-btn mt-3 w-full py-3 text-sm font-black ${done ? "bg-[#2DD4BF] text-[#171233]" : "bg-[#171233] text-white"}`}>{done ? "✓ Completada — Toca para desmarcar" : "Marcar como completada + confeti 🎉"}</button></div>}
                  </div>; })}
                  </div>
                  <div className="mt-5 rounded-2xl border-[3px] border-[#171233] bg-[#EDEBFF] p-4"><h4 className="font-extrabold">🧩 Mini-quiz del mundo · 3 preguntas</h4><p className="mt-1 text-sm font-semibold text-slate-600">Necesitas 2 aciertos para la insignia. Da +100 puntos.</p>
                    {c.quiz.map((item, qi) => { const picked = (courseQuiz[c.id] || [])[qi]; return <div key={item.q} className="mt-4 rounded-xl border-2 border-[#171233] bg-white p-3"><p className="font-extrabold [overflow-wrap:anywhere]">{qi + 1}. {item.q}</p><div className="mt-2 grid gap-2">{item.options.map((opt, oi) => { const isCorrect = oi === item.answer; const style = picked === null || picked === undefined ? "border-slate-300" : picked === oi ? (isCorrect ? "border-[#0F766E] bg-[#CCFBF1]" : "border-rose-500 bg-rose-100") : picked !== null && isCorrect ? "border-[#0F766E] bg-[#CCFBF1]" : "border-slate-300"; return <button key={opt} disabled={picked !== null && picked !== undefined} onClick={() => courseQuizAnswer(c.id, qi, oi)} className={`rounded-xl border-2 px-3 py-2 text-left text-sm font-bold ${style}`}>{opt}</button>; })}</div>{picked !== null && picked !== undefined && <p className="mt-2 text-sm font-bold text-slate-600">{item.why}</p>}</div>; })}
                    {courseQuiz[c.id]?.every(v => v !== null) && <p className="mt-3 rounded-xl bg-white p-3 text-center font-black">{courseQuiz[c.id].reduce((a, v, i) => a + (v === c.quiz[i].answer ? 1 : 0), 0)} / 3 aciertos {courseQuizDone.includes(c.id) ? "· ¡Insignia conseguida! 🏅" : "· Prueba a repasar y vuelve a intentarlo con «Repetir quiz»."}</p>}
                    <button onClick={() => setCourseQuiz({ ...courseQuiz, [c.id]: Array(c.quiz.length).fill(null) })} className="token-btn mt-3 bg-white px-4 py-2 text-xs font-black">↻ Repetir quiz</button>
                  </div>
                  {finished && <div className="mt-5 rounded-2xl border-[3px] border-[#171233] bg-gradient-to-br from-[#FFE45E] via-[#FFB86B] to-[#FF6B9D] p-5 text-center text-[#171233] shadow-lg" style={{ animation: "pop .6s ease both" }}><div className="text-5xl">🎉 🎊 🏆 🎊 🎉</div><h4 className="mt-2 text-2xl font-extrabold">¡Diploma de {c.title}!</h4><p className="mt-1 text-sm font-bold">Has completado todas las lecciones. {quizPassed ? "Y superaste el mini-quiz. ¡Eres una estrella!" : "Completa el mini-quiz para la insignia."}</p><button onClick={() => setDiploma(c.id)} className="token-btn mt-3 bg-[#171233] px-5 py-3 text-sm font-black text-white">🎓 Ver diploma animado</button></div>}
                </div>}
              </article>; })}
            </div>
            {courseFiltered.length === 0 && <div className="game-card mt-6 p-8 text-center"><p className="text-4xl">🔍</p><h3 className="mt-2 text-xl font-extrabold">Ningún curso coincide con “{query}”.</h3><button onClick={() => setQuery("")} className="token-btn mt-3 bg-[#7C3AED] px-5 py-3 text-sm font-black text-white">Limpiar búsqueda</button></div>}
          </section>
        )}

        {mode === "juegos" && (
          <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
            <SectionHead kicker="🎮 Modo Juegos · Sala Arcade" title="Juega, aprende y suma" sub="Cuatro cabinas de verdad, con puntos, niveles y marcador. Tus puntos se guardan." emoji="🏆" />
            <div id="ranking" className="mx-auto mt-8 max-w-4xl scroll-mt-48 rounded-[20px] border-[3px] border-[#171233] bg-[#171233] p-5 text-white shadow-[6px_6px_0_#C4B5FD] sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-xl font-extrabold">🏆 Tabla de puntos</h3><span className="text-3xl font-black text-[#FFE45E]">⭐ {points}</span></div>
              <div className="mt-4 grid gap-2 sm:grid-cols-3 text-center">{[{ m: "Bronce 🥉", at: 200 }, { m: "Plata 🥈", at: 600 }, { m: "Oro 🥇", at: 1200 }].map(x => <div key={x.m} className={`rounded-2xl border-2 p-3 font-black ${points >= x.at ? "border-[#FFE45E] bg-[#FFE45E] text-[#171233]" : "border-white/20 bg-white/10 text-white/80"}`}>{x.m}<div className="text-xs">{x.at} puntos</div></div>)}</div>
              <p className="mt-3 text-sm font-bold">Tu medalla actual: {medal} · {saveMsg}</p>
              {!confirmReset ? <button onClick={() => setConfirmReset(true)} className="token-btn mt-3 bg-white px-5 py-3 text-sm font-black text-[#171233]">↻ Reiniciar puntos</button> : <div className="mt-3 flex flex-wrap items-center gap-2"><span className="font-bold">¿Seguro que quieres poner los puntos a 0?</span><button onClick={() => { setPoints(0); saveProgress(completed, 0); setConfirmReset(false); }} className="token-btn bg-[#FF6B9D] px-4 py-2 text-sm font-black text-white">Sí, reiniciar</button><button onClick={() => setConfirmReset(false)} className="token-btn bg-white px-4 py-2 text-sm font-black text-[#171233]">Cancelar</button></div>}
            </div>

            <div className="mt-6 flex flex-wrap gap-2" aria-label="Elegir juego">{[{ id: "relampago", label: "⚡ Quiz Relámpago", color: "bg-[#FFE45E] text-[#171233]" }, { id: "memoria", label: "🧠 Memoria", color: "bg-[#0F766E] text-white" }, { id: "clasifica", label: "🗂️ Arrastra y Clasifica", color: "bg-[#7C3AED] text-white" }, { id: "ahorcado", label: "🔤 Ahorcado", color: "bg-[#FF6B9D] text-white" }].map(g => <button key={g.id} onClick={() => setGameTab(g.id as typeof gameTab)} aria-pressed={gameTab === g.id} title={g.label} className={`token-btn px-4 py-3 text-sm font-black ${gameTab === g.id ? g.color + " scale-105" : "bg-white"}`}>{g.label}</button>)}</div>

            {gameTab === "relampago" && <div className="arcade mt-5 bg-[#FFE45E]"><div className="flex items-center justify-between px-4 py-3"><span className="font-black text-[#171233]">🕹️ CABINA 01</span><span className="blink rounded-full bg-black px-3 py-1 text-xs font-black text-[#FFE45E]">● EN JUEGO</span></div><div className="bg-white p-4 sm:p-6"><div className="arcade-screen p-5"><h3 className="text-2xl font-extrabold">⚡ Quiz Relámpago</h3><p className="mt-1 font-semibold text-[var(--muted)]">10 preguntas aleatorias · 20 segundos por pregunta · +100 puntos por acierto y bonus por racha.</p>
              {!lq.started ? <button onClick={startLightning} className="token-btn mt-4 bg-[#FFE45E] px-7 py-4 font-black text-[#171233]">▶ Empezar partida</button> : lq.done ? <div className="mt-4 rounded-2xl bg-amber-50 p-5 text-center"><div className="text-5xl">🏆</div><h4 className="mt-2 text-2xl font-extrabold">Partida terminada</h4><p className="font-bold text-slate-600">Puntos en esta partida: {lq.score} · Mejor racha: {lq.best}</p><button onClick={startLightning} className="token-btn mt-4 bg-[#FFE45E] px-6 py-3 font-black text-[#171233]">↻ Jugar otra vez</button></div> : <div className="mt-4"><div className="flex flex-wrap justify-between gap-2 font-black"><span>Pregunta {lq.idx + 1} / 10</span><span className={lq.time <= 5 ? "text-rose-600" : ""}>⏱️ {lq.time}s</span><span>⭐ {lq.score} · 🔥 Racha {lq.streak}</span></div><div className="mt-2 h-3 overflow-hidden rounded-full border-2 border-[#171233] bg-slate-100"><div className="h-full bg-[#FFE45E] transition-all" style={{ width: `${(lq.time / 20) * 100}%` }} /></div><h4 className="mt-4 text-xl font-extrabold [overflow-wrap:anywhere]">{lq.list[lq.idx]?.q}</h4><div className="mt-3 grid gap-2 sm:grid-cols-3">{lq.list[lq.idx]?.options.map((opt, oi) => { const picked = lq.picked === oi; const isCorrect = oi === lq.list[lq.idx].answer; const style = lq.picked === null ? "border-[#171233]" : picked ? (isCorrect ? "border-[#0F766E] bg-[#CCFBF1]" : "border-rose-500 bg-rose-100") : isCorrect ? "border-[#0F766E] bg-[#CCFBF1]" : "border-[#171233]"; return <button key={opt} disabled={lq.picked !== null} onClick={() => answerLightning(oi)} className={`rounded-2xl border-[3px] bg-white px-4 py-3 text-left font-bold ${style}`}>{opt}</button>; })}</div>{lq.picked !== null && <p className="mt-3 font-bold">{lq.picked === lq.list[lq.idx].answer ? "🎉 ¡Correcto! + puntos" : "💡 La respuesta correcta está marcada en verde."}</p>}</div>}
            </div><div className="flex justify-center gap-3 py-4"><span className="h-10 w-10 rounded-full border-[3px] border-[#171233] bg-[#FF6B9D]" /><span className="h-10 w-10 rounded-full border-[3px] border-[#171233] bg-[#7C3AED]" /><span className="h-10 w-10 rounded-full border-[3px] border-[#171233] bg-[#FFE45E]" /></div></div></div>}

            {gameTab === "memoria" && <div className="arcade mt-5 bg-[#0F766E] text-white"><div className="flex items-center justify-between px-4 py-3"><span className="font-black">🕹️ CABINA 02</span><span className="blink rounded-full bg-black px-3 py-1 text-xs font-black text-[#2DD4BF]">● EN JUEGO</span></div><div className="bg-white p-4 text-[#171233] sm:p-6"><div className="arcade-screen p-5"><h3 className="text-2xl font-extrabold">🧠 Memoria E-Learning</h3><p className="mt-1 font-semibold text-[var(--muted)]">Encuentra las 8 parejas término ↔ definición. Cada pareja da +50 puntos.</p>
              <div className="mt-4 flex flex-wrap gap-3 font-black"><span>Intentos: {mem.tries}</span><span>Tiempo: {mem.seconds}s</span><span>Parejas: {mem.matched.length / 2} / 8</span>{!mem.started || mem.done ? <button onClick={startMemory} className="token-btn bg-[#0F766E] px-5 py-2 text-sm font-black text-white">{mem.done ? "↻ Jugar otra vez" : "▶ Empezar"}</button> : null}</div>
              {mem.done && <div className="mt-4 rounded-2xl border-2 border-[#0F766E] bg-[#CCFBF1] p-4 text-center font-black text-[#0F766E]">🎉 ¡Todas las parejas! {mem.tries} intentos · {mem.seconds} segundos · +400 puntos en total si las encontraste todas.</div>}
              {mem.started && <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">{mem.cards.map(c => { const open = mem.flipped.includes(c.id) || mem.matched.includes(c.id); return <button key={c.id} onClick={() => flipCard(c.id)} title={open?c.text:"Girar carta"} className={`min-h-24 rounded-2xl border-[3px] p-3 text-center font-extrabold [overflow-wrap:anywhere] ${open ? (mem.matched.includes(c.id) ? "border-[#0F766E] bg-[#CCFBF1]" : "border-[#7C3AED] bg-[#EDEBFF]") : "border-[#171233] bg-[#F6F5FF]"}`}><span className="block text-[11px] uppercase tracking-widest text-slate-400">{open ? c.kind : "❓"}</span><span className="mt-1 block text-sm">{open ? c.text : "Toca para girar"}</span></button>; })}</div>}
            </div><div className="flex justify-center gap-3 py-4"><span className="h-10 w-10 rounded-full border-[3px] border-[#171233] bg-[#FFE45E]" /><span className="h-10 w-10 rounded-full border-[3px] border-[#171233] bg-white" /></div></div></div>}

            {gameTab === "clasifica" && <div className="arcade mt-5 bg-[#7C3AED] text-white"><div className="flex items-center justify-between px-4 py-3"><span className="font-black">🕹️ CABINA 03</span><span className="blink rounded-full bg-black px-3 py-1 text-xs font-black text-[#C4B5FD]">● EN JUEGO</span></div><div className="bg-white p-4 text-[#171233] sm:p-6"><div className="arcade-screen p-5"><h3 className="text-2xl font-extrabold">🗂️ Arrastra y Clasifica</h3><p className="mt-1 font-semibold text-[var(--muted)]">Cada acierto da +30 puntos. Puedes tocar un concepto y luego su caja, o arrastrarlo.</p>
              <div className="mt-4 flex flex-wrap gap-2"><span className="rounded-full bg-[#CCFBF1] px-3 py-1 text-sm font-black text-[#0F766E]">✅ Aciertos: {classState.correct}</span><span className="rounded-full bg-rose-100 px-3 py-1 text-sm font-black text-rose-700">❌ Errores: {classState.wrong}</span><span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-black">Quedan: {classState.remaining.length}</span><button onClick={resetClassify} className="token-btn bg-[#171233] px-4 py-1 text-sm font-black text-white">↻ Reiniciar</button></div>
              <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm font-bold">{classState.msg}</p>
              <div className="mt-4 flex flex-wrap gap-2">{classState.remaining.map(item => <button key={item.label} draggable onDragStart={e => e.dataTransfer.setData("text/plain", item.label)} onClick={() => setClassState(s => ({ ...s, selected: item.label, msg: `Has elegido «${item.label}». Ahora toca su caja.` }))} className={`rounded-full border-2 px-4 py-2 text-sm font-black ${classState.selected === item.label ? "border-[#171233] bg-[#7C3AED] text-white ring-4 ring-[#C4B5FD]" : "border-[#171233] bg-[#EDEBFF] text-[#5B21B6]"}`}>{item.label}</button>)}</div>
              {classState.remaining.length === 0 && <div className="mt-4 rounded-2xl bg-[#CCFBF1] p-4 text-center font-black text-[#0F766E]">🎉 ¡Clasificación completa! {classState.correct} aciertos y {classState.wrong} errores.</div>}
              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{["Plataforma", "Contenido", "Servicios", "Interactividad"].map(cat => <div key={cat} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); const label = e.dataTransfer.getData("text/plain"); if (label) assignClassify(cat, label); }} className="rounded-[20px] border-[3px] border-dashed border-[#171233] bg-[#F6F5FF] p-4"><h4 className="text-center font-extrabold">{cat}</h4><button onClick={() => assignClassify(cat)} className="token-btn mt-3 w-full bg-[#171233] py-2 text-xs font-black text-white">Soltar aquí / Asignar</button><ul className="mt-3 space-y-1">{classState.assigned.filter(a => a.cat === cat).map(a => <li key={a.label} className={`rounded-xl px-3 py-2 text-sm font-bold ${a.ok ? "bg-[#CCFBF1] text-[#0F766E]" : "bg-rose-100 text-rose-700"}`}>{a.ok ? "✅ " : "❌ "}{a.label}</li>)}</ul></div>)}</div>
            </div><div className="flex justify-center gap-3 py-4"><span className="h-10 w-10 rounded-full border-[3px] border-[#171233] bg-[#FFE45E]" /><span className="h-10 w-10 rounded-full border-[3px] border-[#171233] bg-[#FF6B9D]" /></div></div></div>}

            {gameTab === "ahorcado" && <div className="arcade mt-5 bg-[#FF6B9D] text-white"><div className="flex items-center justify-between px-4 py-3"><span className="font-black">🕹️ CABINA 04</span><span className="blink rounded-full bg-black px-3 py-1 text-xs font-black text-[#FF6B9D]">● EN JUEGO</span></div><div className="bg-white p-4 text-[#171233] sm:p-6"><div className="arcade-screen p-5"><h3 className="text-2xl font-extrabold">🔤 Ahorcado de Términos</h3><p className="mt-1 font-semibold text-[var(--muted)]">Adivina la palabra. Tienes 6 vidas. Acertar la palabra da +150 puntos.</p>
              <div className="mt-4 flex flex-wrap gap-3 font-black"><span>❤️ Vidas: {hang.lives} / 6</span><span>Intentos: {hang.guessed.length}</span><button onClick={newHang} className="token-btn bg-[#FF6B9D] px-4 py-2 text-sm font-black text-white">🎲 Palabra nueva</button></div>
              <p className="mt-4 rounded-2xl border-2 border-[#171233] bg-[#FFE4EE] p-4 font-bold">💡 Pista: {hangmanHints[hang.word]}</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">{hang.word.split("").map((ch, i) => <span key={i} className="grid h-12 w-10 place-items-center rounded-xl border-[3px] border-[#171233] bg-[#F6F5FF] text-2xl font-black sm:w-12">{hang.guessed.includes(ch) || hang.won !== null ? ch : "_"}</span>)}</div>
              {hang.won === true && <p className="mt-4 rounded-2xl bg-[#CCFBF1] p-4 text-center font-black text-[#0F766E]">🎉 ¡Palabra adivinada! +150 puntos</p>}
              {hang.won === false && <p className="mt-4 rounded-2xl bg-rose-100 p-4 text-center font-black">😅 Se acabaron las vidas. La palabra era «{hang.word}». ¡Prueba con otra!</p>}
              <div className="mt-5 flex flex-wrap justify-center gap-1.5">{letters.map(L => { const used = hang.guessed.includes(L); const good = used && hang.word.includes(L); return <button key={L} disabled={used || hang.won !== null} onClick={() => guessHang(L)} className={`h-11 w-9 rounded-xl border-2 text-sm font-black sm:w-10 ${used ? (good ? "border-[#0F766E] bg-[#2DD4BF] text-[#171233]" : "border-rose-400 bg-rose-200 text-rose-700") : "border-[#171233] bg-[#F6F5FF] hover:bg-[#FFE4EE]"}`}>{L}</button>; })}</div>
            </div><div className="flex justify-center gap-3 py-4"><span className="h-10 w-10 rounded-full border-[3px] border-[#171233] bg-[#FFE45E]" /><span className="h-10 w-10 rounded-full border-[3px] border-[#171233] bg-[#7C3AED]" /></div></div></div>}
          </section>
        )}
        </div>
      </main>

      <footer className="relative overflow-hidden border-t-[3px] border-[#171233] bg-[#171233] px-4 py-14 text-center text-white sm:py-20">
        <div className="absolute left-[10%] top-[20%] text-3xl floaty">⭐</div><div className="absolute right-[12%] top-[30%] text-2xl floaty">🎲</div>
        <div className="relative mx-auto max-w-4xl"><div className="text-6xl">🎓🚀</div><h2 className="mt-4 text-[clamp(2.1rem,8vw,5.5rem)] font-extrabold leading-none [overflow-wrap:anywhere]">¡COMENCEMOS!</h2><p className="mx-auto mt-4 max-w-xl text-base font-semibold text-white/80 sm:text-lg [overflow-wrap:anywhere]">Planifica con sentido, conecta tu ecosistema y crea cursos donde aprender se sienta como una aventura.</p><div className="mt-7 flex flex-wrap justify-center gap-3"><button onClick={() => setModeAndTop("inicio")} className="token-btn bg-gradient-to-r from-[#FFE45E] to-[#FF6B9D] px-8 py-4 text-base font-black text-[#171233]">↑ Volver al mapa</button><button onClick={() => setModeAndTop("juegos")} className="token-btn bg-white px-7 py-4 text-base font-black text-[#171233]">🎮 Ir a los juegos</button></div><p className="mt-10 text-xs font-bold uppercase tracking-[0.2em] text-white/50">Gestión de Sistemas E-Learning · Aprender · Crear · Gestionar</p></div>
      </footer>

      {/* BOTTOM NAV — SOLO MÓVIL */}
      <nav className="fixed inset-x-0 bottom-0 z-50 border-t-[3px] border-[#FFE45E] bg-[#171233]/95 text-white shadow-[0_-8px_24px_rgba(0,0,0,.35)] backdrop-blur-md lg:hidden" aria-label="Menú inferior">
        <div className="bottom-nav-safe mx-auto grid max-w-xl grid-cols-4 items-end gap-1 px-2 pt-2">
          {[{ id: "inicio", label: "Inicio", emoji: "🏠", n: "1" }, { id: "wiki", label: "Wiki", emoji: "📖", n: "2" }, { id: "juegos", label: "Juegos", emoji: "🎮", n: "4" }, { id: "cursos", label: "Cursos", emoji: "🎓", n: "3" }].map(m => { const activeM = mode === m.id; const isPlay = m.id === "juegos"; return <button key={m.id} onClick={() => setModeAndTop(m.id as Mode)} aria-pressed={activeM} title={`${m.label} · Atajo ${m.n}`} className={`relative flex flex-col items-center gap-0.5 rounded-2xl px-1 pb-1 pt-1 text-center ${isPlay ? "-mt-7 rounded-t-full border-[3px] border-[#171233] bg-[#FF6B9D] px-2 pb-2 pt-3 text-[#171233] shadow-[0_8px_0_rgba(0,0,0,.35)]" : activeM ? "bg-white/15 text-[#FFE45E]" : "text-white/85"}`}><span className={isPlay ? "text-3xl leading-none" : "text-2xl leading-none"}>{m.emoji}</span><span className="text-[11px] font-black leading-none">{m.label}</span><span className={`rounded px-1 text-[9px] font-black ${isPlay ? "bg-[#171233] text-[#FFE45E]" : "bg-white/20"}`}>{m.n}</span>{activeM && !isPlay && <span className="h-1.5 w-1.5 rounded-full bg-[#FFE45E]" />}{activeM && isPlay && <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#171233] px-2 py-0.5 text-[8px] font-black text-white">● JUGANDO</span>}</button>; })}
        </div>
        <p className="pb-1 text-center text-[10px] font-bold text-white/70">⭐ Nv {level} · 🪙 {points} · 🔥 {completed.length} · {totalPct}% del campus</p>
      </nav>

      {selectedWiki && <div className="fixed inset-0 z-[80] overflow-y-auto bg-slate-900/70 pt-[max(1rem,var(--safe-area-inset-top))] pb-6 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={`Ficha de ${selectedWiki.term}`}>
        <div className="min-h-full flex items-center justify-center px-4"><div className="w-full max-w-2xl rounded-[24px] border-[4px] border-[#171233] bg-white p-6 text-[#171233] shadow-[8px_8px_0_#C4B5FD] sm:p-8" style={{animation:"pop .45s ease both"}}><div className="flex items-start justify-between gap-3"><span className="text-6xl">{selectedWiki.emoji}</span><button onClick={() => setSelectedWiki(null)} className="token-btn bg-[#F6F5FF] px-4 py-2 text-sm font-black">✕ Cerrar</button></div><span className="mt-4 inline-block rounded-full px-3 py-1 text-xs font-black text-white" style={{ background: catColor(selectedWiki.cat) }}>{selectedWiki.cat}</span><h3 className="mt-3 text-4xl font-extrabold [overflow-wrap:anywhere]">{selectedWiki.term}</h3><p className="mt-3 text-lg font-semibold leading-relaxed text-slate-600 [overflow-wrap:anywhere]">{selectedWiki.def}</p><div className="mt-5 rounded-2xl border-2 border-[#171233] bg-[#EDEBFF] p-4"><p className="font-black text-[#5B21B6]">📌 Ejemplo</p><p className="mt-1 font-semibold text-slate-600 [overflow-wrap:anywhere]">{selectedWiki.example}</p></div><div className="mt-3 rounded-2xl border-2 border-[#171233] bg-amber-50 p-4"><p className="font-black text-amber-800">🤔 ¿Sabías que?</p><p className="mt-1 font-semibold text-slate-600 [overflow-wrap:anywhere]">{selectedWiki.fact}</p></div><div className="mt-5 flex flex-wrap gap-2"><button onClick={randomWiki} className="token-btn bg-[#FFE45E] px-5 py-3 text-sm font-black text-[#171233]">🎲 Otra ficha al azar</button><button onClick={() => { setSelectedWiki(null); setModeAndTop("cursos"); }} className="token-btn bg-[#7C3AED] px-5 py-3 text-sm font-black text-white">Ir a Cursos →</button><button onClick={() => { setSelectedWiki(null); setModeAndTop("juegos"); }} className="token-btn bg-[#0F766E] px-5 py-3 text-sm font-black text-white">Ir a Juegos →</button></div></div></div>
      </div>}

      {diploma && <div className="fixed inset-0 z-[80] overflow-y-auto bg-slate-900/80 pt-[max(1rem,var(--safe-area-inset-top))] pb-6 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Diploma">
        <div className="min-h-full flex items-center justify-center px-4"><div className="w-full max-w-2xl rounded-[24px] border-8 border-[#FFE45E] bg-[#F6F5FF] p-6 text-center text-[#171233] shadow-2xl sm:p-8" style={{ animation: "pop .6s ease both" }}><div className="text-5xl">🎉 🎊 🎓 🎊 🎉</div><p className="mt-3 text-xs font-black uppercase tracking-[0.25em] text-amber-700">Diploma de logro</p><h3 className="mt-2 text-3xl font-extrabold [overflow-wrap:anywhere]">{courses.find(c => c.id === diploma)?.title}</h3><p className="mt-3 font-semibold text-slate-600">¡Felicidades! Completaste todas las lecciones de este curso y demostraste que sabes planificar, conectar y cuidar un ecosistema de aprendizaje.</p><div className="mt-5 text-6xl">🏆</div><p className="mt-2 font-black">⭐ {points} puntos · Medalla: {medal}</p><button onClick={() => setDiploma(null)} className="token-btn mt-5 bg-[#171233] px-7 py-3 font-black text-white">Cerrar diploma</button></div></div>
      </div>}
    </div>
  );
}

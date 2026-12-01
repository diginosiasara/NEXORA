# Visión y alcance
NEXORA es una plataforma E-Learning visual, accesible y asistida por IA, pensada para ser a la vez proyecto de portfolio técnico y producto funcional. Parte de dos materiales: el temario SSCE0145 *Gestión de sistemas e-learning* (4 unidades en PDF, con audio, vídeo e imágenes) y un prototipo React de campus visual con wiki, cursos y juegos.

## Módulos
| Módulo | Estado |
|---|---|
| Campus / panel personal (puntos, nivel, progreso, competencias) | Hecho |
| Wiki / Knowledge Center (24 fichas, 6 categorías, buscador, gestor para docentes) | Hecho |
| Academia (4 unidades, 14 lecciones, 12 preguntas, temario íntegro de 74 secciones) | Hecho |
| Juegos (quiz relámpago, memoria) | Hecho (otros juegos del prototipo original no migrados) |
| Tutor IA con RAG y origen citado | Hecho en simulador (extractivo u Ollama) |
| Usuarios, roles y panel docente | Hecho en simulador |
| Administración (usuarios, auditoría, reinicio) | Hecho en simulador |
| Analítica y aprendizaje adaptativo | Parcial (panel docente agregado) |
| Aplicación Oracle APEX | Pendiente |
| SCORM / xAPI / LTI / QTI | Pendiente |

## Decisiones de diseño
- Un modelo de datos y un contrato de API únicos; el simulador (SQLite) y Oracle son intercambiables.
- Puntos como libro inmutable; intentos de evaluación trazables; el cliente no decide puntuaciones.
- La IA responde solo con contexto recuperado y etiqueta su origen (CURSO, WIKI, IA, NO_VERIFICADO). Ningún agente puede modificar notas, matrículas ni certificados.
- Accesibilidad como requisito (objetivo WCAG 2.2 AA), no como añadido.

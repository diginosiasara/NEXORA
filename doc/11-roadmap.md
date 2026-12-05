# Roadmap
**1. Validar Oracle** (prioridad más alta): ejecutar `infrastructure/validate_oracle.sh`, corregir errores de compilación y de la prueba de humo, y completar privilegios del libro de puntos.
**2. Ampliar el gestor de cursos**: vincular el multimedia y mejorar el editor del temario (vista previa, formato enriquecido, importación desde PDF o Word). La importación y exportación de cursos en JSON y la edición del texto de las unidades ya existen.
**3. Frontend**: la estructura modular y las pruebas de interfaz ya existen ([13](13-desarrollo-frontend.md)). Pendiente: pruebas unitarias de funciones sueltas, módulos ES reales y una prueba en un navegador real.
**4. Contenido**: revisión editorial del temario extraído, confirmar la licencia y reproducir audio y vídeo en el campus.
**5. Aplicación Oracle APEX y ORDS** con el contrato de [04-api.md](04-api.md); migrar la lógica a `NX_PKG_*`.
**6. IA**: RAG vectorial con `VECTOR_DISTANCE`, agentes con herramientas limitadas, proveedores externos, modo híbrido y evaluación de la calidad de las respuestas.
**7. Cuestionarios con consecuencias**: corrección y bancos de preguntas solo en el servidor, preguntas aleatorias.
**8. Endurecimiento**: HTTPS, correo real para la recuperación de contraseñas, copias de seguridad, auditoría WCAG 2.2 AA con usuarios reales y revisión de seguridad externa.
**9. Estándares y analítica**: SCORM, xAPI/cmi5, LTI, QTI, recomendaciones y rutas adaptativas.

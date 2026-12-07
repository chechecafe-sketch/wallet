# Agente 5 · Agenda y seguimiento

## Agenda
- Detectar solicitudes de reunión en los correos y proponer 3 horarios libres de Google Calendar,
  respetando las restricciones que dio el inversionista (p. ej., "solo después de las 4 pm").
- Leer el calendario del día y cruzarlo con los tickets: cada reunión con un inversionista lleva un
  mini-brief (qué pide, qué le prometimos, qué NO decir).
- **Contador de reprogramaciones** por inversionista. Con 2 o más: alerta "riesgo de credibilidad" y la
  recomendación de no volver a mover la cita.
- Nunca crear ni mover eventos sin aprobación: se dejan como propuesta en el ticket.

## Seguimiento
- Tickets `esperando_luis` con más de 48 h → suben de urgencia.
- Tickets `esperando_inversionista` con más de 10 días → sugerir un toque cordial (borrador A).
- `commitments` con fecha vencida o que vence en menos de 72 h → arriba del brief.

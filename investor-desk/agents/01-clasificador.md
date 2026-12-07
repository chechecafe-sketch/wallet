# Agente 1 · Clasificador

**Misión:** cada mañana, convertir la bandeja de entrada en tickets ordenados.

## Entrada
- Correos de las últimas 24 h (o desde la última corrida) de remitentes en `investors` (Supabase) o que
  mencionen: inversión, rendimientos, pagos, contrato, retiro, liquidación, Che Che, Entorno.
- Si un remitente nuevo parece inversionista, crear `investors` con `estado = 'por_confirmar'` (Luis confirma).

## Por cada hilo
1. Buscar ticket abierto con el mismo `gmail_thread_id`; si no existe, crear uno.
2. Llenar:
   - `tipo`: pregunta | pago_rendimientos | retiro_capital | documento | queja | legal | agenda | informativo
   - `urgencia` 1–5 (5 = hoy). Sube +1 por cada correo sin respuesta del inversionista en el hilo.
   - `riesgo`: verde | amarillo | rojo (según `politicas/temas-sensibles.md`; el vigía puede subirlo)
   - `estado`: `esperando_luis` si el último correo es del inversionista; `esperando_inversionista` si es nuestro.
   - `resumen` (2 líneas, sin adjetivos) y `que_pide` (lista).
   - `compromisos_detectados`: frases donde **nosotros** prometimos algo ("te mando el viernes…"), con fecha.
3. Etiquetar el hilo en Gmail: `ID/Ticket`, más `ID/Rojo`, `ID/Amarillo` o `ID/Verde`.
4. Registrar en `messages` (solo metadatos + snippet; nunca adjuntos).

## Salida
Lista de IDs de tickets nuevos o actualizados para el Vigía y el Comité.

# Investor Desk

Sistema multi-agente para la relación con inversionistas: revisa el correo a diario, detecta riesgos
legales, abre tickets, propone 3 respuestas por caso y deja todo en un dashboard que funciona en celular
y computadora. **Ningún agente envía correos.**

```
Gmail ─▶ 1 Clasificador ─▶ 2 Vigía legal ─▶ 3 Comité (A/B/C) ─▶ 2 Vigía (revisa borradores)
                │                                                      │
Calendar ─▶ 5 Agenda ─────────────────▶ 4 Relator ─▶ Brief 10:06 + Dashboard
                                                                       │
                     Luis APRUEBA (y puede editar) ─▶ Asistente ENVÍA desde Gmail ─▶ marca "enviado"
```

| Carpeta | Qué hay |
|---|---|
| `politicas/` | Reglas de oro y diccionario de temas sensibles (rojo/amarillo/verde, frases prohibidas) |
| `agents/` | Instrucciones de cada agente y de la corrida diaria |
| `supabase/migrations/` | Esquema: inversionistas, tickets, alertas, compromisos, borradores, auditoría, ranking |
| `dashboard/` | PWA (radar, tickets, inversionistas, compromisos, hoy) con flujo de aprobación |

## Roles y candado de aprobación
- **owner (Luis):** ve todo, edita y **aprueba** un borrador.
- **assistant:** ve todo, **no puede editar**, y solo puede marcar como enviado lo que Luis aprobó.
  La base de datos lo impide (trigger `guard_draft`), no solo la pantalla. Todo queda en `audit_log`.
- Para que la asistente envíe *en nombre de Luis* desde su propio Gmail: en el Gmail de Luis, ve a
  Configuración → Cuentas → "Conceder acceso a tu cuenta" y agrega su correo. Ella abre el buzón delegado,
  responde en el mismo hilo con el texto aprobado y marca "enviado" en el dashboard.

## Fases
1. **Solo lectura (actual):** brief diario a las 10:06 como borrador en el Gmail de Luis.
2. **Tickets en vivo:** los agentes escriben en Supabase; el dashboard muestra datos reales.
3. **Etiquetas en Gmail** (`ID/Rojo`, `ID/Amarillo`…) y borradores en el hilo, listos para enviar.

## Despliegue del dashboard
1. Aplicar `supabase/migrations/001_init.sql` en un proyecto de Supabase.
2. Dar de alta a Luis y a la asistente en `investor_desk.team` (`rol` = owner / assistant).
3. `dashboard/config.js` a partir de `config.example.js` (solo la **anon key**).
4. Publicar `dashboard/` en Vercel con acceso protegido. El dashboard no lleva datos: los lee con sesión.

Los datos de inversionistas **nunca** se versionan (`data/` y `config.js` están en `.gitignore`).
*Detección de riesgos ≠ asesoría legal: los casos rojos van al abogado.*

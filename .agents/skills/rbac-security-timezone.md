# Sesión, RBAC y tiempo

Valida el actor en servidor con `GET /api/usuarios/me`. Las vistas usan roles Ciudadano, Inspector y Administrador del contrato. Autoriza los casos por permiso, propietario, asignación y centro con la API. El contexto React refleja la sesión. Prohíbe confiar en controles ocultos, claims editables o roles contenidos en los diseños. Conserva cookies HttpOnly Secure en producción, comprobación de Origin, refresh deduplicado y revocación. Evita credenciales, JWT, PII y hashes sensibles en logs.

Usa `Retry-After` si existe y distingue bloqueo de cuenta de cuota HTTP. Presenta expiración y revocación según el servidor y registra actividad por interacción real.

Aplica [identidad, sesión y día civil](../memories/domain-invariants-srs-backend.md). En cliente, expresa previews como consultivos y conserva veredictos, plazos y verificaciones autoritativas del servidor.

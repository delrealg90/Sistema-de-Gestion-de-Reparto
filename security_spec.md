# Security Specification: Sistema de Gestión de Reparto

## 1. Data Invariants
- **Identity Isolation**: A user's profile stored under `/usuarios/{usuarioId}` can ONLY be read and modified by the authentic user matching `request.auth.uid == usuarioId`.
- **Path Variable Hardening**: Document IDs across `config`, `tiendas`, `repartos`, and `usuarios` must strictly match regex `^[a-zA-Z0-9_\\-]+$` and not exceed 128 characters to prevent path traversal and resource exhaustion.
- **Strict Typing & Boundaries**:
  - `config`: `nombreTortilleria` string (max 100 chars), numeric prices >= 0, drivers/routes lists with max size 100.
  - `tiendas`: `nombre` string (max 120 chars), `precioBase` number >= 0, `activo` boolean.
  - `repartos`: `fecha` string (max 20 chars), `repartidor` string (max 80 chars), `ruta` string (max 80 chars), `filas` list with size <= 300, numeric monetary totals >= 0.
  - `usuarios`: `email` string (max 120 chars), `nombre` string (max 100 chars), `role` string, `pin` string (max 10 chars).
- **No Blanket Anonymous Writes**: All create, update, and delete actions require an authenticated session (`request.auth != null`).

---

## 2. The "Dirty Dozen" Hostile Payloads
1. **Payload 1 (Unauthenticated Config Modification)**: Anonymous client attempts `setDoc` on `/config/general`. *Expect: PERMISSION_DENIED*.
2. **Payload 2 (Cross-User Profile Read / PII Theft)**: Attacker with UID `user_b` requests `getDoc` on `/usuarios/user_a`. *Expect: PERMISSION_DENIED*.
3. **Payload 3 (Cross-User Profile Overwrite)**: Attacker with UID `user_b` attempts `setDoc` on `/usuarios/user_a`. *Expect: PERMISSION_DENIED*.
4. **Payload 4 (Doc ID Poisoning / Junk Length)**: Request targeted at `/tiendas/{id}` with a 2,000-character random string ID. *Expect: PERMISSION_DENIED*.
5. **Payload 5 (Path Traversal in ID)**: Request with document ID `../config/general` or special characters `%2F` targeting `/repartos/`. *Expect: PERMISSION_DENIED*.
6. **Payload 6 (Array Exhaustion Attack)**: Submitting a delivery sheet with an array of 50,000 store rows. *Expect: PERMISSION_DENIED*.
7. **Payload 7 (Negative Price Tampering)**: Submitting a store with `precioBase: -500.00`. *Expect: PERMISSION_DENIED*.
8. **Payload 8 (Negative Delivery Total Tampering)**: Submitting `totalVentaPesos: -999999`. *Expect: PERMISSION_DENIED*.
9. **Payload 9 (Oversized Business Name Injection)**: Submitting a 50KB string for `nombreTortilleria`. *Expect: PERMISSION_DENIED*.
10. **Payload 10 (Non-Boolean Active Status)**: Writing string `"yes"` instead of boolean `true` for `tienda.activo`. *Expect: PERMISSION_DENIED*.
11. **Payload 11 (Unauthorized Deletion of Config)**: User attempts `deleteDoc` on `/config/general`. *Expect: PERMISSION_DENIED*.
12. **Payload 12 (Shadow Key / Malformed Schema Injection)**: Writing binary objects or unapproved nested maps into user profiles. *Expect: PERMISSION_DENIED*.

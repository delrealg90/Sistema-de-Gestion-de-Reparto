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

---

## 3. POS & Ventas Security Invariants & "Dirty Dozen" Audit

### Core Invariants for `/ventas/{ventaId}`
- **Tenant Isolation**: Sales can only be read, created, or modified by users belonging to the same tenant (`userTenantId() == data.tenantId`).
- **Terminal State Immutability**: Once a sale has state `COMPLETADA`, its financial core (`total`, `subtotal`, `items`, `metodoPago`, `pagoCon`, `cambio`), cashier UID, and creation timestamp cannot be altered by any regular user or cashier.
- **Admin-Only State Cancellation**: Only users holding an administrative role (`role in ['admin', 'administrador']`) can transition a completed sale to `CANCELADA`.
- **Admin-Only Deletion**: Deletion of sales records is strictly forbidden for regular cashiers and drivers; only Tenant Administrators are authorized.
- **Math & Payload Coherence**:
  - `items` must be a non-empty list (`size() > 0 && size() <= 100`) containing valid `POSItem` maps with `precio >= 0`, `cantidad >= 0`, `subtotal >= 0`.
  - `total >= 0`, `subtotal >= 0`.
  - For `EFECTIVO`, `pagoCon >= total` and `cambio >= 0 && cambio <= pagoCon`.
  - For `TARJETA` / `TRANSFERENCIA`, `cambio == 0`.

### POS "Dirty Dozen" Hostile Attack Vectors:
1. **Attack Vector 1 (Cross-Tenant Sale Injection)**: Authenticated user from Tenant A tries to insert a sale into Tenant B. *Result: PERMISSION_DENIED*.
2. **Attack Vector 2 (Cross-Tenant Sale Sniffing)**: Authenticated user from Tenant A queries `/ventas/{ventaId}` belonging to Tenant B. *Result: PERMISSION_DENIED*.
3. **Attack Vector 3 (Completed Sale Total Tampering)**: Cashier updates `total` from $500.00 to $50.00 after completion. *Result: PERMISSION_DENIED*.
4. **Attack Vector 4 (Completed Sale Item Stripping)**: Cashier alters `items` array to steal goods after sale completion. *Result: PERMISSION_DENIED*.
5. **Attack Vector 5 (Unauthorized Sale Cancellation)**: Non-admin cashier attempts to change `estado` from `COMPLETADA` to `CANCELADA`. *Result: PERMISSION_DENIED*.
6. **Attack Vector 6 (Unauthorized Sale Deletion)**: Regular cashier calls `deleteDoc` on `/ventas/{ventaId}` to erase transaction evidence. *Result: PERMISSION_DENIED*.
7. **Attack Vector 7 (Negative Total Injection)**: Malicious client attempts `setDoc` with `total: -250.00`. *Result: PERMISSION_DENIED*.
8. **Attack Vector 8 (Empty Items Sale Injection)**: Sale payload sent with `items: []`. *Result: PERMISSION_DENIED*.
9. **Attack Vector 9 (Malformed Item Structure)**: Items containing negative prices or missing required fields (`precio: -10`). *Result: PERMISSION_DENIED*.
10. **Attack Vector 10 (Cash Math Incoherency)**: In cash payment of $200, `pagoCon: 100` (less than total) or negative change `cambio: -50`. *Result: PERMISSION_DENIED*.
11. **Attack Vector 11 (Electronic Payment Change Fraud)**: In card payment, setting `cambio: 500` to illicitly drain cash register. *Result: PERMISSION_DENIED*.
12. **Attack Vector 12 (Re-opening Cancelled Sale)**: Malicious client attempts to mutate an already `CANCELADA` sale back to `COMPLETADA`. *Result: PERMISSION_DENIED*.


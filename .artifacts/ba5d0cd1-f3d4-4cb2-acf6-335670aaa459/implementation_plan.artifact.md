# Plan de Implementación Fase 1 — TControlPro SaaS Multi-tenant

Este plan detalla los cambios necesarios para establecer la base de la arquitectura Multi-tenant, blindar la autenticación y normalizar los perfiles de usuario, garantizando que Firebase Authentication sea la única fuente de verdad.

## User Review Required

> [!IMPORTANT]
> **Eliminación de Acceso Directo:** Se eliminará por completo la funcionalidad de "Acceso Directo con Google" (`loginOrRegisterGoogleDirect`) por ser insegura. Los usuarios deberán usar el flujo oficial de Firebase Auth (Popup o Redirect).

> [!WARNING]
> **Cambio en el Registro:** El flujo de registro ahora creará automáticamente una entidad `Tenant` vinculada al primer usuario (Owner).

## Proposed Changes

### [Component] Modelos y Tipos

#### [MODIFY] [types.ts](file:///C:/Users/DELL/AndroidStudioProjects/sistema-de-gestión-de-reparto-de-tortillas/src/types.ts)
- Añadir la interfaz `Tenant`.
- Actualizar `UserAccount` para incluir `tenantId` y `status`.
- Eliminar campos obsoletos o inseguros si es posible sin romper la compatibilidad actual.

---

### [Component] Servicios de Firebase

#### [MODIFY] [firebase.ts](file:///C:/Users/DELL/AndroidStudioProjects/sistema-de-gestión-de-reparto-de-tortillas/src/lib/firebase.ts)
- **Eliminar** `loginOrRegisterGoogleDirect`.
- **Refactorizar** `loginWithGoogle` para que sea la única vía de acceso con Google.
- **Implementar** `createTenant` y asegurar que `registerWithEmail` cree el tenant correspondiente.
- **Actualizar** `getUserProfile` para manejar la relación con el tenant.
- **Auditar y limpiar** funciones destructivas como `clearAllFirebaseData` añadiendo advertencias de seguridad.

---

### [Component] Interfaz de Autenticación

#### [MODIFY] [AuthScreen.tsx](file:///C:/Users/DELL/AndroidStudioProjects/sistema-de-gestión-de-reparto-de-tortillas/src/components/AuthScreen.tsx)
- Eliminar modales y botones de "Acceso Directo".
- Ajustar el flujo de registro para que sea consistente con la creación de Tenants.
- Asegurar que el modo "Invitado" no obtenga privilegios de administrador por defecto.

---

### [Component] Seguridad Firestore

#### [MODIFY] [firestore.rules](file:///C:/Users/DELL/AndroidStudioProjects/sistema-de-gestión-de-reparto-de-tortillas/firestore.rules)
- Añadir helpers de validación de tenant (preparación para Fase 2).
- Restringir la creación de usuarios para que requieran un `tenantId` válido.

---

## Verification Plan

### Automated Tests
- Ejecutar `npm run lint` para verificar integridad de tipos.
- Ejecutar `npm run build` para asegurar que el bundle es válido.

### Manual Verification
- **Registro:** Crear una nueva cuenta y verificar en Firebase Console que se crea el documento en `tenants/` y el perfil en `usuarios/` con el `tenantId` correcto.
- **Login Google:** Verificar que el login con Google funciona y recupera el perfil correctamente.
- **Seguridad:** Intentar acceder sin rol y verificar que el sistema no asigna 'administrador' por defecto.
- **Regresión:** Verificar que las funciones de Reparto y Venta siguen funcionando con la persistencia local.

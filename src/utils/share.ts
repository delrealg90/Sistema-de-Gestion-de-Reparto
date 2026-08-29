/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Returns the best public, standalone URL to share with delivery staff and personnel.
 */
export function getAppShareUrl(): string {
  if (typeof window !== 'undefined') {
    // If running in standalone or preview window with a valid hostname
    const origin = window.location.origin;
    if (
      origin && 
      origin !== 'null' && 
      !origin.includes('about:blank') && 
      !origin.includes('localhost') &&
      !origin.includes('127.0.0.1')
    ) {
      return origin;
    }
  }
  
  // Production shared URL for delivery drivers and staff
  return 'https://ais-pre-fjmzcgmjixrpmxkerpuspy-331758713421.us-west2.run.app';
}

/**
 * Checks if the application is currently running inside an iframe
 */
export function isRunningInIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

/**
 * Generates formatted WhatsApp invitation text for drivers
 */
export function getWhatsAppShareText(tortilleriaName?: string): string {
  const url = getAppShareUrl();
  const name = tortilleriaName || 'nuestra Tortillería';
  
  return `🚚 *Sistema de Reparto - ${name}*\n\n` +
    `Hola equipo, aquí tienen el enlace oficial para acceder al sistema en sus teléfonos móviles:\n\n` +
    `👉 *${url}*\n\n` +
    `💡 *Instrucciones para instalarlo en tu celular:*\n` +
    `1. Abre el enlace en Google Chrome o Safari.\n` +
    `2. Presiona "Instalar" o "Agregar a la pantalla principal".\n` +
    `3. Podrás usar el *Modo Express* con botones gigantes y registrar entregas incluso sin señal ni datos móviles.\n\n` +
    `¡Buen reparto! 🫓`;
}

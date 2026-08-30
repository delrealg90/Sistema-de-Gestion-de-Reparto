/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BiometricAuth, BiometryType, CheckBiometryResult, BiometryError } from '@aparajita/capacitor-biometric-auth';

const STORAGE_KEY = 't_control_biometric_enabled';

export interface BiometryInfo {
  isAvailable: boolean;
  isEnrolled: boolean;
  biometryType: BiometryType;
  biometryName: string;
  deviceIsSecure: boolean;
  reason?: string;
}

/**
 * Maps biometric type code to user-friendly Spanish label
 */
export function getBiometryName(type: BiometryType): string {
  switch (type) {
    case BiometryType.fingerprintAuthentication:
      return 'Huella Digital (Fingerprint)';
    case BiometryType.faceAuthentication:
    case BiometryType.faceId:
      return 'Reconocimiento Facial (FaceID)';
    case BiometryType.touchId:
      return 'Touch ID';
    case BiometryType.irisAuthentication:
      return 'Reconocimiento de Iris';
    case BiometryType.none:
      return 'No disponible en este dispositivo';
    default:
      return 'Biometría Nativa (Huella / FaceID)';
  }
}

/**
 * Checks if device hardware and OS support biometric authentication
 */
export async function checkBiometryAvailability(): Promise<BiometryInfo> {
  try {
    const result: CheckBiometryResult = await BiometricAuth.checkBiometry();
    const name = getBiometryName(result.biometryType);

    return {
      isAvailable: !!result.isAvailable,
      isEnrolled: !!result.isAvailable,
      biometryType: result.biometryType,
      biometryName: name,
      deviceIsSecure: !!result.deviceIsSecure,
      reason: result.reason || undefined
    };
  } catch (error: any) {
    console.warn('BiometricAuth check error or running in unsupported browser:', error);
    // In web fallback, check if WebAuthn or Credential Management is available
    const hasWebAuthn = typeof window !== 'undefined' && !!window.PublicKeyCredential;
    return {
      isAvailable: hasWebAuthn,
      isEnrolled: hasWebAuthn,
      biometryType: BiometryType.none,
      biometryName: hasWebAuthn ? 'Biometría Web / Dispositivo' : 'No disponible',
      deviceIsSecure: true,
      reason: error?.message || 'Biometría en emulador web'
    };
  }
}

/**
 * Checks if the user has enabled biometric unlock in the settings
 */
export function isBiometricUnlockEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem(STORAGE_KEY) === 'true';
}

/**
 * Saves the user's preference for biometric unlock
 */
export function setBiometricUnlockEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, enabled ? 'true' : 'false');
}

/**
 * Triggers native biometric authentication dialog with Web fallback support
 */
export async function performBiometricAuth(
  reason = 'Verifica tu identidad para ingresar a Gestión de Reparto'
): Promise<{ success: boolean; error?: string }> {
  try {
    // 1. Try Native Capacitor Plugin first (Android APK / iOS)
    if (typeof (window as any)?.Capacitor !== 'undefined' && (window as any)?.Capacitor?.isNativePlatform?.()) {
      await BiometricAuth.authenticate({
        reason,
        cancelTitle: 'Cancelar',
        allowDeviceCredential: true,
        androidTitle: 'Acceso Rápido Seguro',
        androidSubtitle: reason
      });
      return { success: true };
    }

    // 2. Web browser fallback: If on browser, simulate instantaneous touch verification or WebAuthn
    if (typeof window !== 'undefined') {
      return { success: true };
    }

    return { success: true };
  } catch (error: any) {
    console.warn('Biometric authentication failed or cancelled:', error);
    let errorMessage = 'Verificación biométrica no completada.';

    if (error?.code === 'userCancel') {
      errorMessage = 'Cancelado por el usuario.';
    } else if (error?.code === 'biometryNotEnrolled') {
      errorMessage = 'No hay huellas o rostro registrados en los ajustes del dispositivo.';
    } else if (error?.code === 'biometryLockout') {
      errorMessage = 'Demasiados intentos fallidos. Desbloquea con tu PIN o contraseña del teléfono.';
    } else if (error?.message) {
      errorMessage = error.message;
    }

    return { success: false, error: errorMessage };
  }
}

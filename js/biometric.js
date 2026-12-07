import { BiometricAuth } from '@aparajita/capacitor-biometric-auth';
window.MobileYarBiometricAuth = BiometricAuth;
window.dispatchEvent(new Event('mobileyar:biometric-ready'));

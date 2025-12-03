import * as Keychain from 'react-native-keychain';

const SERVICE = 'panda-rewards-mobile-token';

export async function saveAuthToken(token: string) {
  try {
    await Keychain.setGenericPassword('session', token, { service: SERVICE });
    return true;
  } catch (error) {
    console.warn('[AuthStorage] Failed to save token', error);
    return false;
  }
}

export async function getAuthToken() {
  try {
    const credentials = await Keychain.getGenericPassword({ service: SERVICE });
    if (credentials) {
      return credentials.password;
    }
    return null;
  } catch (error) {
    console.warn('[AuthStorage] Failed to read token', error);
    return null;
  }
}

export async function deleteAuthToken() {
  try {
    await Keychain.resetGenericPassword({ service: SERVICE });
    return true;
  } catch (error) {
    console.warn('[AuthStorage] Failed to delete token', error);
    return false;
  }
}


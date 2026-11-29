import {authenticateWebsite} from '../src/lib/customerTransport';
import {requestTelegramToken} from './telegramPopup.mjs';

export async function signIn(clientId) {
  const nonce=crypto.randomUUID();
  const token=await requestTelegramToken(clientId,nonce);
  return authenticateWebsite(token,nonce);
}

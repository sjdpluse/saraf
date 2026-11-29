import {authenticateWebsite,websiteClientId} from '../src/lib/customerTransport';
import {requestTelegramToken} from './telegramPopup.mjs';
export async function prepareTelegramLogin() {
  const hex=bytes=>Array.from(bytes,byte=>byte.toString(16).padStart(2,'0')).join('');
  const verifier=hex(crypto.getRandomValues(new Uint8Array(32)));
  const [clientId,digest]=await Promise.all([websiteClientId(),crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))]);
  return {clientId,verifier,nonce:hex(new Uint8Array(digest))};
}
export async function signIn({clientId,verifier,nonce}) {
  const token=await requestTelegramToken(clientId,nonce);
  return authenticateWebsite(token,nonce,verifier);
}

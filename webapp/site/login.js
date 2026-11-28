import {authenticateWebsite} from '../src/lib/customerTransport';

export function signIn(clientId) {
  const sdk = window.Telegram?.Login;
  if (!sdk?.auth) return Promise.reject(Error('ارتباط با تلگرام برقرار نشد. صفحه را دوباره باز کنید.'));
  const nonce = crypto.randomUUID();
  return new Promise((resolve,reject) => {
    sdk.auth({client_id:clientId,
      scope:['profile','write'],nonce,lang:'fa'}, result => {
      if (!result?.id_token) return reject(Error('ورود تکمیل نشد.'));
      authenticateWebsite(result.id_token,nonce).then(resolve,reject);
    });
  });
}

const hex = bytes => Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
export async function sha256Hex(value) {
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))));
}
export function newSessionToken() {
  return 'kt.'+hex(crypto.getRandomValues(new Uint8Array(32)));
}
export async function matchesLoginProof(verifier,nonce) {
  return typeof verifier==='string' && /^[0-9a-f]{64}$/.test(verifier) && await sha256Hex(verifier)===nonce;
}
export function verifiedChatId(claim) {
  if(typeof claim!=='number' && !(typeof claim==='string' && /^[1-9][0-9]{0,15}$/.test(claim)))return null;
  const id=Number(claim);
  return Number.isSafeInteger(id) && id>0 && id<2**52 ? id : null;
}

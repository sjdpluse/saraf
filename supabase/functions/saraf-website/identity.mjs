// The OIDC subject is distinct from the Telegram chat ID used by Saraf orders.
export function websiteIdentity(claims) {
  if (!Number.isSafeInteger(claims.id) || claims.id <= 0 ||
      typeof claims.nonce !== 'string' || !claims.nonce ||
      typeof claims.sub !== 'string' || !claims.sub) return null;
  const text = value => typeof value === 'string' ? value.slice(0,128) : '';
  return {id:claims.id,first_name:text(claims.given_name || claims.name),
    last_name:text(claims.family_name),username:text(claims.preferred_username)};
}

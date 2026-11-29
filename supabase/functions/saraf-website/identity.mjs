// Only the verified OIDC subject identifies the website membership. A Telegram chat ID
// is a separate read-only identity for this customer's bot order history.
export function websiteIdentity(claims) {
  if(typeof claims.sub !== 'string' || !claims.sub.trim() || claims.sub.length > 255 ||
     typeof claims.nonce !== 'string' || !claims.nonce) return null;
  const text = value => typeof value === 'string' ? value.slice(0,128) : '';
  return {subject:claims.sub,first_name:text(claims.given_name || claims.name),
    last_name:text(claims.family_name),username:text(claims.preferred_username)};
}

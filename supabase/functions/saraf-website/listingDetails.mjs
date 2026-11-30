const phone = /^\+?[0-9]{7,15}$/;
export function listingDetails(body, existing) {
  if (body.contact != null && typeof body.contact !== 'string') return null;
  const contact = body.contact?.trim() || null;
  const whatsapp = body.whatsapp === undefined ? existing?.whatsapp ?? null : body.whatsapp || null;
  const telegram = body.telegram === undefined ? existing?.telegram ?? null : body.telegram || null;
  const currency = body.currency ?? existing?.currency ?? 'AFN';
  const negotiable = body.negotiable ?? (body.price === null || existing?.negotiable === true);
  const latitude = body.latitude === undefined ? existing?.latitude ?? null : body.latitude;
  const longitude = body.longitude === undefined ? existing?.longitude ?? null : body.longitude;
  if ((!contact && !whatsapp && !telegram) || (contact && !phone.test(contact)) ||
      (whatsapp && (typeof whatsapp !== 'string' || !/^\+[1-9][0-9]{6,14}$/.test(whatsapp))) ||
      (telegram && (typeof telegram !== 'string' || !/^[a-z][a-z0-9_]{3,31}$/i.test(telegram))) ||
      !['AFN','USD'].includes(currency) || typeof negotiable !== 'boolean' || (!negotiable && body.price === null) ||
      !((latitude === null && longitude === null) || (Number.isFinite(latitude) && Math.abs(latitude)<=85 &&
        Number.isFinite(longitude) && Math.abs(longitude)<=180))) return null;
  return {contact,whatsapp,telegram,currency,negotiable,latitude,longitude};
}

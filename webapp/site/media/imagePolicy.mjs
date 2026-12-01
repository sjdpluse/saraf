// Shared by browser encoder and Pages upload validation.
export const IMAGE_LIMITS=Object.freeze({
  thumb:Object.freeze({side:640,bytes:100_000}),
  display:Object.freeze({side:1600,bytes:500_000})
});
export const MAX_IMAGES=8;
export const MAX_GALLERY_REQUEST=MAX_IMAGES*(IMAGE_LIMITS.thumb.bytes+IMAGE_LIMITS.display.bytes)+200_000;

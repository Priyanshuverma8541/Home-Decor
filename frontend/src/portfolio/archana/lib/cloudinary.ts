const cloud = import.meta.env.VITE_CLOUDINARY_CLOUD;
/** Accepts a full URL or a Cloudinary public id; returns an auto-format, auto-quality, width-limited URL. */
export function img(idOrUrl: string, width = 800) {
  if (/^https?:/.test(idOrUrl) || !cloud) return idOrUrl;
  return `https://res.cloudinary.com/${cloud}/image/upload/f_auto,q_auto,w_${width}/${idOrUrl}`;
}

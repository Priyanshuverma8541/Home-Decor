export function blockStyle(d = {}) {
  const style = {};
  if (d.background) style.backgroundColor = d.background;
  if (d.color) style.color = d.color;
  if (d.align) style.textAlign = d.align;
  if (d.font) style.fontFamily = d.font;
  if (d.fontSize !== undefined && d.fontSize !== "") style.fontSize = Number(d.fontSize);
  if (d.padding !== undefined && d.padding !== "") style.padding = Number(d.padding);
  if (d.radius !== undefined && d.radius !== "") style.borderRadius = Number(d.radius);
  if (d.borderWidth !== undefined && d.borderWidth !== "") style.border = `${Number(d.borderWidth)}px solid ${d.borderColor || "#d1d5db"}`;
  if (d.width) { style.width = d.width; style.marginInline = "auto"; }
  return style;
}


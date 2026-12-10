// Colors represent the sampled path of the primary ribbon in the model.
export function pathChange(length, baseline) {
  if (!Number.isFinite(length) || !Number.isFinite(baseline) || baseline <= 1e-6) return;
  const millimeters = (length - baseline) * 100;
  const percent = (length - baseline) / baseline * 100;
  const roundedPercent = Number(percent.toFixed(1));
  const band = roundedPercent < -0.5 ? 'shorter' : roundedPercent > 0.5 ? 'longer' : 'near';
  return { millimeters, percent, band };
}

const colors = { shorter: 0x62baff, near: 0x70dda2, longer: 0xffb264 };

export function colorRepresentative(shape, length, baseline) {
  const band = pathChange(length, baseline)?.band;
  const surface = shape.ribbons[0].mesh.material;
  surface.color.setHex(band ? colors[band] : shape.baseColor);
  if (surface.emissive.getHex()) surface.emissive.copy(surface.color);
}

export function lengthRows(length, baseline) {
  if (!Number.isFinite(length)) return [];
  const rows = [['代表束路徑長度', (length * 100).toFixed(1) + ' mm']];
  const change = pathChange(length, baseline);
  if (!change) return rows;
  const signed = value => (Math.abs(value) < 0.05 ? '0.0' : (value > 0 ? '+' : '') + value.toFixed(1));
  const labels = { shorter: '縮短', near: '接近基準', longer: '拉長' };
  rows.push(['相對基準', signed(change.millimeters) + ' mm · ' + signed(change.percent) + '%（' + labels[change.band] + '）']);
  return rows;
}

// Day length from latitude only: pure computation, no external data.
// CBM model (Forsythe et al., 1995, Ecological Modelling 80:87-95) with p = 0.8333°, i.e. sunrise/sunset
// when the top of the sun touches the horizon, including standard refraction.
const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const RAD = Math.PI / 180;

/** Hours between sunrise and sunset on day-of-year `day` (1-365) at `lat` degrees (north positive). */
export function dayLengthHours(lat: number, day: number): number {
  const theta = 0.2163108 + 2 * Math.atan(0.9671396 * Math.tan(0.0086 * (day - 186)));
  const phi = Math.asin(0.39795 * Math.cos(theta));
  const x = (Math.sin(0.8333 * RAD) + Math.sin(lat * RAD) * Math.sin(phi)) / (Math.cos(lat * RAD) * Math.cos(phi));
  if (x <= -1) return 0; // polar night (acos = π)
  if (x >= 1) return 24; // polar day (acos = 0)
  return 24 - (24 / Math.PI) * Math.acos(x);
}

/** Mean day length for each calendar month (index 0 = January), rounded to 0.1 h. */
export function monthlyDaylight(lat: number): number[] {
  const out: number[] = [];
  let day = 1;
  for (const n of DAYS_IN_MONTH) {
    let sum = 0;
    for (let i = 0; i < n; i++) sum += dayLengthHours(lat, day + i);
    out.push(Math.round((sum / n) * 10) / 10);
    day += n;
  }
  return out;
}

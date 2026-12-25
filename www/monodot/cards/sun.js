// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Ahmed Allouch Beghiel (@itsmedd)

const RAD = Math.PI / 180;
const DAY_MS = 86400000;
const UNIX_JD = 2440587.5;
const J2000 = 2451545;

const toJulian = date => date.getTime() / DAY_MS + UNIX_JD;
const fromJulian = jd => new Date((jd - UNIX_JD) * DAY_MS);

function riseSet(cycle, lat, lon) {
  const jStar = cycle - lon / 360;
  const m = (357.5291 + 0.98560028 * jStar) % 360;
  const c = 1.9148 * Math.sin(m * RAD) + 0.02 * Math.sin(2 * m * RAD) + 0.0003 * Math.sin(3 * m * RAD);
  const lambda = (m + c + 180 + 102.9372) % 360;
  const transit = J2000 + jStar + 0.0053 * Math.sin(m * RAD) - 0.0069 * Math.sin(2 * lambda * RAD);
  const decl = Math.asin(Math.sin(lambda * RAD) * Math.sin(23.4397 * RAD));
  const cosW = (Math.sin(-0.833 * RAD) - Math.sin(lat * RAD) * Math.sin(decl)) / (Math.cos(lat * RAD) * Math.cos(decl));
  if (cosW < -1 || cosW > 1) return null;
  const w = Math.acos(cosW) / RAD / 360;
  return { rise: fromJulian(transit - w), set: fromJulian(transit + w) };
}

export function sunState(lat, lon, now = new Date()) {
  const cycle = Math.ceil(toJulian(now) - J2000 - 0.0009 + lon / 360);
  const days = [-1, 0, 1, 2].map(d => riseSet(cycle + d, lat, lon)).filter(Boolean);
  if (!days.length) return null;
  const nextRise = days.map(d => d.rise).find(t => t > now);
  const nextSet = days.map(d => d.set).find(t => t > now);
  if (!nextRise || !nextSet) return null;
  return { night: nextRise < nextSet, nextRise, nextSet };
}

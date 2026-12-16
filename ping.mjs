// Measures how long a round trip takes between Amsterdam, where the machines are, and players around the world, and
// writes it to src/data/ping.json, which the Ping page and the home page read. Run it again to bring the figures up
// to date: `node ping.mjs`. It needs nothing but Node.
//
// Where the figures come from:
// - RIPE Atlas (atlas.ripe.net), run by the RIPE NCC: its anchors, machines in datacenters around the world, ping
//   each other every four minutes and publish every result. This takes a day of the pings into the anchors within a
//   kilometer of the machines, at Amsterdam Science Park, under RIPE Atlas's default permission for commercial use,
//   which asks for its logo, a link and its description on the site: the credits page has them, and the Ping page
//   links there. No anchor is in the machines' own network, so its neighbors stand in for it: on December 16, 2026,
//   49 places around the world pinged the network's own test address and the nearest anchor, and the test address
//   answered 0.8 ms sooner at the median, half of them within 5 ms sooner and 1 ms later.
// - Natural Earth (naturalearthdata.com), in the public domain: the cities a reader can pick.
// - The IANA time zone database, in the public domain: where each time zone's city is, so a page can start from the
//   reader's own city without asking where they are.
import fs from 'node:fs';

const atlas = 'https://atlas.ripe.net/api/v2';
const naturalEarth = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson';
const tzdb = 'https://data.iana.org/time-zones/tzdb';

// A city takes the anchors within this distance of it: a city's datacenters are often out of town (New York's in
// Secaucus, Washington's in Ashburn).
const cityReach = 100;
// A time zone of several in a country starts from the city nearest the zone's own, if one is this close.
const zoneReach = 600;
// Where the machines are, at Amsterdam Science Park, and how near it an anchor is taken as being there, in km.
const home = { lat: 52.3559, lon: 4.9531 };
const homeReach = 1;
// Light in glass fiber covers about 204 km a millisecond. An anchor that answers faster than that allows for the
// distance it says it is from Amsterdam is not where it says it is, and is left out.
const fiberKmPerMs = 204;

const get = async (url, as = 'json') => {
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(url);
    if (response.ok) return as === 'json' ? response.json() : response.text();
    if (attempt === 3) throw new Error(`${response.status} from ${url}`);
    await new Promise((resolve) => setTimeout(resolve, 2000 * attempt));
  }
};

const radians = Math.PI / 180;
const distance = (a, b) => {
  const h =
    Math.sin(((b.lat - a.lat) * radians) / 2) ** 2 +
    Math.cos(a.lat * radians) * Math.cos(b.lat * radians) * Math.sin(((b.lon - a.lon) * radians) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
};

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};

// 1. The anchors, and the mesh of pings into each one beside the machines.
const anchors = [];
for (let next = `${atlas}/anchors/?page_size=500&format=json`; next; ) {
  const page = await get(next);
  anchors.push(...page.results.filter((anchor) => !anchor.is_disabled));
  next = page.next;
}
const byProbe = new Map(anchors.map((anchor) => [anchor.probe, anchor]));
const targets = [];
for (const anchor of anchors.filter((a) => distance({ lat: a.geometry.coordinates[1], lon: a.geometry.coordinates[0] }, home) <= homeReach)) {
  const found = await get(`${atlas}/measurements/?target=${anchor.fqdn}&type=ping&af=4&status=2&format=json&fields=id,description`);
  const mesh = found.results.find((m) => m.description.startsWith('Anchoring Mesh Measurement'));
  if (mesh) targets.push(mesh.id);
}
if (!targets.length) throw new Error('No mesh measurement into an anchor beside the machines is running.');

// 2. A day of their pings: six windows of twenty minutes, four hours apart, so every hour of a player's evening is in it.
const now = Math.floor(Date.now() / 1000) - 10 * 60;
const trips = new Map();
for (const target of targets) {
  for (let i = 0; i < 6; i++) {
    const stop = now - i * 4 * 60 * 60;
    for (const result of await get(`${atlas}/measurements/${target}/results/?start=${stop - 20 * 60}&stop=${stop}&format=json`)) {
      const times = (result.result ?? []).map((reply) => reply.rtt).filter((rtt) => typeof rtt === 'number');
      if (!trips.has(result.prb_id)) trips.set(result.prb_id, []);
      trips.get(result.prb_id).push(...times);
    }
  }
}

// 3. Each anchor's figure: the middle of its round trips, so a moment's hiccup does not count.
const sources = [];
for (const [probe, times] of trips) {
  const anchor = byProbe.get(probe);
  if (!anchor || times.length < 10) continue;
  const [lon, lat] = anchor.geometry.coordinates;
  if (Math.min(...times) < (2 * distance({ lat, lon }, home)) / fiberKmPerMs - 1) continue;
  sources.push({ lat, lon, ms: median(times) });
}

// 4. The cities a reader can pick, those with an anchor near them, by the names an American reader writes them in
// where Natural Earth gives another: the city's own (København), an older one (Nur-Sultan, now Astana again), a short
// form (Ft. Worth) or a slip (Poitier).
const names = {
  København: 'Copenhagen',
  Ōsaka: 'Osaka',
  İzmir: 'Izmir',
  'Ft. Worth': 'Fort Worth',
  'Nur-Sultan': 'Astana',
  Odessa: 'Odesa',
  Bogota: 'Bogotá',
  Agana: 'Hagåtña',
  Poitier: 'Poitiers',
};
const cities = [];
for (const { properties: place } of (await get(`${naturalEarth}/ne_50m_populated_places_simple.geojson`)).features) {
  const at = { lat: place.latitude, lon: place.longitude };
  const near = sources.filter((source) => distance(at, source) <= cityReach);
  if (!near.length) continue;
  const name = place.name.replace(/\s+/g, ' ').trim();
  cities.push({
    ...at,
    name: names[name] ?? name,
    region: place.adm1name,
    country: /^[A-Z]{2}$/.test(place.iso_a2) ? place.iso_a2 : place.adm0name,
    ms: Math.round(median(near.map((source) => source.ms))),
    people: place.pop_max,
  });
}
// Two cities of one name in one country are told apart by their region; each gets an id for the address.
for (const city of cities) {
  if (cities.filter((other) => other.name === city.name && other.country === city.country).length > 1) {
    city.name = `${city.name}, ${city.region}`;
  }
}
const slug = (text) => text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
for (const city of cities) city.id = `${slug(city.name)}-${slug(city.country)}`;

// 5. Each time zone's city, under the zone's own name and every older one. A zone covers its whole country or a part
// of it, so the city is in that country: in a country of one zone, its largest (India's clock says Kolkata, but most
// of its players are in Mumbai and Delhi), and in a country of several, the one nearest the zone's own city.
const degrees = (text) => {
  const whole = (text.length - 1) % 2 ? 3 : 2;
  const [d, m, s = 0] = [text.slice(1, 1 + whole), text.slice(1 + whole, 3 + whole), text.slice(3 + whole) || 0].map(Number);
  return (text[0] === '-' ? -1 : 1) * (d + m / 60 + s / 3600);
};
const zoneLines = (await get(`${tzdb}/zone.tab`, 'text'))
  .split('\n')
  .filter((line) => line && !line.startsWith('#'))
  .map((line) => line.split('\t'));
const zones = {};
for (const [country, coordinates, zone] of zoneLines) {
  const ours = cities.filter((city) => city.country === country);
  if (!ours.length) continue;
  if (zoneLines.filter(([code]) => code === country).length === 1) {
    zones[zone] = ours.reduce((a, b) => (b.people > a.people ? b : a)).id;
    continue;
  }
  const [, lat, lon] = coordinates.match(/^([+-]\d+)([+-]\d+)$/);
  const at = { lat: degrees(lat), lon: degrees(lon) };
  const nearest = ours.reduce((a, b) => (distance(at, b) < distance(at, a) ? b : a));
  if (distance(at, nearest) <= zoneReach) zones[zone] = nearest.id;
}
for (const line of (await get(`${tzdb}/backward`, 'text')).split('\n')) {
  const link = line.match(/^Link\s+(\S+)\s+(\S+)/);
  if (link && zones[link[1]] && !zones[link[2]]) zones[link[2]] = zones[link[1]];
}

const measured = new Date(now * 1000).toISOString().slice(0, 10);
const data = {
  measured,
  cities: cities
    .map(({ id, name, country, ms }) => ({ id, name, country, ms }))
    .sort((a, b) => a.id.localeCompare(b.id)),
  zones,
};
fs.writeFileSync('src/data/ping.json', JSON.stringify(data, null, 1) + '\n');
console.log(`${cities.length} cities from ${sources.length} anchors, measured ${measured}, written to src/data/ping.json.`);

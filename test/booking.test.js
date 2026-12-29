const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { randomUUID } = require('node:crypto');
const net = require('node:net');
const path = require('node:path');
const mongoose = require('mongoose');

// Use a local, disposable database even when the shell points to a live site.
async function startApp(t) {
  const uri = 'mongodb://127.0.0.1:27017/wanderlust_test_' + randomUUID();
  const db = await mongoose.createConnection(uri, { serverSelectionTimeoutMS: 5000 }).asPromise();
  const socket = net.createServer().listen(0, '127.0.0.1');
  await once(socket, 'listening');
  const port = socket.address().port;
  socket.close();
  await once(socket, 'close');

  const child = spawn(process.execPath, ['app.js'], {
    cwd: path.resolve(__dirname, '..'),
    env: { ...process.env, PORT: String(port), MONGO_URL: uri },
    stdio: ['ignore', 'pipe', 'inherit']
  });
  t.after(async () => {
    if (child.kill()) await once(child, 'exit');
    try {
      await db.dropDatabase();
    } finally {
      await db.close();
    }
  });

  await new Promise((resolve, reject) => {
    child.on('error', reject);
    child.once('exit', code => reject(new Error('Server exited with code ' + code)));
    child.stdout.on('data', data => {
      if (data.toString().includes('listening on ' + port)) resolve();
    });
  });
  return { db, base: 'http://127.0.0.1:' + port };
}

test('hosts publish stays, guests reserve exclusive nights and cancel their own trips', { timeout: 30000 }, async t => {
  const { db, base } = await startApp(t);
  const trips = db.collection('trips');
  function request(url, cookie = '', data) {
    return fetch(base + url, {
      method: data ? 'POST' : 'GET',
      headers: { cookie },
      body: data ? new URLSearchParams(data) : undefined,
      redirect: 'manual'
    });
  }
  async function page(url, cookie) {
    const response = await request(url, cookie);
    assert.equal(response.status, 200, url);
    return response.text();
  }
  async function signup(name) {
    const result = await request('/signup', '', {
      name, email: name + '@example.com', password: randomUUID()
    });
    assert.equal(result.status, 302);
    const session = result.headers.get('set-cookie');
    assert.match(session, /HttpOnly/i);
    return session.split(';')[0];
  }

  const host = await signup('Host');
  const guest = await signup('Guest');
  const other = await signup('Other');
  assert.equal((await request('/listings/new')).status, 302);
  const created = await request('/listings', host, {
    'listing[title]': 'Blue House',
    'listing[description]': 'Quiet retreat',
    'listing[location]': 'Panaji',
    'listing[country]': 'India',
    'listing[price]': '2500',
    'listing[capacity]': '2'
  });
  assert.equal(created.status, 302);
  const stay = created.headers.get('location');
  assert.match(stay, /^\/listings\/[a-f0-9]{24}$/);
  assert.match(await page('/host', host), /Blue House/);
  assert.doesNotMatch(await page('/host', guest), /Blue House/);
  assert.equal((await request(stay + '/edit', guest)).status, 403);
  assert.equal((await request(stay + '/edit', host)).status, 200);
  assert.equal((await request(stay, guest)).status, 200);

  const now = Date.now();
  const date = days => new Date(now + days * 86400000).toISOString().slice(0, 10);
  const reserve = stay + '/reserve';
  const details = { checkin: date(20), checkout: date(22), guests: 2, total: 5000 };
  const search = '?' + new URLSearchParams(details);
  assert.equal((await request(reserve + search)).status, 302);
  assert.match(await page(reserve + search, guest), /₹5,000/);
  assert.equal((await request(reserve, guest, { ...details, guests: 3 })).status, 400);
  assert.equal((await request(reserve, guest, { ...details, total: 1 })).status, 409);

  // Two simultaneous submissions must yield exactly one reservation.
  const cookies = [guest, other];
  const results = await Promise.all(cookies.map(cookie => request(reserve, cookie, details)));
  assert.deepEqual(results.map(r => r.status).sort(), [302, 409]);
  const winner = cookies[results.findIndex(r => r.status === 302)];
  const loser = cookies.find(c => c !== winner);
  assert.equal(await trips.countDocuments(), 1);
  const trip = await trips.findOne();
  assert.equal(trip.total, 5000);
  assert.deepEqual(trip.nights, [date(20), date(21)]);
  assert.match(await page('/trips', winner), /Blue House/);
  assert.doesNotMatch(await page('/listings' + search), /Blue House/);
  const overlap = { ...details, checkin: date(21), checkout: date(23) };
  assert.equal((await request(reserve, loser, overlap)).status, 409);
  const adjacent = { ...details, checkin: date(22), checkout: date(24) };
  assert.equal((await request(reserve + '?' + new URLSearchParams(adjacent), loser)).status, 200);

  const remove = stay + '?_method=DELETE';
  assert.equal((await request(remove, host, {})).status, 409);
  const cancel = '/trips/' + trip._id + '/cancel';
  await request(cancel, loser, {});
  assert.equal(await trips.countDocuments(), 1);
  assert.equal((await request(cancel, winner, {})).status, 302);
  assert.equal(await trips.countDocuments(), 0);
  assert.match(await page('/listings' + search), /Blue House/);
  assert.equal((await request(reserve + search, loser)).status, 200);
  assert.equal((await request(remove, host, {})).status, 302);
  assert.equal((await request(stay)).status, 404);
});

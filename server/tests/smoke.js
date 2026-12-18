// End-to-end API check. Run with the server already running:  npm run test:smoke
// Needs ADMIN_EMAIL / ADMIN_PASSWORD in .env (run `npm run seed:admin` first).
require('dotenv').config();

const BASE = `http://localhost:${process.env.PORT || 5000}/api`;
const stamp = Date.now();
let passed = 0;
let failed = 0;

const call = async (method, path, token, body) => {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = {};
  try { data = await res.json(); } catch (e) { /* empty body */ }
  return { status: res.status, data };
};

const check = (name, actual, expected) => {
  const ok = actual === expected;
  ok ? passed++ : failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : `  (expected ${expected}, got ${actual})`}`);
};

const run = async () => {
  const pw = 'secret123';
  const reg = (name) => call('POST', '/auth/register', null, { name, email: `${name}${stamp}@test.com`, password: pw });
  const login = (email, password) => call('POST', '/auth/login', null, { email, password });

  // --- Auth ---
  const emp1 = await reg('emp1');
  check('register employee -> 201', emp1.status, 201);
  check('registered role is employee', emp1.data.user.role, 'employee');
  check('duplicate email -> 409', (await reg('emp1')).status, 409);
  const bad = await call('POST', '/auth/register', null, { name: '', email: 'bad', password: '1' });
  check('invalid register -> 400', bad.status, 400);
  check('invalid register lists 3 errors', (bad.data.errors || []).length, 3);
  const sneaky = await call('POST', '/auth/register', null,
    { name: 'sneak', email: `sneak${stamp}@test.com`, password: pw, role: 'admin' });
  check('role in body ignored', sneaky.data.user.role, 'employee');
  check('wrong password -> 401', (await login(`emp1${stamp}@test.com`, 'nope123')).status, 401);
  check('no token -> 401', (await call('GET', '/auth/me')).status, 401);
  check('bad token -> 401', (await call('GET', '/auth/me', 'abc')).status, 401);
  check('valid token -> 200', (await call('GET', '/auth/me', emp1.data.token)).status, 200);

  const emp2 = await reg('emp2');
  const eng = await reg('eng1');
  const admin = await login(process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD);
  check('admin login -> 200', admin.status, 200);
  const A = admin.data.token;
  const E1 = emp1.data.token;
  const E2 = emp2.data.token;

  // --- Users (admin) ---
  check('employee GET /users -> 403', (await call('GET', '/users', E1)).status, 403);
  check('admin GET /users -> 200', (await call('GET', '/users', A)).status, 200);
  check('admin cannot change own role', (await call('PATCH', `/users/${admin.data.user.id}/role`, A, { role: 'employee' })).status, 400);
  const promote = await call('PATCH', `/users/${eng.data.user.id}/role`, A, { role: 'engineer' });
  check('admin promotes engineer -> 200', promote.status, 200);
  const engLogin = await login(`eng1${stamp}@test.com`, pw);
  const G = engLogin.data.token;
  check('engineer role in login', engLogin.data.user.role, 'engineer');

  // --- Incidents ---
  const inc = await call('POST', '/incidents', E1,
    { title: 'DB down', description: 'Timeouts', category: 'Database', priority: 'High' });
  check('employee creates incident -> 201', inc.status, 201);
  const id = inc.data.incident._id;
  check('history has creation entry', inc.data.incident.history.length, 1);
  check('invalid category -> 400', (await call('POST', '/incidents', E1,
    { title: 'x', description: 'y', category: 'Cloud' })).status, 400);
  check('empty title -> 400', (await call('POST', '/incidents', E1,
    { title: '', description: 'y', category: 'Server' })).status, 400);
  check('admin cannot create -> 403', (await call('POST', '/incidents', A,
    { title: 'x', description: 'y', category: 'Server' })).status, 403);
  check('default priority is Medium', (await call('POST', '/incidents', E1,
    { title: 'Slow app', description: 'Pages slow', category: 'Application' })).data.incident.priority, 'Medium');

  check('other employee GET incident -> 403', (await call('GET', `/incidents/${id}`, E2)).status, 403);
  check('other employee sees empty list', (await call('GET', '/incidents', E2)).data.count, 0);
  check('owner sees own incidents', (await call('GET', '/incidents', E1)).data.count, 2);
  check('invalid id -> 400', (await call('GET', '/incidents/123', E1)).status, 400);
  check('unknown id -> 404', (await call('GET', '/incidents/64b7f0f0f0f0f0f0f0f0f0f0', A)).status, 404);
  check('employee cannot change status -> 403', (await call('PATCH', `/incidents/${id}/status`, E1, { status: 'In Progress' })).status, 403);
  check('unassigned engineer cannot view -> 403', (await call('GET', `/incidents/${id}`, G)).status, 403);

  // --- Assignment ---
  check('assign to non-engineer -> 400', (await call('PATCH', `/incidents/${id}/assign`, A, { engineerId: emp2.data.user.id })).status, 400);
  check('assign to engineer -> 200', (await call('PATCH', `/incidents/${id}/assign`, A, { engineerId: eng.data.user.id })).status, 200);
  check('engineer sees assigned incident', (await call('GET', '/incidents', G)).data.count, 1);

  // --- Status workflow ---
  check('engineer -> In Progress ok', (await call('PATCH', `/incidents/${id}/status`, G, { status: 'In Progress' })).status, 200);
  check('Resolved without note -> 400', (await call('PATCH', `/incidents/${id}/status`, G, { status: 'Resolved' })).status, 400);
  check('engineer adds resolution note -> 201', (await call('POST', `/incidents/${id}/comments`, G, { text: 'Restarted DB', type: 'resolution' })).status, 201);
  check('Resolved with note -> 200', (await call('PATCH', `/incidents/${id}/status`, G, { status: 'Resolved' })).status, 200);
  check('engineer cannot Close -> 403', (await call('PATCH', `/incidents/${id}/status`, G, { status: 'Closed' })).status, 403);
  check('admin Closes -> 200', (await call('PATCH', `/incidents/${id}/status`, A, { status: 'Closed' })).status, 200);
  check('employee resolution note -> 403', (await call('POST', `/incidents/${id}/comments`, E1, { text: 'x', type: 'resolution' })).status, 403);
  check('employee normal comment -> 201', (await call('POST', `/incidents/${id}/comments`, E1, { text: 'Thanks!' })).status, 201);
  check('admin priority change -> 200', (await call('PATCH', `/incidents/${id}/priority`, A, { priority: 'Critical' })).status, 200);

  // --- Search / filter ---
  check('filter+search works', (await call('GET', '/incidents?status=Closed&search=db', A)).data.count, 1);
  check('operator injection rejected -> 400', (await call('GET', '/incidents?status[$ne]=x', A)).status, 400);
  check('regex chars are escaped', (await call('GET', '/incidents?search=.*', A)).status, 200);

  const full = await call('GET', `/incidents/${id}`, A);
  check('history has every change (8 entries)', full.data.incident.history.length, 8);

  // --- Delete ---
  check('employee delete -> 403', (await call('DELETE', `/incidents/${id}`, E1)).status, 403);
  check('admin delete -> 200', (await call('DELETE', `/incidents/${id}`, A)).status, 200);
  check('deleted incident -> 404', (await call('GET', `/incidents/${id}`, A)).status, 404);

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
};

run().catch((e) => { console.error('Could not reach the API. Is the server running?', e.message); process.exit(1); });

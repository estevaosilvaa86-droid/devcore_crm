import express from 'express';
import cors from 'cors';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { createClient } from '@libsql/client';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataFile = path.join(__dirname, 'data.json');
// O Render define RENDER=true; sem banco externo ou disco persistente os dados seriam apagados a cada deploy.
if (process.env.RENDER && !process.env.TURSO_DATABASE_URL && !process.env.DB_PATH) {
  throw new Error('Defina TURSO_DATABASE_URL e TURSO_AUTH_TOKEN (ou DB_PATH num disco persistente) antes de iniciar no Render.');
}
const localDbFile = process.env.DB_PATH || path.join(__dirname, 'crm.db');
const db = createClient({
  url: process.env.TURSO_DATABASE_URL || `file:${localDbFile}`,
  authToken: process.env.TURSO_AUTH_TOKEN
});
await db.execute('CREATE TABLE IF NOT EXISTS app_state (key TEXT PRIMARY KEY, value TEXT NOT NULL)');

async function selectState(key) {
  const { rows } = await db.execute({ sql: 'SELECT value FROM app_state WHERE key = ?', args: [key] });
  return rows[0];
}

async function upsertState(key, value) {
  await db.execute({
    sql: 'INSERT INTO app_state (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    args: [key, value]
  });
}
const app = express();
app.use(cors());
app.use(express.json());

const sessions = new Map();

const createPassword = password => {
  const salt = randomBytes(16).toString('hex');
  return { salt, hash: scryptSync(password, salt, 64).toString('hex') };
};

const verifyPassword = (password, salt, hash) => {
  const actual = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, 'hex');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
};

// Nenhuma senha fica no código: a do admin vem sempre do ambiente.
if (!process.env.ADMIN_PASSWORD) {
  throw new Error('Defina ADMIN_PASSWORD antes de iniciar (veja o README).');
}
const defaultPassword = createPassword(process.env.ADMIN_PASSWORD);

const seed = {
  patients: [
    { id: 'p1', name: 'Mariana Costa', phone: '(11) 98888-1020', email: 'mariana@email.com', age: 34, diagnosis: 'Dor lombar', status: 'active', sessions: 8, totalSessions: 12, nextAppointment: '2026-12-13T14:00', payment: 'pending', value: 180, createdAt: '2026-10-02' },
    { id: 'p2', name: 'Ricardo Alves', phone: '(11) 97777-3214', email: 'ricardo@email.com', age: 42, diagnosis: 'Reabilitação pós-operatória', status: 'active', sessions: 5, totalSessions: 10, nextAppointment: '2026-12-13T16:30', payment: 'paid', value: 220, createdAt: '2026-10-12' },
    { id: 'p3', name: 'Beatriz Lima', phone: '(11) 96666-4455', email: 'bia@email.com', age: 29, diagnosis: 'Lesão de ombro', status: 'active', sessions: 3, totalSessions: 8, nextAppointment: '2026-12-14T09:00', payment: 'paid', value: 180, createdAt: '2026-11-08' },
    { id: 'p4', name: 'Fernando Souza', phone: '(11) 95555-8877', email: 'fernando@email.com', age: 51, diagnosis: 'Artrose de joelho', status: 'inactive', sessions: 12, totalSessions: 12, nextAppointment: null, payment: 'paid', value: 190, createdAt: '2026-08-15' }
  ],
  transactions: [
    { id: 't1', patientId: 'p1', patientName: 'Mariana Costa', description: 'Sessão fisioterapia', amount: 180, type: 'income', date: '2026-12-12', status: 'pending' },
    { id: 't2', patientId: 'p2', patientName: 'Ricardo Alves', description: 'Sessão fisioterapia', amount: 220, type: 'income', date: '2026-12-12', status: 'paid' },
    { id: 't3', patientId: 'p3', patientName: 'Beatriz Lima', description: 'Sessão fisioterapia', amount: 180, type: 'income', date: '2026-12-11', status: 'paid' },
    { id: 't4', patientId: null, patientName: null, description: 'Aluguel do espaço', amount: 1400, type: 'expense', date: '2026-12-10', status: 'paid' },
    { id: 't5', patientId: null, patientName: null, description: 'Materiais terapêuticos', amount: 320, type: 'expense', date: '2026-12-09', status: 'paid' }
  ],
  goals: [
    { id: 'g1', title: 'Faturamento mensal', target: 12000, current: 8430, period: 'Dezembro 2026', color: 'purple' },
    { id: 'g2', title: 'Novos pacientes', target: 15, current: 9, period: 'Dezembro 2026', color: 'blue' },
    { id: 'g3', title: 'Sessões realizadas', target: 80, current: 57, period: 'Dezembro 2026', color: 'green' }
  ],
  appointments: [
    { id: 'a1', patientId: 'p1', patientName: 'Mariana Costa', date: '2026-12-12', time: '14:00', type: 'Sessão', status: 'scheduled' },
    { id: 'a2', patientId: 'p2', patientName: 'Ricardo Alves', date: '2026-12-12', time: '16:30', type: 'Retorno', status: 'scheduled' },
    { id: 'a3', patientId: 'p3', patientName: 'Beatriz Lima', date: '2026-12-14', time: '09:00', type: 'Avaliação', status: 'scheduled' }
  ],
  records: [
    {
      id: 'r1', patientId: 'p1', patientName: 'Mariana Costa', date: '2026-12-12',
      complaint: 'Dor lombar ao ficar sentada por longos períodos.',
      history: 'Dor iniciou há 3 meses após aumento da carga no trabalho.',
      painScale: 6, rom: 'Amplitude lombar limitada em flexão',
      strength: 'Core grau 3', tests: 'Teste de Schober positivo',
      goals: 'Reduzir dor e recuperar autonomia funcional',
      plan: 'Fortalecimento de core, mobilização e orientação postural',
      procedure: 'Mobilização lombar, fortalecimento de core e orientação postural.',
      evolution: 'Redução da dor e melhora da mobilidade durante o dia.',
      audit: [{ at: '2026-12-12T10:00:00', actor: 'Dra. Helena', action: 'Criado' }]
    },
    {
      id: 'r2', patientId: 'p2', patientName: 'Ricardo Alves', date: '2026-12-11',
      complaint: 'Limitação de amplitude após cirurgia no joelho.',
      history: 'Pós-operatório de reconstrução de LCA há 8 semanas.',
      painScale: 4, rom: 'Flexão de joelho 95 graus',
      strength: 'Quadríceps grau 4', tests: 'Marcha com leve compensação',
      goals: 'Recuperar amplitude e marcha independente',
      plan: 'Alongamento, amplitude, fortalecimento e treino de marcha',
      procedure: 'Alongamentos, exercícios de amplitude e fortalecimento quadríceps.',
      evolution: 'Amplitude aumentada e melhora da estabilidade ao caminhar.',
      audit: [{ at: '2026-12-11T15:30:00', actor: 'Dra. Helena', action: 'Criado' }]
    }
  ],
  packages: [
    { id: 'k1', patientId: 'p1', patientName: 'Mariana Costa', name: 'Plano de 12 sessões', totalSessions: 12, usedSessions: 8, frequency: '2x por semana', startDate: '2026-10-02', status: 'active' },
    { id: 'k2', patientId: 'p2', patientName: 'Ricardo Alves', name: 'Reabilitação pós-operatória', totalSessions: 10, usedSessions: 5, frequency: '2x por semana', startDate: '2026-10-12', status: 'active' }
  ],
  consents: [],
  exercises: [
    { id: 'e1', patientId: 'p1', patientName: 'Mariana Costa', name: 'Prancha abdominal', description: 'Manter o tronco alinhado, sem elevar os quadris.', sets: 3, reps: '20 segundos', frequency: '3x por semana', notes: 'Interromper se houver dor intensa.', status: 'active' },
    { id: 'e2', patientId: 'p1', patientName: 'Mariana Costa', name: 'Mobilização lombar', description: 'Movimento suave para flexionar e estender a coluna.', sets: 2, reps: '10 repetições', frequency: 'Diariamente', notes: 'Executar em ritmo confortável.', status: 'active' }
  ],
  account: {
    email: 'helena@devcore.com',
    passwordSalt: defaultPassword.salt,
    passwordHash: defaultPassword.hash
  },
  profile: {
    name: 'Helena',
    fullName: 'Dra. Helena',
    email: 'helena@devcore.com',
    phone: '',
    birthDate: '',
    crefito: '',
    specialty: 'Fisioterapia',
    degree: 'Fisioterapeuta',
    clinic: '',
    address: '',
    bio: '',
    pixKey: '',
    pixName: ''
  }
};

async function readData() {
  const stored = await selectState('data');
  if (stored) return JSON.parse(stored.value);
  let data;
  try {
    data = JSON.parse(await fs.readFile(dataFile, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    data = seed;
  }
  {
    let changed = false;
    ['appointments','records','packages','consents','exercises'].forEach(key => {
      if (!Array.isArray(data[key])) {
        data[key] = seed[key];
        changed = true;
      }
    });
    if (!data.account) {
      data.account = seed.account;
      changed = true;
    }
    if (!data.profile) {
      data.profile = seed.profile;
      changed = true;
    }
    if (changed) data = { ...data };
  }
  await upsertState('data', JSON.stringify(data));
  return data;
}

async function writeData(data) {
  await upsertState('data', JSON.stringify(data));
}

const id = (prefix) => `${prefix}${Date.now()}${Math.random().toString(16).slice(2, 6)}`;

app.get('/api/health', (_, res) => res.json({ ok: true }));

app.post('/api/login', async (req, res) => {
  const data = await readData();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const passwordValid = process.env.ADMIN_PASSWORD
    ? password === process.env.ADMIN_PASSWORD
    : verifyPassword(password, data.account.passwordSalt, data.account.passwordHash);
  if (email !== data.account.email.toLowerCase() || !passwordValid) {
    return res.status(401).json({ error: 'E-mail ou senha incorretos.' });
  }
  const token = randomBytes(32).toString('hex');
  sessions.set(token, { email, expiresAt: Date.now() + 8 * 60 * 60 * 1000 });
  res.json({ ok: true, token, profile: data.profile });
});

app.post('/api/logout', (req, res) => {
  sessions.delete(req.headers.authorization?.replace(/^Bearer /, '') || '');
  res.json({ ok: true });
});

app.use('/api', (req, res, next) => {
  if (req.path === '/login' || req.path === '/health') return next();
  const token = req.headers.authorization?.replace(/^Bearer /, '');
  const session = token && sessions.get(token);
  if (!session || session.expiresAt < Date.now()) {
    return res.status(401).json({ error: 'Sessão expirada. Entre novamente.' });
  }
  next();
});

app.get('/api/profile', async (_, res) => res.json((await readData()).profile));
app.put('/api/profile', async (req, res) => {
  const data = await readData();
  const nextProfile = { ...data.profile, ...req.body };
  data.profile = nextProfile;
  if (req.body.email) data.account.email = String(req.body.email).trim().toLowerCase();
  await writeData(data);
  res.json(nextProfile);
});

app.put('/api/account/password', async (req, res) => {
  const data = await readData();
  const currentPassword = String(req.body.currentPassword || '');
  const newPassword = String(req.body.newPassword || '');
  if (!verifyPassword(currentPassword, data.account.passwordSalt, data.account.passwordHash)) {
    return res.status(401).json({ error: 'Senha atual incorreta.' });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'A nova senha deve ter pelo menos 6 caracteres.' });
  }
  const nextPassword = createPassword(newPassword);
  if (process.env.ADMIN_PASSWORD) {
    return res.status(400).json({ error: 'Altere ADMIN_PASSWORD nas configurações do servidor.' });
  }
  data.account.passwordSalt = nextPassword.salt;
  data.account.passwordHash = nextPassword.hash;
  await writeData(data);
  sessions.clear();
  res.json({ ok: true });
});

app.get('/api/dashboard', async (_, res) => {
  const data = await readData();
  const income = data.transactions.filter(t => t.type === 'income' && t.status === 'paid').reduce((s, t) => s + t.amount, 0);
  const expense = data.transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  res.json({
    patients: data.patients.length,
    activePatients: data.patients.filter(p => p.status === 'active').length,
    income,
    expense,
    balance: income - expense,
    pending: data.transactions.filter(t => t.status === 'pending').reduce((s, t) => s + t.amount, 0),
    upcoming: data.patients.filter(p => p.nextAppointment).slice(0, 5)
  });
});

app.get('/api/patients', async (_, res) => res.json((await readData()).patients));
app.post('/api/patients', async (req, res) => {
  const data = await readData();
  const patient = { id: id('p'), status: 'active', sessions: 0, totalSessions: 10, payment: 'pending', value: 180, createdAt: new Date().toISOString().slice(0, 10), ...req.body };
  data.patients.unshift(patient);
  await writeData(data);
  res.status(201).json(patient);
});
app.put('/api/patients/:id', async (req, res) => {
  const data = await readData();
  const index = data.patients.findIndex(p => p.id === req.params.id);
  if (index < 0) return res.status(404).json({ error: 'Paciente não encontrado' });
  data.patients[index] = { ...data.patients[index], ...req.body };
  await writeData(data);
  res.json(data.patients[index]);
});
app.delete('/api/patients/:id', async (req, res) => {
  const data = await readData();
  data.patients = data.patients.filter(p => p.id !== req.params.id);
  data.records = data.records.filter(r => r.patientId !== req.params.id);
  data.appointments = data.appointments.filter(a => a.patientId !== req.params.id);
  data.packages = data.packages.filter(p => p.patientId !== req.params.id);
  data.exercises = data.exercises.filter(e => e.patientId !== req.params.id);
  data.consents = data.consents.filter(c => c.patientId !== req.params.id);
  data.transactions = data.transactions.map(t => t.patientId === req.params.id
    ? { ...t, patientId: null, patientName: null }
    : t);
  await writeData(data);
  res.status(204).end();
});

app.get('/api/transactions', async (_, res) => res.json((await readData()).transactions));
app.post('/api/transactions', async (req, res) => {
  const data = await readData();
  const transaction = { id: id('t'), date: new Date().toISOString().slice(0, 10), status: 'paid', ...req.body };
  data.transactions.unshift(transaction);
  await writeData(data);
  res.status(201).json(transaction);
});
app.put('/api/transactions/:id', async (req, res) => {
  const data = await readData();
  const index = data.transactions.findIndex(t => t.id === req.params.id);
  if (index < 0) return res.status(404).json({ error: 'Transação não encontrada' });
  data.transactions[index] = { ...data.transactions[index], ...req.body };
  await writeData(data);
  res.json(data.transactions[index]);
});
app.delete('/api/transactions/:id', async (req, res) => {
  const data = await readData();
  data.transactions = data.transactions.filter(t => t.id !== req.params.id);
  await writeData(data);
  res.status(204).end();
});

app.get('/api/goals', async (_, res) => res.json((await readData()).goals));
app.post('/api/goals', async (req, res) => {
  const data = await readData();
  const goal = { id: id('g'), current: 0, color: 'purple', ...req.body };
  data.goals.push(goal);
  await writeData(data);
  res.status(201).json(goal);
});
app.put('/api/goals/:id', async (req, res) => {
  const data = await readData();
  const index = data.goals.findIndex(g => g.id === req.params.id);
  if (index < 0) return res.status(404).json({ error: 'Meta não encontrada' });
  data.goals[index] = { ...data.goals[index], ...req.body };
  await writeData(data);
  res.json(data.goals[index]);
});
app.delete('/api/goals/:id', async (req, res) => {
  const data = await readData();
  data.goals = data.goals.filter(g => g.id !== req.params.id);
  await writeData(data);
  res.status(204).end();
});

app.get('/api/appointments', async (_, res) => res.json((await readData()).appointments));
app.post('/api/appointments', async (req, res) => {
  const data = await readData();
  const date = String(req.body.date || '');
  const time = String(req.body.time || '');
  if (!date || !time) return res.status(400).json({ error: 'Informe data e horário.' });
  if (new Date(`${date}T12:00`).getDay() === 0) {
    return res.status(400).json({ error: 'Domingos não possuem horários disponíveis.' });
  }
  if (data.appointments.some(a => a.date === date && a.time === time && a.status !== 'cancelled')) {
    return res.status(409).json({ error: 'Este horário já está ocupado.' });
  }
  const appointment = { id: id('a'), status: 'scheduled', ...req.body };
  data.appointments.unshift(appointment);
  await writeData(data);
  res.status(201).json(appointment);
});
app.put('/api/appointments/:id', async (req, res) => {
  const data = await readData();
  const index = data.appointments.findIndex(a => a.id === req.params.id);
  if (index < 0) return res.status(404).json({ error: 'Agendamento não encontrado' });
  data.appointments[index] = { ...data.appointments[index], ...req.body };
  await writeData(data);
  res.json(data.appointments[index]);
});
app.delete('/api/appointments/:id', async (req, res) => {
  const data = await readData();
  data.appointments = data.appointments.filter(a => a.id !== req.params.id);
  await writeData(data);
  res.status(204).end();
});

app.get('/api/records', async (_, res) => res.json((await readData()).records));
app.post('/api/records', async (req, res) => {
  const data = await readData();
  const record = {
    id: id('r'), date: new Date().toISOString().slice(0, 10),
    painScale: 0, rom: '', strength: '', tests: '', history: '', goals: '', plan: '',
    audit: [{ at: new Date().toISOString(), actor: 'Dra. Helena', action: 'Criado' }],
    ...req.body
  };
  data.records.unshift(record);
  await writeData(data);
  res.status(201).json(record);
});
app.put('/api/records/:id', async (req, res) => {
  const data = await readData();
  const index = data.records.findIndex(r => r.id === req.params.id);
  if (index < 0) return res.status(404).json({ error: 'Prontuário não encontrado' });
  const audit = [...(data.records[index].audit || []), { at: new Date().toISOString(), actor: 'Dra. Helena', action: 'Atualizado' }];
  data.records[index] = { ...data.records[index], ...req.body, audit };
  await writeData(data);
  res.json(data.records[index]);
});
app.delete('/api/records/:id', async (req, res) => {
  const data = await readData();
  data.records = data.records.filter(r => r.id !== req.params.id);
  await writeData(data);
  res.status(204).end();
});

app.get('/api/exercises', async (_, res) => res.json((await readData()).exercises));
app.post('/api/exercises', async (req, res) => {
  const data = await readData();
  const patient = data.patients.find(p => p.id === req.body.patientId);
  const exercise = {
    id: id('e'), patientName: patient?.name || 'Paciente', status: 'active',
    sets: 3, reps: '10 repetições', frequency: 'Diariamente', ...req.body
  };
  data.exercises.unshift(exercise);
  await writeData(data);
  res.status(201).json(exercise);
});
app.put('/api/exercises/:id', async (req, res) => {
  const data = await readData();
  const index = data.exercises.findIndex(e => e.id === req.params.id);
  if (index < 0) return res.status(404).json({ error: 'Exercício não encontrado.' });
  data.exercises[index] = { ...data.exercises[index], ...req.body };
  await writeData(data);
  res.json(data.exercises[index]);
});
app.delete('/api/exercises/:id', async (req, res) => {
  const data = await readData();
  data.exercises = data.exercises.filter(e => e.id !== req.params.id);
  await writeData(data);
  res.status(204).end();
});

app.get('/api/packages', async (_, res) => res.json((await readData()).packages));
app.post('/api/packages', async (req, res) => {
  const data = await readData();
  const patient = data.patients.find(p => p.id === req.body.patientId);
  const pkg = {
    id: id('k'), patientName: patient?.name || 'Paciente', usedSessions: 0,
    status: 'active', startDate: new Date().toISOString().slice(0, 10), ...req.body
  };
  data.packages.unshift(pkg);
  const frequency = Number(String(req.body.frequency || '').match(/\d+/)?.[0] || 1);
  const intervalDays = Math.max(1, Math.floor(7 / frequency));
  const slots = ['08:00','09:00','10:00','11:00','14:00','15:00','16:00','17:00','18:00','19:00'];
  let cursor = new Date(`${pkg.startDate}T12:00`);
  let created = 0;
  while (created < Number(pkg.totalSessions)) {
    if (cursor.getDay() !== 0) {
      const date = cursor.toISOString().slice(0, 10);
      const time = slots.find(slot => !data.appointments.some(a => a.date === date && a.time === slot && a.status !== 'cancelled'));
      if (time) {
        data.appointments.unshift({
          id: id('a'), patientId: pkg.patientId, patientName: pkg.patientName,
          date, time, type: 'Sessão', status: 'scheduled', packageId: pkg.id
        });
        created += 1;
      }
    }
    cursor.setDate(cursor.getDate() + intervalDays);
  }
  await writeData(data);
  res.status(201).json(pkg);
});
app.put('/api/packages/:id', async (req, res) => {
  const data = await readData();
  const index = data.packages.findIndex(p => p.id === req.params.id);
  if (index < 0) return res.status(404).json({ error: 'Pacote não encontrado' });
  data.packages[index] = { ...data.packages[index], ...req.body };
  if (req.body.usedSessions !== undefined) {
    const patient = data.patients.find(p => p.id === data.packages[index].patientId);
    if (patient) patient.sessions = Number(req.body.usedSessions);
  }
  await writeData(data);
  res.json(data.packages[index]);
});
app.delete('/api/packages/:id', async (req, res) => {
  const data = await readData();
  data.packages = data.packages.filter(p => p.id !== req.params.id);
  data.appointments = data.appointments.filter(a => a.packageId !== req.params.id);
  await writeData(data);
  res.status(204).end();
});

app.get('/api/consents', async (_, res) => res.json((await readData()).consents || []));
app.get('/api/consents/:patientId', async (req, res) => {
  const data = await readData();
  res.json(data.consents?.filter(c => c.patientId === req.params.patientId) || []);
});
app.post('/api/consents', async (req, res) => {
  const data = await readData();
  const consent = {
    id: id('c'), acceptedAt: new Date().toISOString(),
    ip: req.ip, ...req.body
  };
  data.consents = data.consents || [];
  data.consents.unshift(consent);
  await writeData(data);
  res.status(201).json(consent);
});
app.delete('/api/consents/:id', async (req, res) => {
  const data = await readData();
  data.consents = data.consents.filter(c => c.id !== req.params.id);
  await writeData(data);
  res.status(204).end();
});

const distDir = path.join(__dirname, '../dist');
app.use(express.static(distDir));
app.use((req, res, next) => {
  if (req.method === 'GET' && req.accepts('html')) {
    return res.sendFile(path.join(distDir, 'index.html'));
  }
  next();
});

app.use((err, _, res, __) => {
  console.error(err);
  res.status(500).json({ error: 'Erro interno do servidor' });
});

const port = process.env.PORT || 3001;
app.listen(port, () => console.log(`DevCore CRM API rodando na porta ${port}`));

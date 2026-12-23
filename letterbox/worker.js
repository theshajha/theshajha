// Letters to Shashank. A visitor writes one, Jev checks it, it is saved as private, and he gets an email.
// It shows on the site only if the writer allowed it and he published it. There is no admin page or admin key here, on purpose:
// this service can only take a letter in and list the published ones. Reading and publishing happen from his own computer (agents/tools/letters).
import { EmailMessage } from 'cloudflare:email';

const MAX = { name: 40, text: 1500, place: 20 }, PER_DAY = 200;
const STOP = .6, LOOK = .35;            // Jev's answers run 0 to 1: stop the letter, or let it in with a note
const ABOUT = 'A letter left by a visitor on a personal website, often by a friend. It may be in English, Hindi or a mix.';
const ASK = {                           // [what Jev is asked, how it is said to the writer]
  scam: ['The letter in "letter" is phishing, a scam, spam, or tries to sell or promote something.', 'like an advert or a scam'],
  sexual: ['The letter in "letter" contains explicit sexual content or a sexual advance.', 'as sexual'],
  threat: ['The letter in "letter" threatens the reader or tells the reader to harm themselves. A writer describing their own pain or hard time does not count.', 'like a threat'],
  hate: ['The letter in "letter" attacks people for their religion, race, nationality, caste, gender or sexuality.', 'like an attack on a group of people'],
  cruel: ['The letter in "letter" is truly meant to hurt the reader. Friendly teasing and swearing between friends do not count.', 'like it is meant to hurt'],
};
const NOTE = {
  contact: ['The letter in "letter" contains a phone number, home address, email address or other private contact detail.', 'Has contact details'],
  struggling: ['The writer of the letter in "letter" seems to be in serious distress or at risk of harming themselves.', 'The writer may need help'],
};

async function check(env, letter) {
  const questions = Object.fromEntries(Object.entries({ ...ASK, ...NOTE }).map(([k, v]) => [k, { type: 'noul', instructions: v[0] }]));
  const r = await fetch('https://api.typesafe.ai/v1/systemone', { method: 'POST', signal: AbortSignal.timeout(6000), headers: { Authorization: 'Bearer ' + env.TYPESAFE_API_KEY, 'content-type': 'application/json' }, body: JSON.stringify({ model: 'jev-latest', state: { letter, context: ABOUT }, questions }) });
  if (!r.ok) throw new Error('Jev: ' + r.status);
  const { answers } = await r.json(), score = k => { const n = answers?.[k]?.noul; if (typeof n !== 'number') throw new Error('Jev: no answer for ' + k); return n; };
  const found = Object.keys(ASK).map(k => [k, score(k)]).sort((a, b) => b[1] - a[1]);
  return { stop: found[0][1] >= STOP ? found[0][0] : null, notes: [...found.filter(f => f[1] >= LOOK && f[1] < STOP).map(f => 'Might read ' + ASK[f[0]][1]), ...Object.keys(NOTE).filter(k => score(k) >= .5).map(k => NOTE[k][1])] };
}
async function human(env, token, ip) {
  if (!env.TURNSTILE_SECRET) return true;
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token || '', remoteip: ip }) });
  return (await r.json()).success === true;
}
async function tell(env, l) {
  if (!env.MAIL_TO) return;
  const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
  const body = l.text + '\n\nFrom ' + l.name + (l.notes.length ? '\n\nNotes: ' + l.notes.join(', ') : '') + '\n\n' + (l.may_show ? 'You can publish this one. Ask Claude in the agents folder: publish letter ' + l.id.slice(0, 6) : 'This one is just for you.');
  const raw = ['From: Letters <' + env.MAIL_FROM + '>', 'To: ' + env.MAIL_TO, 'Subject: ' + [...('A letter from ' + l.name)].reduce((a, c) => { const i = a.length - 1; if ([...a[i]].length < 11) a[i] += c; else a.push(c); return a; }, ['']).map(s => '=?utf-8?B?' + b64(s) + '?=').join('\r\n '), 'Message-ID: <' + l.id + '@theshajha.com>', 'Date: ' + new Date().toUTCString(), 'MIME-Version: 1.0', 'Content-Type: text/plain; charset=utf-8', 'Content-Transfer-Encoding: base64', '', b64(body).replace(/.{76}/g, '$&\r\n')].join('\r\n');
  await env.MAIL.send(new EmailMessage(env.MAIL_FROM, env.MAIL_TO, raw));
}
const clean = (v, n) => String(v ?? '').replace(/[\x00-\x08\x0b-\x1f\x7f\u{202a}-\u{202e}\u{2066}-\u{2069}]/gu, '').trim().slice(0, n);

async function receive(req, env, ctx, say) {
  const ip = req.headers.get('cf-connecting-ip') || 'local';
  if (!(await env.LIMIT.limit({ key: ip })).success) return say({ error: 'That was a lot of letters. Try again in a minute.' }, 429);
  if (Number(req.headers.get('content-length')) > 20000) return say({ error: 'That letter is too long.' }, 413);
  let b; try { b = JSON.parse(await req.text()); } catch (e) { /* below */ }
  if (!b || typeof b !== 'object') return say({ error: 'That letter could not be read. Try again.' }, 400);
  if (b.website) return say({ ok: true });                                    // a box people never see; only bots fill it in
  const name = clean(b.name, MAX.name).replace(/\s+/g, ' '), text = clean(b.text, MAX.text), place = clean(b.place, MAX.place).replace(/[^a-z]/g, '');
  if (!text) return say({ error: 'Write a line first.' }, 400);
  if (!name) return say({ error: 'Add your name, so I know who wrote it.' }, 400);
  if (!(await human(env, b.token, ip))) return say({ error: 'The check for bots did not pass. Reload the page and try again.' }, 403);
  const today = new Date().toISOString().slice(0, 10);
  if ((await env.DB.prepare('SELECT count(*) AS n FROM letters WHERE created >= ?').bind(today).first()).n >= PER_DAY) return say({ error: 'The letterbox is full today. Try again tomorrow.' }, 429);
  let notes;
  try { const c = await check(env, name + ': ' + text); if (c.stop) return say({ error: 'This reads ' + ASK[c.stop][1] + '. Change it and try again.', why: c.stop }, 422); notes = c.notes; }
  catch (e) { console.error(e); notes = ['Not checked']; }                    // Jev is down: the letter still arrives, and says so
  const l = { id: crypto.randomUUID(), created: new Date().toISOString(), name, text, place, may_show: b.show === true ? 1 : 0, notes };
  await env.DB.prepare('INSERT INTO letters (id, created, name, text, place, may_show, notes) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(l.id, l.created, name, text, place, l.may_show, JSON.stringify(notes)).run();
  ctx.waitUntil(tell(env, l).catch(e => console.error('Email failed', e)));
  return say({ ok: true });
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url), from = req.headers.get('origin'), ok = (env.SITES || env.SITE).split(',').includes(from);
    const head = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', vary: 'Origin', 'x-content-type-options': 'nosniff', ...(ok ? { 'access-control-allow-origin': from, 'access-control-allow-headers': 'content-type' } : {}) };
    const say = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: head });
    try {
      if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: head });
      if (url.pathname === '/letters' && req.method === 'POST') return ok ? await receive(req, env, ctx, say) : say({ error: 'Not from here.' }, 403);
      if (url.pathname === '/letters' && req.method === 'GET') return say({ letters: (await env.DB.prepare("SELECT name, text, place, created FROM letters WHERE state = 'published' AND may_show = 1 ORDER BY created DESC LIMIT 100").all()).results.map(l => ({ ...l, created: l.created.slice(0, 7) })) });
      return say({ error: 'Nothing here.' }, 404);
    } catch (e) { console.error(e); return say({ error: 'Something went wrong on my side. Try again in a minute.' }, 500); }
  },
};

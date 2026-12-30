// Emails each form to the Journal team. Needs RESEND_API_KEY, SHARE_FROM and SHARE_TO set in Vercel.
const KINDS = { story: 'Story', event: 'Community event', nominate: 'Nomination', fix: 'Correction' };
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'post only' });
  if (!process.env.RESEND_API_KEY) return res.status(503).json({ error: 'not set up' });
  const b = req.body || {};
  if (b.website) return res.status(200).json({ ok: true }); // robots fill the hidden box
  const kind = KINDS[b.kind], a = Array.isArray(b.answers) ? b.answers.slice(0, 20) : [];
  if (!kind || !a.length || !a.every(x => Array.isArray(x) && x.length === 2 && x.every(s => typeof s === 'string' && s.length <= 6000))) return res.status(400).json({ error: 'bad form' });
  const email = (a.find(x => x[0] === 'Your email') || [])[1] || '';
  if (!/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(email)) return res.status(400).json({ error: 'bad email' });
  const photo = typeof b.photo === 'string' && b.photo.length < 4000000 ? b.photo : null;
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.SHARE_FROM, to: [process.env.SHARE_TO], reply_to: email,
      subject: `Village Journal: ${kind} from ${((a.find(x => x[0] === 'Your name') || [])[1] || 'a reader').replace(/[\r\n]+/g, ' ').slice(0, 80)}`,
      text: a.map(x => `${x[0]}\n${x[1]}`).join('\n\n'),
      attachments: photo ? [{ filename: 'photo.jpg', content: photo }] : undefined
    })
  });
  return res.status(r.ok ? 200 : 502).json({ ok: r.ok });
};

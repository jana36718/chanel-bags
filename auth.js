import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SUPABASE_URL = 'https://sognamwnvymcfrjkzriu.supabase.co';
const SUPABASE_KEY = 'sb_publishable_wAFGSg9Glbvxm-VTxv9Qxw_aIHsYexT';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});

/* ---------- the quiet corner ---------- */

const root = document.createElement('div');
root.className = 'auth';
root.innerHTML = [
  '<button class="auth-trigger" type="button" aria-expanded="false">Sign in</button>',
  '<div class="auth-panel" hidden>',
  '  <button class="auth-close" type="button" aria-label="Close">×</button>',
  '  <h2 data-title>Sign in</h2>',
  '  <form data-form novalidate>',
  '    <label class="auth-field"><span>Email</span><input type="email" name="email" autocomplete="email" required></label>',
  '    <label class="auth-field"><span>Password</span><input type="password" name="password" autocomplete="current-password" required minlength="6"></label>',
  '    <div class="auth-actions">',
  '      <button class="auth-submit" type="submit" data-submit>Sign in</button>',
  '      <button class="auth-link" type="button" data-switch>Create an account</button>',
  '    </div>',
  '  </form>',
  '  <div data-session hidden>',
  '    <p class="auth-email" data-who></p>',
  '    <div class="auth-actions"><button class="auth-submit" type="button" data-signout>Sign out</button></div>',
  '  </div>',
  '  <p class="auth-note" data-note></p>',
  '</div>'
].join('\n');

document.body.appendChild(root);

const trigger = root.querySelector('.auth-trigger');
const panel = root.querySelector('.auth-panel');
const title = root.querySelector('[data-title]');
const form = root.querySelector('[data-form]');
const submit = root.querySelector('[data-submit]');
const switcher = root.querySelector('[data-switch]');
const sessionBox = root.querySelector('[data-session]');
const who = root.querySelector('[data-who]');
const note = root.querySelector('[data-note]');
const closeBtn = root.querySelector('.auth-close');

let mode = 'signin';
let current = null;

function setNote(text) { note.textContent = text || ''; }

function setBusy(busy) {
  submit.disabled = busy;
  submit.textContent = busy ? 'One moment' : (mode === 'signin' ? 'Sign in' : 'Create account');
}

function paint() {
  const signedIn = !!current;
  trigger.textContent = signedIn ? current.email : 'Sign in';
  trigger.classList.toggle('is-in', signedIn);
  title.textContent = signedIn ? 'Signed in' : (mode === 'signin' ? 'Sign in' : 'Create an account');
  form.hidden = signedIn;
  sessionBox.hidden = !signedIn;
  if (signedIn) who.textContent = current.email;
  switcher.textContent = mode === 'signin' ? 'Create an account' : 'I already have one';
  form.elements.password.autocomplete = mode === 'signin' ? 'current-password' : 'new-password';
  setBusy(false);
}

function open() {
  panel.hidden = false;
  trigger.setAttribute('aria-expanded', 'true');
  setNote('');
  if (!current) form.elements.email.focus();
}

function close() {
  panel.hidden = true;
  trigger.setAttribute('aria-expanded', 'false');
}

trigger.addEventListener('click', () => (panel.hidden ? open() : close()));
closeBtn.addEventListener('click', close);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });

switcher.addEventListener('click', () => {
  mode = mode === 'signin' ? 'signup' : 'signin';
  setNote('');
  paint();
  form.elements.email.focus();
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = form.elements.email.value.trim();
  const password = form.elements.password.value;
  if (!email || !password) { setNote('Email and password, please.'); return; }

  setBusy(true);
  setNote('');

  if (mode === 'signin') {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) { setNote(error.message); return; }
    current = data.user;
    form.reset();
    paint();
    setNote('');
  } else {
    const { data, error } = await supabase.auth.signUp({ email, password });
    setBusy(false);
    if (error) { setNote(error.message); return; }
    if (data.session) {
      current = data.user;
      form.reset();
      paint();
    } else {
      setNote('Almost there. Check your email for the confirmation link, then sign in.');
    }
  }
});

root.querySelector('[data-signout]').addEventListener('click', async () => {
  await supabase.auth.signOut();
  current = null;
  mode = 'signin';
  paint();
  close();
});

supabase.auth.getSession().then(({ data }) => {
  current = data.session ? data.session.user : null;
  paint();
});

supabase.auth.onAuthStateChange((_event, session) => {
  current = session ? session.user : null;
  paint();
});

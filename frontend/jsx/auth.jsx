// ============================================================
// Đăng nhập / Đăng ký
// ============================================================

function AuthShell({ lang, children }) {
  const t = useT(lang);
  return (
    <main style={{ minHeight: 'calc(100vh - var(--header-h))', background: 'var(--bg-soft)', display: 'grid', placeItems: 'center', padding: '48px 16px' }}>
      <div style={{ width: '100%', maxWidth: 460 }}>{children}</div>
    </main>
  );
}

// VNeID / Google chưa được tích hợp — hiển thị nhưng không cho bấm.
function SocialButtons({ lang }) {
  const t = useT(lang);
  const note = lang === 'en' ? 'Not available yet' : 'Chưa hỗ trợ';
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {[t('login_vneid'), t('login_google')].map((label) =>
      <button key={label} type="button" className="btn btn-secondary" disabled title={note} style={{ width: '100%', justifyContent: 'center' }}>
          {label} — {note}
        </button>
      )}
    </div>
  );
}

function Divider({ label }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, color: 'var(--ink-4)', fontSize: 'var(--fs-13)', margin: '20px 0' }}>
      <span style={{ flex: 1, height: 1, background: 'var(--line)' }}></span>
      {label}
      <span style={{ flex: 1, height: 1, background: 'var(--line)' }}></span>
    </div>
  );
}

function LoginScreen({ lang, navigate, onLogin }) {
  const t = useT(lang);
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      await window.Auth.login(email, password);
      onLogin();
    } catch (err) {
      setError(err.status === 401 ? (lang === 'en' ? 'Wrong email or password.' : 'Email hoặc mật khẩu không đúng.') : window.Citizen.errorText(err, lang));
      setBusy(false);
    }
  };

  return (
    <AuthShell lang={lang}>
      <div style={{ textAlign: 'center', marginBottom: 24, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
        <Logo size={52}/>
        <div>
          <h1 style={{ fontSize: 'var(--fs-24)', fontWeight: 800 }}>{t('login_title')}</h1>
          <p style={{ color: 'var(--ink-3)', fontSize: 'var(--fs-14)', marginTop: 6 }}>{t('login_sub')}</p>
        </div>
      </div>

      <div className="card" style={{ padding: 28, boxShadow: 'var(--shadow-md)' }}>
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <FormError text={error}/>
          <div className="field">
            <label className="field-label" htmlFor="lg-email">{t('email')}</label>
            <input id="lg-email" className="input" type="email" required autoComplete="username" placeholder="ban@email.com" value={email} onChange={(e) => setEmail(e.target.value)}/>
          </div>
          <div className="field">
            <label className="field-label" htmlFor="lg-pass">{t('password')}</label>
            <input id="lg-pass" className="input" type="password" required autoComplete="current-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)}/>
          </div>
          <button type="submit" disabled={busy} className="btn btn-primary btn-lg" style={{ width: '100%', justifyContent: 'center' }}>{t('login_title')}</button>
        </form>

        <Divider label={t('or')}/>
        <SocialButtons lang={lang}/>
      </div>

      <p style={{ textAlign: 'center', marginTop: 18, fontSize: 'var(--fs-14)', color: 'var(--ink-3)' }}>
        {t('no_account')}{' '}
        <a href="#/register" onClick={(e) => { e.preventDefault(); navigate('register'); }} style={{ fontWeight: 700 }}>{t('register')}</a>
      </p>
    </AuthShell>
  );
}

function RegisterScreen({ lang, navigate, onLogin }) {
  const t = useT(lang);
  const [form, setForm] = React.useState({ fullName: '', phone: '', email: '', password: '', password2: '', agree: false });
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const bad = !form.fullName.trim() || !form.phone.trim() ? (lang === 'en' ? 'Enter your name and phone number.' : 'Vui lòng nhập họ tên và số điện thoại.')
      : form.password.length < 8 ? (lang === 'en' ? 'Password needs at least 8 characters.' : 'Mật khẩu cần ít nhất 8 ký tự.')
      : form.password !== form.password2 ? (lang === 'en' ? 'Passwords do not match.' : 'Mật khẩu xác nhận không khớp.')
      : !form.agree ? (lang === 'en' ? 'Please accept the terms.' : 'Bạn cần đồng ý với điều khoản sử dụng.') : '';
    if (bad) { setError(bad); return; }
    setBusy(true); setError('');
    try {
      await window.Citizen.register({ email: form.email.trim(), password: form.password, fullName: form.fullName.trim(), phone: form.phone.trim() });
      await window.Auth.login(form.email, form.password);
      onLogin();
    } catch (err) {
      setError(err.status === 409 ? (lang === 'en' ? 'This email is already registered.' : 'Email này đã được đăng ký.') : window.Citizen.errorText(err, lang));
      setBusy(false);
    }
  };

  const field = (id, key, label, type, placeholder) => (
    <div className="field">
      <label className="field-label" htmlFor={id}>{label} <span className="req">*</span></label>
      <input id={id} className="input" type={type} required placeholder={placeholder} value={form[key]} onChange={set(key)}/>
    </div>
  );

  return (
    <AuthShell lang={lang}>
      <div style={{ textAlign: 'center', marginBottom: 24, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
        <Logo size={52}/>
        <div>
          <h1 style={{ fontSize: 'var(--fs-24)', fontWeight: 800 }}>{t('register_title')}</h1>
          <p style={{ color: 'var(--ink-3)', fontSize: 'var(--fs-14)', marginTop: 6 }}>{t('register_sub')}</p>
        </div>
      </div>

      <div className="card" style={{ padding: 28, boxShadow: 'var(--shadow-md)' }}>
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <FormError text={error}/>
          {field('rg-name', 'fullName', t('full_name'), 'text', 'Nguyễn Văn A')}
          {field('rg-phone', 'phone', t('phone'), 'tel', '09xx xxx xxx')}
          {field('rg-email', 'email', t('email'), 'email', 'ban@email.com')}
          <div className="auth-2col" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            {field('rg-pass', 'password', t('password'), 'password', '••••••••')}
            {field('rg-pass2', 'password2', t('confirm_password'), 'password', '••••••••')}
          </div>
          <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 'var(--fs-14)', color: 'var(--ink-2)', cursor: 'pointer' }}>
            <input id="rg-agree" type="checkbox" checked={form.agree} onChange={set('agree')} style={{ marginTop: 3, accentColor: 'var(--primary)', width: 16, height: 16 }}/>
            {t('agree_terms')}
          </label>
          <button type="submit" disabled={busy} className="btn btn-primary btn-lg" style={{ width: '100%', justifyContent: 'center' }}>{t('register')}</button>
        </form>
      </div>

      <p style={{ textAlign: 'center', marginTop: 18, fontSize: 'var(--fs-14)', color: 'var(--ink-3)' }}>
        {t('have_account')}{' '}
        <a href="#/login" onClick={(e) => { e.preventDefault(); navigate('login'); }} style={{ fontWeight: 700 }}>{t('login')}</a>
      </p>
      <style>{`@media (max-width: 480px) { .auth-2col { grid-template-columns: 1fr !important; } }`}</style>
    </AuthShell>
  );
}

Object.assign(window, { LoginScreen, RegisterScreen });

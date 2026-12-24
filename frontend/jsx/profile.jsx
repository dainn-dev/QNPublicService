// ============================================================
// Tài khoản — Thông tin, Hồ sơ của tôi, Phản ánh của tôi, Thông báo
// ============================================================

function ProfileScreen({ lang, navigate, tab: initialTab, user, onUserChange, onNotificationsChange, onLogout }) {
  const t = useT(lang);
  const [tab, setTab] = React.useState(initialTab || 'info');
  React.useEffect(() => { setTab(initialTab || 'info'); }, [initialTab]);

  const tabs = [
    { id: 'info', icon: 'user', label: t('profile_info') },
    { id: 'requests', icon: 'doc', label: t('my_requests') },
    { id: 'feedback', icon: 'megaphone', label: t('my_feedback') },
    { id: 'notifications', icon: 'bell', label: t('notifications') },
  ];
  const name = (user && (user.fullName || user.email)) || '';

  return (
    <main style={{ minHeight: '70vh' }}>
      <PageHead lang={lang} navigate={navigate}
        crumbs={[{ label: t('profile_title') }]}
        title={t('profile_title')}/>

      <div className="container pf-grid" style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: 28, marginTop: 24, alignItems: 'start', marginBottom: 24 }}>
        {/* Sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card" style={{ padding: '22px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, textAlign: 'center' }}>
            <span style={{ width: 64, height: 64, borderRadius: '50%', background: 'var(--primary-soft-2)', color: 'var(--primary)', display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 22 }}>{initialsOf(name)}</span>
            <div>
              <strong style={{ display: 'block', fontSize: 'var(--fs-15)' }}>{name}</strong>
              <span style={{ fontSize: 'var(--fs-13)', color: 'var(--ink-3)' }}>{(user && user.address) || ''}</span>
            </div>
          </div>
          <nav className="card" style={{ padding: 8, display: 'flex', flexDirection: 'column', gap: 2 }}>
            {tabs.map((tb) => (
              <button key={tb.id} onClick={() => setTab(tb.id)}
                style={{ display: 'flex', alignItems: 'center', gap: 11, border: 'none', borderRadius: 'var(--r-md)', padding: '11px 14px', fontWeight: 600, fontSize: 'var(--fs-14)', textAlign: 'left',
                  background: tab === tb.id ? 'var(--primary-soft)' : 'transparent', color: tab === tb.id ? 'var(--primary)' : 'var(--ink-2)' }}>
                <Icon name={tb.icon} size={17}/>{tb.label}
              </button>
            ))}
            <button onClick={onLogout}
              style={{ display: 'flex', alignItems: 'center', gap: 11, border: 'none', borderRadius: 'var(--r-md)', padding: '11px 14px', fontWeight: 600, fontSize: 'var(--fs-14)', textAlign: 'left', background: 'transparent', color: 'var(--danger)', borderTop: '1px solid var(--line-soft)', marginTop: 4 }}>
              <Icon name="x" size={16}/>{t('logout')}
            </button>
          </nav>
        </div>

        {/* Nội dung */}
        <div>
          {tab === 'info' && (user
            ? <ProfileInfo lang={lang} user={user} onUserChange={onUserChange}/>
            : <ApiState loading lang={lang}/>)}

          {tab === 'requests' && (
            <Loader lang={lang} load={() => window.Citizen.myRequests()}>
              {(items) => <RequestList lang={lang} navigate={navigate} items={items}/>}
            </Loader>
          )}

          {tab === 'feedback' && (
            <Loader lang={lang} load={() => window.Citizen.myFeedback()}>
              {(items) => <FeedbackList lang={lang} navigate={navigate} items={items}/>}
            </Loader>
          )}

          {tab === 'notifications' && (
            <Loader lang={lang} load={() => API.notifications.list(false)}>
              {(items, reload) => <NotificationList lang={lang} navigate={navigate} items={items}
                changed={() => { reload(); onNotificationsChange(); }}/>}
            </Loader>
          )}
        </div>
      </div>
      <style>{`@media (max-width: 760px) { .pf-grid { grid-template-columns: minmax(0, 1fr) !important; } }`}</style>
    </main>
  );
}

function ProfileInfo({ lang, user, onUserChange }) {
  const t = useT(lang);
  const [form, setForm] = React.useState(null);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  const rows = [
    ['fullName', t('full_name')],
    ['phone', t('phone')],
    ['address', t('sp_address')],
  ];

  const save = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      onUserChange(await window.Citizen.saveProfile(form));
      setForm(null);
    } catch (err) { setError(window.Citizen.errorText(err, lang)); }
    setBusy(false);
  };

  return (
    <section className="card" style={{ padding: '24px 28px' }}>
      <h2 style={{ fontSize: 'var(--fs-18)', marginBottom: 8 }}>{t('profile_info')}</h2>
      {form ? (
        <form onSubmit={save} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <FormError text={error}/>
          {rows.map(([k, label]) => (
            <div key={k} className="field">
              <label className="field-label" htmlFor={'pf-' + k}>{label}</label>
              <input id={'pf-' + k} className="input" value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })}/>
            </div>
          ))}
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="submit" className="btn btn-primary" disabled={busy}>{t('save')}</button>
            <button type="button" className="btn btn-secondary" onClick={() => setForm(null)}>{t('cancel')}</button>
          </div>
        </form>
      ) : (
        <>
          {[[t('email'), user.email], ...rows.map(([k, label]) => [label, user[k]])].map(([label, value], i) => (
            <div key={label} style={{ display: 'grid', gridTemplateColumns: 'minmax(90px, 160px) minmax(0, 1fr)', overflowWrap: 'anywhere', gap: 14, padding: '13px 0', borderTop: i ? '1px solid var(--line-soft)' : 'none', fontSize: 'var(--fs-15)' }}>
              <span style={{ color: 'var(--ink-3)', fontSize: 'var(--fs-14)' }}>{label}</span>
              <strong style={{ fontWeight: 600 }}>{value || '—'}</strong>
            </div>
          ))}
          <button className="btn btn-secondary" style={{ marginTop: 18 }}
            onClick={() => setForm({ fullName: user.fullName || '', phone: user.phone || '', address: user.address || '' })}>
            {lang === 'en' ? 'Edit information' : 'Chỉnh sửa thông tin'}
          </button>
        </>
      )}
    </section>
  );
}

function NotificationList({ lang, navigate, items, changed }) {
  const t = useT(lang);
  const unread = items.filter((n) => !n.read).length;
  const open = async (n) => {
    if (!n.read) await API.notifications.markRead(n.id).catch(() => {});
    changed();
    if (n.refRoute && n.refId) navigate(n.refRoute + '/' + n.refId);
  };

  return (
    <section className="card" style={{ padding: '20px 24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 8, flexWrap: 'wrap' }}>
        <h2 style={{ fontSize: 'var(--fs-18)' }}>{t('notif_title')} {unread > 0 && <span style={{ fontSize: 'var(--fs-13)', color: 'var(--primary)', fontWeight: 600 }}>· {unread} {t('notif_unread')}</span>}</h2>
        <button className="btn btn-ghost btn-sm" style={{ color: 'var(--primary)', fontWeight: 600 }} disabled={!unread}
          onClick={async () => { await API.notifications.markAllRead().catch(() => {}); changed(); }}>
          <Icon name="check" size={14}/>{t('notif_mark_all')}
        </button>
      </div>
      {items.length === 0 && <EmptyState icon="bell" title={t('empty')}/>}
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        {items.map((n, i) => (
          <button key={n.id} onClick={() => open(n)}
            style={{ display: 'flex', gap: 13, padding: '14px 6px', background: 'none', border: 'none', borderTop: i ? '1px solid var(--line-soft)' : 'none', textAlign: 'left', cursor: 'pointer', width: '100%', alignItems: 'flex-start' }}>
            <span style={{ width: 36, height: 36, borderRadius: 10, flex: 'none', display: 'grid', placeItems: 'center',
              background: n.kind === 'request' ? 'var(--info-soft)' : n.kind === 'feedback' ? 'var(--warning-soft)' : 'var(--primary-soft)',
              color: n.kind === 'request' ? 'var(--info)' : n.kind === 'feedback' ? 'var(--warning)' : 'var(--primary)' }}>
              <Icon name={n.kind === 'request' ? 'doc' : n.kind === 'feedback' ? 'megaphone' : 'bell'} size={17}/>
            </span>
            <span style={{ flex: 1 }}>
              <span style={{ display: 'block', fontSize: 'var(--fs-14)', fontWeight: n.read ? 500 : 700, color: n.read ? 'var(--ink-2)' : 'var(--ink)', lineHeight: 1.5 }}>{n.text}</span>
              <span style={{ fontSize: 'var(--fs-13)', color: 'var(--ink-4)' }}>{n.at}</span>
            </span>
            {!n.read && <span style={{ width: 9, height: 9, borderRadius: '50%', background: 'var(--primary)', flex: 'none', marginTop: 6 }}></span>}
          </button>
        ))}
      </div>
    </section>
  );
}

Object.assign(window, { ProfileScreen });

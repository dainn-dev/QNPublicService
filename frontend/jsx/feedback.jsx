// ============================================================
// Phản ánh hiện trường — Gửi, Tra cứu, Chi tiết
// ============================================================

function FeedbackHub({ lang, navigate }) {
  const t = useT(lang);
  return (
    <main style={{ minHeight: '70vh' }}>
      <PageHead lang={lang} navigate={navigate}
      crumbs={[{ label: t('nav_feedback') }]}
      title={t('nav_feedback')}
      sub={t('fb_create_sub')}
      actions={
      <button className="btn btn-primary btn-lg" onClick={() => navigate('feedback/create')}>
            <Icon name="megaphone" size={17} />{t('qa_feedback')}
          </button>
      } />
      <div className="container" style={{ marginTop: 24, marginBottom: 24 }}>
        <h2 style={{ fontSize: 'var(--fs-18)', marginBottom: 14 }}>{t('my_feedback')}</h2>
        <Loader lang={lang} load={() => window.Citizen.myFeedback()}>
          {(items) => <FeedbackList lang={lang} navigate={navigate} items={items} />}
        </Loader>
      </div>
    </main>);

}

// ---------- Popup cam kết trước khi gửi phản ánh ----------
function FbConfirmDialog({ lang, onClose, onConfirm }) {
  const t = useT(lang);
  const [agreed, setAgreed] = React.useState(false);
  React.useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 2000, display: 'grid', placeItems: 'center', padding: 18 }}>
      <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'rgba(28,25,23,0.5)' }}></div>
      <div className="fade-up" role="alertdialog" aria-modal="true" aria-label={t('fb_confirm_title')}
        style={{ position: 'relative', background: '#fff', borderRadius: 'var(--r-lg)', boxShadow: 'var(--shadow-pop)', width: '100%', maxWidth: 460, padding: '28px 26px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
          <span style={{ width: 44, height: 44, borderRadius: '50%', background: 'var(--warning-soft)', color: 'var(--warning)', display: 'grid', placeItems: 'center', flex: 'none' }}>
            <Icon name="alert" size={22}/>
          </span>
          <h2 style={{ fontSize: 'var(--fs-18)' }}>{t('fb_confirm_title')}</h2>
        </div>
        <p style={{ fontSize: 'var(--fs-14)', color: 'var(--ink-2)', lineHeight: 1.7 }}>{t('fb_confirm_text')}</p>
        <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 'var(--fs-14)', fontWeight: 600, color: 'var(--ink)', cursor: 'pointer', marginTop: 16, background: 'var(--bg-soft)', border: '1px solid var(--line)', borderRadius: 'var(--r-md)', padding: '12px 14px' }}>
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} style={{ marginTop: 3, accentColor: 'var(--primary)', width: 16, height: 16 }}/>
          {t('fb_confirm_agree')}
        </label>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
          <button className="btn btn-secondary" onClick={onClose}>{t('cancel')}</button>
          <button className="btn btn-primary" disabled={!agreed} onClick={onConfirm}><Icon name="send" size={15}/>{t('fb_confirm_send')}</button>
        </div>
      </div>
    </div>
  );
}

// ---------- Gửi phản ánh ----------
function CreateFeedback({ lang, navigate }) {
  const t = useT(lang);
  const [confirming, setConfirming] = React.useState(false);
  const [catId, setCatId] = React.useState('');
  const [files, setFiles] = React.useState([]);
  const [gps, setGps] = React.useState(null);
  const [submitted, setSubmitted] = React.useState(null);
  const [form, setForm] = React.useState({ title: '', desc: '', address: '' });
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const openConfirm = () => {
    if (!catId || !form.title.trim() || !form.desc.trim() || !form.address.trim()) {
      setError(lang === 'en' ? 'Choose a category and fill in title, description and address.' : 'Vui lòng chọn loại phản ánh và nhập tiêu đề, mô tả, địa chỉ.');
      return;
    }
    setError(''); setConfirming(true);
  };
  const send = async () => {
    setConfirming(false); setBusy(true);
    let created = null;
    try {
      created = await window.Citizen.submitFeedback({
        categoryId: catId, title: form.title.trim(), description: form.desc.trim(), address: form.address.trim(),
        latitude: gps ? +gps[0].toFixed(6) : null, longitude: gps ? +gps[1].toFixed(6) : null,
      });
      for (const f of files) await window.Citizen.attachToFeedback(created.rawId, f);
      setSubmitted(created);
    } catch (err) {
      if (created) setSubmitted({ ...created, uploadFailed: true });
      else setError(window.Citizen.errorText(err, lang));
    }
    setBusy(false);
  };

  // Bản đồ chọn vị trí
  const mapDiv = React.useRef(null);
  const mapRef = React.useRef(null);
  const markerRef = React.useRef(null);
  React.useEffect(() => {
    if (!mapDiv.current || mapRef.current) return;
    const map = L.map(mapDiv.current, { scrollWheelZoom: false }).setView([15.121, 108.794], 14);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap contributors', maxZoom: 19 }).addTo(map);
    map.on('click', (e) => {
      setGps([e.latlng.lat, e.latlng.lng]);
      if (markerRef.current) markerRef.current.remove();
      const icon = L.divIcon({ className: '', html: `<div style="width:30px;height:30px;border-radius:50% 50% 50% 4px;transform:rotate(-45deg);background:var(--primary);border:2.5px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.3);"></div>`, iconSize: [30, 30], iconAnchor: [15, 27] });
      markerRef.current = L.marker(e.latlng, { icon }).addTo(map);
    });
    mapRef.current = map;
    return () => {map.remove();mapRef.current = null;};
  }, [submitted]);

  if (submitted) {
    return (
      <main style={{ minHeight: '70vh', display: 'grid', placeItems: 'center', padding: '60px 16px' }}>
        <div className="card fade-up" style={{ maxWidth: 520, width: '100%', padding: '44px 36px', textAlign: 'center', boxShadow: 'var(--shadow-lg)' }}>
          <span style={{ width: 72, height: 72, borderRadius: '50%', background: 'var(--success-soft)', color: 'var(--success)', display: 'inline-grid', placeItems: 'center', marginBottom: 20 }}>
            <Icon name="check" size={34} stroke={2.4} />
          </span>
          <h1 style={{ fontSize: 'var(--fs-24)', fontWeight: 800 }}>{t('fb_success_title')}</h1>
          <p style={{ color: 'var(--ink-3)', marginTop: 10 }}>{t('fb_success_sub')}</p>
          <div style={{ fontSize: 'var(--fs-24)', fontWeight: 800, letterSpacing: '0.04em', color: 'var(--primary)', background: 'var(--primary-soft)', borderRadius: 'var(--r-md)', padding: '12px 18px', margin: '14px 0 18px', fontVariantNumeric: 'tabular-nums' }}>
            {submitted.code}
          </div>
          {submitted.uploadFailed && <FormError text={lang === 'en' ? 'Some files could not be uploaded.' : 'Một số tệp chưa tải lên được.'} />}
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 16, flexWrap: 'wrap' }}>
            <button className="btn btn-secondary" onClick={() => navigate('home')}>{t('nav_home')}</button>
            <button className="btn btn-primary" onClick={() => navigate('feedback')}>{t('fb_track_title')}</button>
          </div>
        </div>
      </main>);

  }

  return (
    <main style={{ minHeight: '70vh' }}>
      <PageHead lang={lang} navigate={navigate}
      crumbs={[{ label: t('nav_feedback'), route: 'feedback' }, { label: t('fb_create_title') }]}
      title={t('fb_create_title')} sub={t('fb_create_sub')} />

      <div className="container fbc-grid" style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: 24, marginTop: 24, alignItems: 'start', marginBottom: 24, maxWidth: 1080 }}>
        <div className="card" style={{ padding: '26px 28px', display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Loại phản ánh */}
          <div className="field">
            <span className="field-label">{t('fb_category')} <span className="req">*</span></span>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 10 }}>
              {window.DATA.feedbackCategories.map((c) =>
              <button key={c.id} type="button" onClick={() => setCatId(c.id)}
              style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, border: '1.5px solid', borderColor: catId === c.id ? 'var(--primary)' : 'var(--line)', background: catId === c.id ? 'var(--primary-soft)' : '#fff', color: catId === c.id ? 'var(--primary)' : 'var(--ink-2)', borderRadius: 'var(--r-md)', padding: '14px 10px', fontWeight: 600, fontSize: 'var(--fs-13)' }}>
                  <Icon name={c.icon} size={21} />{pick(c, lang)}
                </button>
              )}
            </div>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="fb-title">{t('fb_title_field')} <span className="req">*</span></label>
            <input id="fb-title" className="input" maxLength={255} placeholder={t('fb_title_ph')} value={form.title} onChange={set('title')} />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="fb-desc">{t('svc_description')} <span className="req">*</span></label>
            <textarea id="fb-desc" className="textarea" maxLength={4000} placeholder={t('fb_desc_ph')} value={form.desc} onChange={set('desc')}></textarea>
          </div>
          <div className="field">
            <label className="field-label" htmlFor="fb-addr">{t('fb_address')} <span className="req">*</span></label>
            <input id="fb-addr" className="input" placeholder={t('fb_address_ph')} value={form.address} onChange={set('address')} />
          </div>

          {/* Ảnh/video */}
          <div className="field">
            <span className="field-label">{t('fb_media')}</span>
            <UploadBox lang={lang} hintKey="fb_media_hint" files={files} setFiles={setFiles} />
          </div>

          <FormError text={error} />
          <button className="btn btn-primary btn-lg" style={{ justifyContent: 'center' }} disabled={busy} onClick={openConfirm}>
            <Icon name="send" size={17} />{t('fb_submit')}
          </button>
          {confirming && (
            <FbConfirmDialog lang={lang} onClose={() => setConfirming(false)}
              onConfirm={send}/>
          )}
        </div>

        {/* Bản đồ chọn GPS */}
        <div className="card" style={{ overflow: 'hidden', position: 'sticky', top: 'calc(var(--header-h) + 16px)' }}>
          <div style={{ padding: '16px 20px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <h2 style={{ fontSize: 'var(--fs-16)' }}>{t('fb_gps')}</h2>
            <span style={{ fontSize: 'var(--fs-13)', color: gps ? 'var(--success)' : 'var(--ink-4)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 5 }}>
              {gps ? <><Icon name="check" size={14} />{gps[0].toFixed(4)}, {gps[1].toFixed(4)}</> : t('fb_gps_pick')}
            </span>
          </div>
          <div ref={mapDiv} style={{ height: 420, zIndex: 0, position: 'relative' }}></div>
        </div>
      </div>
      <style>{`@media (max-width: 880px) { .fbc-grid { grid-template-columns: 1fr !important; } .fbc-grid > div { position: static !important; } }`}</style>
    </main>);

}

// ---------- Chi tiết phản ánh ----------
function FeedbackDetail({ lang, navigate, feedbackId }) {
  return (
    <Loader lang={lang} deps={[feedbackId]} load={() => window.Citizen.feedback(feedbackId)}>
      {(f, reload) => <FeedbackView lang={lang} navigate={navigate} f={f} reload={reload} />}
    </Loader>);

}

function FeedbackView({ lang, navigate, f, reload }) {
  const t = useT(lang);
  const c = window.DATA.feedbackCategories.find((x) => x.id === f.categoryId) || { vi: '', en: '' };
  const [reply, setReply] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  const response = f.history.slice().reverse().find((h) => h.note && ['resolved', 'rejected', 'closed'].includes(h.status));
  const hasGps = f.lat != null && f.lng != null;

  const send = async (e) => {
    e.preventDefault();
    if (!reply.trim()) return;
    setBusy(true); setError('');
    try { await window.Citizen.commentFeedback(f.rawId, reply.trim()); setReply(''); reload(); }
    catch (err) { setError(window.Citizen.errorText(err, lang)); }
    setBusy(false);
  };

  return (
    <main>
      <PageHead lang={lang} navigate={navigate}
      crumbs={[{ label: t('nav_feedback'), route: 'feedback' }, { label: f.code }]}
      title={f.title}
      sub={`${f.code} · ${pick(c, lang)} · ${f.submitted}`}
      actions={<StatusBadge status={f.status} map={window.FB_STATUS_META} lang={lang} />} />

      <div className="container fbd-grid" style={{ display: 'grid', gridTemplateColumns: hasGps ? '1.5fr 1fr' : '1fr', gap: 24, marginTop: 24, alignItems: 'start', marginBottom: 24 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {/* Thông tin sự việc */}
          <section className="card" style={{ padding: '22px 24px' }}>
            <h2 style={{ fontSize: 'var(--fs-18)', marginBottom: 12 }}>{t('fb_issue_info')}</h2>
            <p style={{ fontSize: 'var(--fs-15)', color: 'var(--ink-2)', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>{f.desc}</p>
            <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', marginTop: 14, fontSize: 'var(--fs-14)', color: 'var(--ink-3)' }}>
              <Icon name="mappin" size={16} style={{ marginTop: 2, color: 'var(--primary)' }} />{f.address}
            </div>
            {/* Tệp đính kèm */}
            {f.attachments.length > 0 && <>
              <h3 style={{ fontSize: 'var(--fs-14)', color: 'var(--ink-3)', textTransform: 'uppercase', letterSpacing: '0.04em', margin: '20px 0 10px' }}>{t('fb_attachments')}</h3>
              <FileLinks files={f.attachments} />
            </>}
          </section>

          {/* Tiến trình */}
          <section className="card" style={{ padding: '22px 24px' }}>
            <h2 style={{ fontSize: 'var(--fs-18)', marginBottom: 18 }}>{t('fb_timeline')}</h2>
            <Timeline items={toTimeline(f.history)} statusMap={window.FB_STATUS_META} lang={lang} />
          </section>

          {/* Phản hồi chính thức */}
          {response &&
          <section className="card" style={{ padding: '22px 24px', background: 'var(--success-soft)', borderColor: 'var(--success-border)' }}>
              <h2 style={{ fontSize: 'var(--fs-18)', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 9 }}>
                <Icon name="check" size={19} style={{ color: 'var(--success)' }} />{t('fb_response')}
              </h2>
              <p style={{ fontSize: 'var(--fs-15)', color: 'var(--ink-2)', lineHeight: 1.7 }}>{response.note}</p>
            </section>
          }

          <section className="card" style={{ padding: '22px 24px' }}>
            <h2 style={{ fontSize: 'var(--fs-18)', marginBottom: 8 }}>{lang === 'en' ? 'Messages' : 'Trao đổi'}</h2>
            <CommentList items={f.comments} />
            <form onSubmit={send} style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10 }}>
              <textarea id="fb-reply" className="textarea" maxLength={4000} aria-label={lang === 'en' ? 'Your message' : 'Nội dung trao đổi'} placeholder={lang === 'en' ? 'Write a message…' : 'Nhập nội dung trao đổi…'} value={reply} onChange={(e) => setReply(e.target.value)}></textarea>
              <FormError text={error} />
              <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-end' }} disabled={busy || !reply.trim()}><Icon name="send" size={15} />{t('submit')}</button>
            </form>
          </section>
        </div>

        {/* Bản đồ vị trí */}
        {hasGps &&
        <div className="card" style={{ overflow: 'hidden', position: 'sticky', top: 'calc(var(--header-h) + 16px)' }}>
            <div style={{ padding: '16px 20px 12px' }}>
              <h2 style={{ fontSize: 'var(--fs-16)' }}>{t('fb_gps')}</h2>
            </div>
            <OsmMap height={320} points={[{ ...f, vi: f.title, open: true }]} center={[f.lat, f.lng]} zoom={16} radius="0" />
          </div>
        }
      </div>
      <style>{`@media (max-width: 880px) { .fbd-grid { grid-template-columns: 1fr !important; } .fbd-grid > div { position: static !important; } }`}</style>
    </main>);

}

Object.assign(window, { FeedbackHub, CreateFeedback, FeedbackDetail });

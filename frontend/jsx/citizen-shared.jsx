// ============================================================
// Thành phần dùng chung cho các màn hình cá nhân của công dân
// ============================================================

// Tải dữ liệu rồi render; children nhận (data, reload).
function Loader({ lang, load, deps = [], children }) {
  const { data, loading, error, reload } = useApiData(load, deps);
  if (data == null) {
    if (error && (error.status === 404 || error.status === 403)) return <EmptyState icon="alert" title={lang === 'en' ? 'Not found' : 'Không tìm thấy'} />;
    return <ApiState loading={!error} error={error} reload={reload} lang={lang} minHeight={220} />;
  }
  return children(data, reload);
}

function FormError({ text }) {
  if (!text) return null;
  return (
    <p role="alert" style={{ color: 'var(--danger)', background: 'var(--danger-soft)', border: '1px solid var(--danger-border)', borderRadius: 'var(--r-md)', padding: '10px 14px', fontSize: 'var(--fs-14)' }}>{text}</p>);

}

function NotFoundScreen({ lang, navigate, back }) {
  const t = useT(lang);
  return (
    <main style={{ minHeight: '60vh' }}>
      <div className="container" style={{ textAlign: 'center', paddingTop: 60 }}>
        <EmptyState icon="alert" title={lang === 'en' ? 'Not found' : 'Không tìm thấy'} />
        <button className="btn btn-secondary" onClick={() => navigate(back)}><Icon name="arrowleft" size={16} />{t('back')}</button>
      </div>
    </main>);

}

function ListCard({ icon, onClick, top, title, sub }) {
  return (
    <button onClick={onClick} className="card card-hover"
    style={{ padding: '18px 22px', background: '#fff', textAlign: 'left', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 16, width: '100%' }}>
      <span style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--primary-soft)', color: 'var(--primary)', display: 'grid', placeItems: 'center', flex: 'none' }}>
        <Icon name={icon} size={20} />
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>{top}</span>
        <span style={{ display: 'block', fontSize: 'var(--fs-14)', fontWeight: 600, marginTop: 3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{title}</span>
        <span style={{ fontSize: 'var(--fs-13)', color: 'var(--ink-4)' }}>{sub}</span>
      </span>
      <Icon name="chevronright" size={18} style={{ color: 'var(--ink-4)' }} />
    </button>);

}

function RequestList({ lang, navigate, items }) {
  const t = useT(lang);
  if (!items.length) return <EmptyState icon="filesearch" title={t('empty')} />;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {items.map((r) => {
        const s = window.DATA.services.find((x) => x.id === r.serviceId);
        return (
          <ListCard key={r.rawId} icon="doc" onClick={() => navigate('requests/' + r.rawId)}
          top={<><strong style={{ fontSize: 'var(--fs-14)', fontVariantNumeric: 'tabular-nums' }}>{r.code}</strong><StatusBadge status={r.status} map={window.STATUS_META} lang={lang} /></>}
          title={s ? pick(s, lang) : ''} sub={`${t('track_submitted_date')}: ${r.submitted}`} />);

      })}
    </div>);

}

function FeedbackList({ lang, navigate, items }) {
  const t = useT(lang);
  if (!items.length) return <EmptyState icon="megaphone" title={t('empty')} />;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {items.map((f) => {
        const c = window.DATA.feedbackCategories.find((x) => x.id === f.categoryId) || { icon: 'megaphone', vi: '', en: '' };
        return (
          <ListCard key={f.rawId} icon={c.icon} onClick={() => navigate('feedback/' + f.rawId)}
          top={<><strong style={{ fontSize: 'var(--fs-14)', fontVariantNumeric: 'tabular-nums', color: 'var(--ink-3)' }}>{f.code}</strong><StatusBadge status={f.status} map={window.FB_STATUS_META} lang={lang} /></>}
          title={f.title} sub={`${pick(c, lang)} · ${f.submitted}`} />);

      })}
    </div>);

}

function toTimeline(history) {
  return history.map((h) => ({ status: h.status, at: h.at, noteVi: h.note, noteEn: h.note }));
}

function FileLinks({ files }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {files.map((d) =>
      <a key={d.id} href={d.url} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', gap: 10, border: '1px solid var(--line)', borderRadius: 'var(--r-md)', padding: '10px 13px', fontSize: 'var(--fs-14)', color: 'inherit', textDecoration: 'none' }}>
          <Icon name="doc" size={17} style={{ color: 'var(--primary)', flex: 'none' }} />
          <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.fileName || d.url}</span>
          <Icon name="external" size={14} style={{ color: 'var(--ink-4)' }} />
        </a>
      )}
    </div>);

}

function CommentList({ items }) {
  return items.map((c) =>
  <div key={c.id} style={{ padding: '10px 0', borderTop: '1px solid var(--line-soft)', fontSize: 'var(--fs-14)' }}>
      <strong>{c.authorName}</strong> <span style={{ color: 'var(--ink-4)', fontSize: 'var(--fs-13)' }}>{c.at}</span>
      <p style={{ color: 'var(--ink-2)', marginTop: 2, whiteSpace: 'pre-wrap' }}>{c.content}</p>
    </div>
  );
}

Object.assign(window, { Loader, FormError, NotFoundScreen, ListCard, RequestList, FeedbackList, toTimeline, FileLinks, CommentList });

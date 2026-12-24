// ============================================================
// Trang quản trị — Người dùng & Cán bộ. Dữ liệu API thật:
//   - Người dùng: api/admin/users (danh sách, tạo, hồ sơ, vai trò, khóa/mở)
//   - Cán bộ:     api/admin/officers (hồ sơ cán bộ, khối lượng đang xử lý)
// ============================================================

const AD_USER_PAGE_SIZE = 8;

const adIsSuper = () => ((window.ADATA.me && window.ADATA.me.roles) || []).map((r) => String(r).toLowerCase()).indexOf('super') !== -1;

// Gọi fn sau khi người dùng ngừng gõ.
function useDebounced(value, delay = 300) {
  const [out, setOut] = React.useState(value);
  React.useEffect(() => {
    const h = setTimeout(() => setOut(value), delay);
    return () => clearTimeout(h);
  }, [value, delay]);
  return out;
}

function AdFormError({ text }) {
  if (!text) return null;
  return (
    <div role="alert" style={{ background: 'var(--danger-soft)', border: '1px solid var(--danger-border)', color: 'var(--danger)', borderRadius: 'var(--r-md)', padding: '10px 12px', fontSize: 'var(--fs-13)', fontWeight: 600 }}>
      {text}
    </div>);
}

function AdField({ id, label, required, hint, children }) {
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>{label} {required && <span className="req">*</span>}</label>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </div>);
}

// Lỗi từ API → một dòng hiển thị cho người dùng.
const adErrorText = (err, t) => window.API.errorDetail(err) || t('dt_save_error');

function UserFormModal({ lang, user, onClose, onSaved }) {
  const t = useT(lang);
  const API = window.API;
  const isEdit = !!user;
  const [form, setForm] = React.useState(isEdit
    ? { fullName: user.fullName, phone: user.phone, email: user.email, address: user.address, roles: user.roles }
    : { fullName: '', phone: '', email: '', address: '', password: '', role: 'citizen' });
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const meId = window.ADATA.me.id;

  const lockedRole = (r) => (r === 'super' && !adIsSuper()) || (isEdit && user.id === meId && (r === 'admin' || r === 'super'));
  const toggleRole = (r) => set('roles', form.roles.indexOf(r) !== -1 ? form.roles.filter((x) => x !== r) : form.roles.concat(r));

  const submit = () => {
    if (busy) return;
    setBusy(true);
    setError('');
    let call;
    if (isEdit) {
      const added = form.roles.filter((r) => user.roles.indexOf(r) === -1);
      const removed = user.roles.filter((r) => form.roles.indexOf(r) === -1);
      call = API.admin.users.updateProfile(user.id, form)
        .then(() => Promise.all(added.map((r) => API.admin.users.addRole(user.id, r))))
        .then(() => Promise.all(removed.map((r) => API.admin.users.removeRole(user.id, r))));
    } else {
      call = API.admin.users.create(form);
    }
    call.then(onSaved).catch((err) => { setError(adErrorText(err, t)); setBusy(false); });
  };

  const valid = form.fullName.trim() && (isEdit || (form.email.trim() && form.password.length >= 8));

  return (
    <Modal title={isEdit ? t('u_edit') + ' — ' + user.name : t('u_create')} onClose={onClose}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <AdField id="uf-name" label={t('full_name')} required>
          <input id="uf-name" className="input" value={form.fullName} onChange={(e) => set('fullName', e.target.value)} placeholder="Nguyễn Văn A" />
        </AdField>
        <AdField id="uf-email" label={t('email')} required={!isEdit}>
          <input id="uf-email" className="input" type="email" autoComplete="off" value={form.email} disabled={isEdit} onChange={(e) => set('email', e.target.value)} placeholder="ban@email.com" />
        </AdField>
        {!isEdit &&
          <AdField id="uf-password" label={t('ad_login_password')} required hint={lang === 'en' ? 'At least 8 characters' : 'Tối thiểu 8 ký tự'}>
            <input id="uf-password" className="input" type="password" autoComplete="new-password" value={form.password} onChange={(e) => set('password', e.target.value)} />
          </AdField>}
        <AdField id="uf-phone" label={t('phone')}>
          <input id="uf-phone" className="input" value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="09xx xxx xxx" />
        </AdField>
        <AdField id="uf-address" label={t('sp_address')}>
          <input id="uf-address" className="input" value={form.address} onChange={(e) => set('address', e.target.value)} />
        </AdField>
        {isEdit ? (
          <div className="field">
            <span className="field-label">{t('u_role')}</span>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              {window.ADATA.roles.map((r) =>
                <label key={r} style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 'var(--fs-14)', opacity: lockedRole(r) ? 0.5 : 1 }}>
                  <input type="checkbox" name={'role-' + r} checked={form.roles.indexOf(r) !== -1} disabled={lockedRole(r)} onChange={() => toggleRole(r)} style={{ accentColor: 'var(--primary)', width: 16, height: 16 }} />
                  {t(window.ROLE_META[r].labelKey)}
                </label>)}
            </div>
          </div>
        ) : (
          <AdField id="uf-role" label={t('u_role')}>
            <select id="uf-role" className="select" value={form.role} onChange={(e) => set('role', e.target.value)}>
              {window.ADATA.roles.filter((r) => r !== 'super' || adIsSuper()).map((r) => <option key={r} value={r}>{t(window.ROLE_META[r].labelKey)}</option>)}
            </select>
          </AdField>
        )}
        <AdFormError text={error} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
        <button className="btn btn-secondary" onClick={onClose} disabled={busy}>{t('cancel')}</button>
        <button className="btn btn-primary" disabled={busy || !valid} onClick={submit}>{busy ? t('loading') : t('save')}</button>
      </div>
    </Modal>);
}

function AdminUsers({ lang, showToast }) {
  const t = useT(lang);
  const API = window.API;
  const [fRole, setFRole] = React.useState('all');
  const [q, setQ] = React.useState('');
  const [page, setPage] = React.useState(1);
  const [editing, setEditing] = React.useState(undefined); // undefined=đóng, null=tạo mới, object=sửa
  const search = useDebounced(q.trim());

  React.useEffect(() => { setPage(1); }, [search, fRole]);

  const query = useApiData((signal) => API.admin.users.list({ page, pageSize: AD_USER_PAGE_SIZE, search, role: fRole }, { signal }), [page, search, fRole]);
  const data = query.data;
  const rows = (data && data.items) || [];
  const total = data ? data.total : 0;

  const toggleActive = (u) => API.admin.users.setActive(u.id, !u.active)
    .then(() => { showToast(t('dt_saved')); query.reload(); })
    .catch((err) => showToast(adErrorText(err, t)));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <PageTitle title={t('ad_users')} sub={`${total} ${t('results')}`}
        actions={<button className="btn btn-primary" onClick={() => setEditing(null)}><Icon name="user" size={16} />{t('u_create')}</button>} />

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '0 1 300px', minWidth: 200 }}>
          <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-4)', display: 'grid' }}><Icon name="search" size={16} /></span>
          <input className="input" style={{ paddingLeft: 38, paddingTop: 9, paddingBottom: 9, fontSize: 'var(--fs-14)' }} placeholder={t('n_recipients_ph')} value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="ad-tabs">
          <button className={'ad-tab' + (fRole === 'all' ? ' active' : '')} onClick={() => setFRole('all')}>{t('all')}</button>
          {window.ADATA.roles.map((r) =>
            <button key={r} className={'ad-tab' + (fRole === r ? ' active' : '')} onClick={() => setFRole(r)}>{t(window.ROLE_META[r].labelKey)}</button>)}
        </div>
      </div>

      <CrudLoader loading={query.loading && !data} error={query.error} reload={query.reload} lang={lang}>
        <div className="card op-table-scroll" style={{ background: '#fff', overflowX: 'auto' }}>
          <table className="op-table">
            <thead>
              <tr>
                <th>{t('full_name')}</th>
                <th>{t('phone')} / {t('email')}</th>
                <th>{t('u_role')}</th>
                <th>{t('u_status')}</th>
                <th>{t('u_last_login')}</th>
                <th style={{ width: 200 }}>{t('tbl_actions')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((u) =>
                <tr key={u.id} style={{ opacity: u.active ? 1 : 0.55 }}>
                  <td>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--bg-sunken)', display: 'grid', placeItems: 'center', fontWeight: 700, fontSize: 12, color: 'var(--ink-2)', flex: 'none' }}>
                        {u.name.split(' ').slice(-1)[0].charAt(0).toUpperCase()}
                      </span>
                      <strong style={{ fontSize: 'var(--fs-14)', whiteSpace: 'nowrap' }}>{u.name}</strong>
                    </span>
                  </td>
                  <td>
                    <span style={{ display: 'block', fontSize: 'var(--fs-13)' }}>{u.phone || '—'}</span>
                    <span style={{ fontSize: 'var(--fs-12)', color: 'var(--ink-4)' }}>{u.email}</span>
                  </td>
                  <td>
                    <span style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                      {u.roles.map((r) => window.ROLE_META[r]
                        ? <StatusBadge key={r} status={r} map={window.ROLE_META} lang={lang} />
                        : <Badge key={r} tone="neutral">{r}</Badge>)}
                    </span>
                  </td>
                  <td><Badge tone={u.active ? 'success' : 'neutral'}>{t(u.active ? 'u_active' : 'u_disabled')}</Badge></td>
                  <td style={{ fontSize: 'var(--fs-13)', color: 'var(--ink-3)', whiteSpace: 'nowrap' }}>{u.lastLogin || t('u_never')}</td>
                  <td>
                    <span style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-secondary btn-sm" onClick={() => setEditing(u)}>{t('u_edit')}</button>
                      {u.id !== window.ADATA.me.id &&
                        <button className="btn btn-sm" style={{ background: u.active ? 'var(--danger-soft)' : 'var(--success-soft)', color: u.active ? 'var(--danger)' : 'var(--success)' }} onClick={() => toggleActive(u)}>
                          {t(u.active ? 'u_disable' : 'u_enable')}
                        </button>}
                    </span>
                  </td>
                </tr>)}
            </tbody>
          </table>
          {total === 0 && <EmptyState title={t('empty')} />}
          {data && <Pagination page={data.page} pageCount={data.totalPages} setPage={setPage}
            from={total ? (data.page - 1) * data.pageSize + 1 : 0} to={Math.min(data.page * data.pageSize, total)} total={total} lang={lang} />}
        </div>
      </CrudLoader>

      {editing !== undefined &&
        <UserFormModal lang={lang} user={editing} onClose={() => setEditing(undefined)}
          onSaved={() => { setEditing(undefined); showToast(t('dt_saved')); query.reload(); }} />}
    </div>);
}

// ---------- Cán bộ ----------
// Tìm tài khoản để tạo hồ sơ cán bộ.
function AccountPicker({ lang, taken, picked, onPick }) {
  const t = useT(lang);
  const [q, setQ] = React.useState('');
  const [matches, setMatches] = React.useState([]);
  const search = useDebounced(q.trim(), 250);

  React.useEffect(() => {
    if (!search) { setMatches([]); return; }
    let active = true;
    window.API.admin.searchUsers(search)
      .then((list) => { if (active) setMatches(list.filter((u) => !taken.has(u.id)).slice(0, 5)); })
      .catch(() => { if (active) setMatches([]); });
    return () => { active = false; };
  }, [search]);

  if (picked) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 'var(--fs-14)' }}>
        <strong>{picked.name}</strong><span style={{ color: 'var(--ink-3)' }}>{picked.email}</span>
        <button type="button" className="btn btn-secondary btn-sm" style={{ marginLeft: 'auto' }} onClick={() => onPick(null)}>{t('u_edit')}</button>
      </div>);
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <input id="of-account" className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('n_recipients_ph')} autoComplete="off" />
      {matches.map((u) =>
        <button key={u.id} type="button" onClick={() => { onPick(u); setQ(''); setMatches([]); }}
          style={{ textAlign: 'left', border: '1px solid var(--line)', background: '#fff', borderRadius: 'var(--r-md)', padding: '8px 12px', cursor: 'pointer', fontSize: 'var(--fs-13)' }}>
          <strong>{u.name}</strong> · {u.email}
        </button>)}
    </div>);
}

function OfficerEditModal({ lang, officer, officers, points, onClose, onSaved }) {
  const t = useT(lang);
  const API = window.API;
  const isEdit = !!officer;
  const [account, setAccount] = React.useState(null);
  const [form, setForm] = React.useState(officer
    ? { userId: officer.userId, fullName: officer.fullName, department: officer.department || '', position: officer.position || '', phoneNumber: officer.phoneNumber || '', area: officer.area || '', servicePointId: officer.servicePointId || '', isActive: officer.isActive }
    : { userId: '', fullName: '', department: '', position: '', phoneNumber: '', area: '', servicePointId: '', isActive: true });
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const taken = new Set(officers.map((o) => o.userId));

  const pickAccount = (u) => {
    setAccount(u);
    setForm((f) => ({ ...f, userId: u ? u.id : '', fullName: u ? u.name : '', phoneNumber: u ? u.phone : '' }));
  };

  // Gợi ý = giá trị chuẩn + những gì đã nhập cho cán bộ khác.
  const suggest = (base, key) => Array.from(new Set(base.concat(officers.map((o) => o[key]).filter(Boolean))));

  const submit = () => {
    if (busy) return;
    setBusy(true);
    setError('');
    const call = isEdit ? API.admin.officers.update(officer.id, form) : API.admin.officers.create(form);
    call.then(onSaved).catch((err) => { setError(adErrorText(err, t)); setBusy(false); });
  };

  return (
    <Modal title={isEdit ? t('o_assign_dept') + ' — ' + officer.fullName : t('o_add')} onClose={onClose}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {!isEdit &&
          <AdField id="of-account" label={t('o_account')} required>
            <AccountPicker lang={lang} taken={taken} picked={account} onPick={pickAccount} />
          </AdField>}
        <AdField id="of-name" label={t('full_name')} required>
          <input id="of-name" className="input" value={form.fullName} onChange={(e) => set('fullName', e.target.value)} />
        </AdField>
        <AdField id="of-dept" label={t('o_department')}>
          <input id="of-dept" className="input" list="of-dept-list" value={form.department} onChange={(e) => set('department', e.target.value)} />
          <datalist id="of-dept-list">{suggest(window.ADATA.departments, 'department').map((d) => <option key={d} value={d} />)}</datalist>
        </AdField>
        <AdField id="of-pos" label={t('o_position')}>
          <input id="of-pos" className="input" list="of-pos-list" value={form.position} onChange={(e) => set('position', e.target.value)} />
          <datalist id="of-pos-list">{suggest(window.ADATA.positions, 'position').map((p) => <option key={p} value={p} />)}</datalist>
        </AdField>
        <AdField id="of-point" label={t('c_points')}>
          <select id="of-point" className="select" value={form.servicePointId} onChange={(e) => set('servicePointId', e.target.value)}>
            <option value="">—</option>
            {points.map((p) => <option key={p.id} value={p.id}>{pick(p, lang)}</option>)}
          </select>
        </AdField>
        <AdField id="of-phone" label={t('phone')}>
          <input id="of-phone" className="input" value={form.phoneNumber} onChange={(e) => set('phoneNumber', e.target.value)} />
        </AdField>
        <AdField id="of-area" label={t('o_area')} hint={lang === 'en' ? 'Comma-separated ward names' : 'Tên các phường, cách nhau bằng dấu phẩy'}>
          <input id="of-area" className="input" value={form.area} onChange={(e) => set('area', e.target.value)} placeholder="Cẩm Thành, Nghĩa Lộ…" />
        </AdField>
        {isEdit &&
          <label style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 'var(--fs-14)', cursor: 'pointer' }}>
            <input type="checkbox" checked={form.isActive} onChange={(e) => set('isActive', e.target.checked)} style={{ accentColor: 'var(--primary)', width: 16, height: 16 }} />
            {t('u_active')}
          </label>}
        <AdFormError text={error} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
        <button className="btn btn-secondary" onClick={onClose} disabled={busy}>{t('cancel')}</button>
        <button className="btn btn-primary" disabled={busy || !form.userId || !form.fullName.trim()} onClick={submit}>{busy ? t('loading') : t('save')}</button>
      </div>
    </Modal>);
}

function AdminOfficers({ lang, showToast }) {
  const t = useT(lang);
  const API = window.API;
  const [editing, setEditing] = React.useState(undefined); // undefined=đóng, null=thêm mới
  const query = useApiData((signal) => API.admin.officers.list({ signal }), []);
  const pointsQ = useApiData((signal) => API.getServicePoints({ signal }), []);
  const officers = query.data || [];
  const points = pointsQ.data || [];
  const pg = usePagination(officers, 8);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <PageTitle title={t('ad_officers')} sub={`${officers.length} ${t('results')}`}
        actions={<button className="btn btn-primary" onClick={() => setEditing(null)}><Icon name="shield" size={16} />{t('o_add')}</button>} />
      <CrudLoader loading={query.loading} error={query.error} reload={query.reload} lang={lang}>
        <div className="card op-table-scroll" style={{ background: '#fff', overflowX: 'auto' }}>
          <table className="op-table">
            <thead>
              <tr>
                <th>{t('full_name')}</th>
                <th>{t('o_department')}</th>
                <th>{t('o_position')}</th>
                <th>{t('o_area')}</th>
                <th>{t('o_workload')}</th>
                <th style={{ width: 150 }}>{t('tbl_actions')}</th>
              </tr>
            </thead>
            <tbody>
              {pg.pageItems.map((o) =>
                <tr key={o.id} style={{ opacity: o.isActive ? 1 : 0.55 }}>
                  <td>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <InitialsDot name={o.fullName} />
                      <strong style={{ fontSize: 'var(--fs-14)', whiteSpace: 'nowrap' }}>{o.fullName}</strong>
                      {!o.isActive && <Badge tone="neutral" dot={false}>{t('u_disabled')}</Badge>}
                    </span>
                  </td>
                  <td style={{ fontSize: 'var(--fs-13)', whiteSpace: 'nowrap' }}>{o.department || '—'}</td>
                  <td style={{ fontSize: 'var(--fs-13)', whiteSpace: 'nowrap' }}>{o.position || '—'}</td>
                  <td style={{ fontSize: 'var(--fs-13)', color: 'var(--ink-3)' }}>{o.area || '—'}</td>
                  <td>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                      <span style={{ width: 56, height: 7, background: 'var(--bg-sunken)', borderRadius: 'var(--r-full)', overflow: 'hidden' }}>
                        <span style={{ display: 'block', height: '100%', width: `${Math.min(100, o.workload * 20)}%`, background: o.workload >= 4 ? 'var(--danger)' : 'var(--primary)', borderRadius: 'var(--r-full)' }}></span>
                      </span>
                      <strong style={{ fontSize: 'var(--fs-13)' }}>{o.workload}</strong>
                    </span>
                  </td>
                  <td><button className="btn btn-secondary btn-sm" onClick={() => setEditing(o)}>{t('o_assign_dept')}</button></td>
                </tr>)}
            </tbody>
          </table>
          {officers.length === 0 && <EmptyState title={t('empty')} />}
          <Pagination {...pg} lang={lang} />
        </div>
      </CrudLoader>
      {editing !== undefined &&
        <OfficerEditModal lang={lang} officer={editing} officers={officers} points={points} onClose={() => setEditing(undefined)}
          onSaved={() => { setEditing(undefined); showToast(t('dt_saved')); query.reload(); }} />}
    </div>);
}

function InitialsDot({ name }) {
  const ini = String(name || '?').trim().split(/\s+/).filter(Boolean).slice(-2).map((w) => w[0].toUpperCase()).join('') || '?';
  return (
    <span style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--primary-soft-2)', color: 'var(--primary)', display: 'inline-grid', placeItems: 'center', fontWeight: 700, fontSize: 12, flex: 'none' }}>{ini}</span>);
}

Object.assign(window, { AdminUsers, AdminOfficers, useDebounced });

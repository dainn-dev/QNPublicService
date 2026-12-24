// ============================================================
// Lớp dữ liệu Cổng công dân — nạp danh mục thật vào window.DATA và
// gọi các API hồ sơ / phản ánh / đánh giá / tài khoản.
// Nạp SAU js/api.js và js/auth-api.js.
// ============================================================
(function () {
  'use strict';

  // Vị trí tham chiếu (trung tâm TP. Quảng Ngãi) để ước tính khoảng cách.
  const ORIGIN = [15.1158, 108.7989];
  const FEEDBACK_EN = {
    road: 'Road issues', env: 'Environment', flood: 'Flooding', security: 'Security',
    construct: 'Construction violation', service: 'Public service', fire: 'Fire', abuse: 'Abuse', fraud: 'Fraud / scam',
  };
  const MAX_FILE = 10 * 1024 * 1024;

  function km(lat, lng) {
    const rad = Math.PI / 180;
    const a = Math.pow(Math.sin((lat - ORIGIN[0]) * rad / 2), 2) +
      Math.cos(ORIGIN[0] * rad) * Math.cos(lat * rad) * Math.pow(Math.sin((lng - ORIGIN[1]) * rad / 2), 2);
    return Math.round(12742 * Math.asin(Math.sqrt(a)) * 10) / 10;
  }

  function shortWard(name) { return String(name || '').replace(/^(Phường|Xã|Đặc khu)\s+/i, ''); }

  async function bootstrap() {
    const [categories, services, points, fbCategories] = await Promise.all([
      API.getCategoriesWithCounts(), API.getServices(), API.getServicePoints(), API.getFeedbackCategories(),
    ]);

    // Chỉ cần phường/xã của các tỉnh có điểm dịch vụ.
    const provinces = Array.from(new Set(points.map((p) => p.provinceCode).filter((c) => c != null)));
    const wardLists = await Promise.all(provinces.map((c) => API.getWards(c).catch(() => [])));
    const wardName = {};
    wardLists.forEach((l) => l.forEach((w) => { wardName[w.code] = shortWard(w.name); }));

    points.forEach((p) => {
      p.ward = wardName[p.wardCode] || '';
      p.distance = km(p.lat, p.lng);
    });
    points.sort((a, b) => a.distance - b.distance);
    fbCategories.forEach((c) => { c.en = FEEDBACK_EN[c.code] || c.vi; });

    Object.assign(window.DATA, {
      categories, services, servicePoints: points, feedbackCategories: fbCategories,
      wards: Array.from(new Set(points.map((p) => p.ward).filter(Boolean))).sort(),
      // Dữ liệu cá nhân luôn lấy từ API theo phiên đăng nhập.
      user: null, requests: [], feedbacks: [], notifications: [], reviews: {},
    });
  }

  const enc = encodeURIComponent;
  const post = (path, body, method) => API.raw(path, { method: method || 'POST', body });

  // Thông điệp lỗi dễ đọc từ ProblemDetails của backend.
  function errorText(err, lang) {
    try {
      const p = JSON.parse(err.body);
      if (p.errors) return Object.values(p.errors).flat().join(' ');
      if (p.detail) return p.detail;
    } catch (e) { /* không phải JSON */ }
    return lang === 'en' ? 'Something went wrong. Please try again.' : 'Có lỗi xảy ra. Vui lòng thử lại.';
  }

  async function upload(file) {
    const send = () => {
      const form = new FormData();
      form.append('file', file);
      return fetch(API.baseUrl() + '/api/uploads', {
        method: 'POST', headers: { Authorization: 'Bearer ' + Auth.getToken() }, body: form,
      });
    };
    let res = await send();
    if (res.status === 401 && await Auth.tryRefresh()) res = await send();
    if (!res.ok) {
      const err = new Error('upload ' + res.status);
      err.status = res.status;
      err.body = await res.text();
      throw err;
    }
    return res.json();
  }

  const request = (r) => API.map.manageRequestDetail(r);
  const feedback = (r) => API.map.manageFeedbackDetail(r);

  window.Citizen = {
    MAX_FILE,
    bootstrap,
    errorText,
    upload,

    register: (form) => post('/api/auth/register', form),
    profile: () => API.raw('/api/auth/profile'),
    saveProfile: (form) => post('/api/auth/profile', form, 'PUT'),

    myRequests: () => API.raw('/api/service-requests/mine').then((l) => l.map(request)),
    request: (id) => API.raw('/api/service-requests/' + enc(id)).then(request),
    submitRequest: (body) => post('/api/service-requests', body).then(request),
    cancelRequest: (id) => post('/api/service-requests/' + enc(id) + '/cancel').then(request),
    rateRequest: (id, score, comment) => post('/api/service-requests/' + enc(id) + '/rating', { score, comment }),
    async attachToRequest(id, file, isSupplement) {
      const u = await upload(file);
      return post('/api/service-requests/' + enc(id) + '/documents', { url: u.url, documentType: u.contentType, fileName: u.fileName, isSupplement });
    },

    myFeedback: () => API.raw('/api/feedback/mine').then((l) => l.map(feedback)),
    feedback: (id) => API.raw('/api/feedback/' + enc(id)).then(feedback),
    submitFeedback: (body) => post('/api/feedback', body).then(feedback),
    commentFeedback: (id, content) => post('/api/feedback/' + enc(id) + '/comments', { content, isInternal: false }),
    async attachToFeedback(id, file) {
      const u = await upload(file);
      return post('/api/feedback/' + enc(id) + '/attachments', { url: u.url, fileName: u.fileName, contentType: u.contentType });
    },

    ratings: (pointId) => API.raw('/api/service-points/' + enc(pointId) + '/ratings'),
    ratePoint: (pointId, score, comment) => post('/api/service-points/' + enc(pointId) + '/ratings', { score, comment }),
  };
})();

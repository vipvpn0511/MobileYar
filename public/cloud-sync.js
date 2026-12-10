/* MobileYar cloud sync v1.
   Syncs repair records only; device PIN/lock secrets are never uploaded.
   Local storage remains the offline source of truth. */
(() => {
  'use strict';
  const KEY = 'mobaile_ali_v1';
  const TABLE = '/rest/v1/repair_records';
  const uid = () => (window.crypto && crypto.randomUUID)
    ? crypto.randomUUID()
    : 'my-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) { return null; } };
  const write = d => localStorage.setItem(KEY, JSON.stringify(d));
  const clone = v => JSON.parse(JSON.stringify(v));
  let busy = false, timer = 0, context = null, baseline = new Map(), initialized = false, applying = false;

  function collections(d) {
    d.c = Array.isArray(d.c) ? d.c : [];
    d.tr = Array.isArray(d.tr) ? d.tr : [];
    return [...d.c.map(record => ({record, deleted:false})), ...d.tr.map(record => ({record, deleted:true}))];
  }
  function clean(record, deleted) {
    const p = clone(record);
    delete p.lk;                 // Never upload a customer's device PIN/pattern.
    delete p._cloud_updated_at;
    delete p._cloud_uid;
    p.__deleted = !!deleted;
    return p;
  }
  function snapshot(record, deleted) { return JSON.stringify(clean(record, deleted)); }
  function rowFor(record, deleted, d, userId, shopId) {
    const payload = clean(record, deleted);
    return {
      shop_id: shopId,
      local_id: record._cloud_uid,
      invoice_no: String(record.id ?? ''),
      customer_name: String(record.name || 'بدون نام'),
      customer_phone: String(record.phone || ''),
      device: String(record.brand || ''),
      model: String(record.dev || ''),
      issue: String(record.prob || ''),
      status: String(record.st || 'new'),
      accepted_at: record.cd ? new Date(record.cd + 'T12:00:00').toISOString() : null,
      delivered_at: record.dd ? new Date(record.dd + 'T12:00:00').toISOString() : null,
      payload_version: 1,
      payload,
      created_by: userId
    };
  }
  function applyRemote(d, row) {
    const p = row.payload && typeof row.payload === 'object' ? clone(row.payload) : {};
    if (!p.id) p.id = Number(row.invoice_no) || Date.now();
    p._cloud_uid = row.local_id;
    p._cloud_updated_at = row.updated_at || new Date().toISOString();
    const isDeleted = !!p.__deleted;
    delete p.__deleted;
    const existingActive = d.c.findIndex(x => x._cloud_uid === row.local_id);
    const existingTrash = d.tr.findIndex(x => x._cloud_uid === row.local_id);
    let idOwner = d.c.find(x => String(x.id) === String(p.id) && x._cloud_uid !== row.local_id)
      || d.tr.find(x => String(x.id) === String(p.id) && x._cloud_uid !== row.local_id);
    if (idOwner) {
      d.n = Math.max(Number(d.n) || 1001, 1001);
      p.id = d.n++;
    }
    if (existingActive >= 0) d.c.splice(existingActive, 1);
    if (existingTrash >= 0) d.tr.splice(existingTrash, 1);
    if (isDeleted) d.tr.push({...p, tdt: Date.now()});
    else d.c.push(p);
  }
  function refreshBaseline(d) {
    baseline = new Map();
    for (const item of collections(d)) baseline.set(item.record._cloud_uid, snapshot(item.record, item.deleted));
    initialized = true;
  }
  async function getRows(api, shopId) {
    const q = TABLE + '?select=shop_id,local_id,invoice_no,customer_name,customer_phone,device,model,issue,status,accepted_at,delivered_at,payload_version,payload,created_by,updated_at&shop_id=eq.' + encodeURIComponent(shopId);
    return (await api(q)) || [];
  }
  async function pushRows(api, items, d, userId, shopId) {
    if (!items.length) return;
    const rows = items.map(x => rowFor(x.record, x.deleted, d, userId, shopId));
    await api(TABLE + '?on_conflict=shop_id,local_id', {
      method:'POST',
      headers:{Prefer:'resolution=merge-duplicates,return=minimal'},
      body:JSON.stringify(rows)
    });
  }
  async function syncNow() {
    if (busy || !context || !context.api || !context.shop || !context.user) return;
    busy = true;
    try {
      const d = read();
      if (!d) return;
      const api = context.api, shopId = context.shop.id, userId = context.user.id;
      const local = collections(d);
      for (const x of local) if (!x.record._cloud_uid) x.record._cloud_uid = uid();
      if (!initialized) write(d);
      const remote = await getRows(api, shopId);
      const remoteByUid = new Map(remote.map(r => [r.local_id, r]));
      const toPush = [];
      if (!initialized) {
        if (!local.length && remote.length) {
          remote.forEach(r => applyRemote(d, r));
          write(d);
        } else if (local.length && !remote.length) {
          local.forEach(x => { x.record._cloud_updated_at = new Date().toISOString(); toPush.push(x); });
          await pushRows(api, toPush, d, userId, shopId);
        } else if (local.length && remote.length) {
          for (const x of local) {
            const r = remoteByUid.get(x.record._cloud_uid);
            if (!r) { x.record._cloud_updated_at = new Date().toISOString(); toPush.push(x); }
            else if (Date.parse(x.record._cloud_updated_at || 0) > Date.parse(r.updated_at || 0)) toPush.push(x);
            else applyRemote(d, r);
          }
          for (const r of remote) if (!local.some(x => x.record._cloud_uid === r.local_id)) applyRemote(d, r);
          if (toPush.length) await pushRows(api, toPush, d, userId, shopId);
          write(d);
        }
      } else {
        const before = await getRows(api, shopId);
        const beforeByUid = new Map(before.map(r => [r.local_id, r]));
        for (const x of local) {
          const key = x.record._cloud_uid;
          const now = snapshot(x.record, x.deleted);
          if (baseline.get(key) !== now) {
            x.record._cloud_updated_at = new Date().toISOString();
            const remoteRow = beforeByUid.get(key);
            if (remoteRow && Date.parse(remoteRow.updated_at || 0) > Date.parse(x.record._cloud_updated_at)) {
              const idx = d.c.findIndex(v => v._cloud_uid === key);
              const tidx = d.tr.findIndex(v => v._cloud_uid === key);
              if (idx >= 0) d.c.splice(idx,1);
              if (tidx >= 0) d.tr.splice(tidx,1);
              applyRemote(d, remoteRow);
            } else toPush.push(x);
          }
        }
        for (const r of before) {
          const localItem = collections(d).find(x => x.record._cloud_uid === r.local_id);
          if (!localItem) applyRemote(d, r);
          else if (!toPush.some(x => x.record._cloud_uid === r.local_id)
            && Date.parse(r.updated_at || 0) > Date.parse(localItem.record._cloud_updated_at || 0)) {
            const idx = d.c.findIndex(v => v._cloud_uid === r.local_id);
            const tidx = d.tr.findIndex(v => v._cloud_uid === r.local_id);
            if (idx >= 0) d.c.splice(idx,1);
            if (tidx >= 0) d.tr.splice(tidx,1);
            applyRemote(d, r);
          }
        }
        if (toPush.length) await pushRows(api, toPush, d, userId, shopId);
        write(d);
      }
      // Pull again so local clocks match the database's updated_at values.
      const finalRows = await getRows(api, shopId);
      const finalMap = new Map(finalRows.map(r => [r.local_id, r]));
      for (const x of collections(d)) {
        const r = finalMap.get(x.record._cloud_uid);
        if (r) x.record._cloud_updated_at = r.updated_at || x.record._cloud_updated_at;
      }
      write(d);
      refreshBaseline(d);
      window.dispatchEvent(new CustomEvent('mobileyar:cloud-sync-complete', {detail:{count:finalRows.length}}));
    } catch (error) {
      window.dispatchEvent(new CustomEvent('mobileyar:cloud-sync-error', {detail:{message:error && error.message || 'خطای همگام‌سازی'}}));
    } finally { busy = false; }
  }
  function schedule() {
    if (applying || !context) return;
    clearTimeout(timer);
    timer = setTimeout(syncNow, 900);
  }
  window.addEventListener('mobileyar:cloud-ready', e => {
    context = e.detail || null;
    initialized = false;
    schedule();
  });
  window.addEventListener('mobileyar:data-saved', schedule);
  window.addEventListener('online', schedule);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) schedule(); });
  window.MOBILEYAR_CLOUD_SYNC = {sync:syncNow, getStatus:()=>({connected:!!context,busy})};
})();
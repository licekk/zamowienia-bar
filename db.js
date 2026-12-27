// Baza danych w pamięci telefonu (localStorage). Nic nie wychodzi do internetu.
// Udaje API, z którego korzysta aplikacja: doc().set/update/delete i collection().onSnapshot.
(() => {
  const KEY = 'barDB';
  let docs = {}, broken = false;
  const read = () => { try { docs = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { broken = true; } };
  read();
  const subs = [];
  const copy = o => JSON.parse(JSON.stringify(o));
  const save = next => {
    if (broken) throw { code: 'revoked' };
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { throw { code: 'quota_exceeded' }; }
    docs = next;
  };
  const emit = col => subs.filter(s => !col || s.col === col).forEach(s => s.run());
  const doc = path => ({
    async set(data) { save({ ...docs, [path]: copy(data) }); emit(path.split('/')[0]); },
    async update(data) {
      if (!docs[path]) throw { code: 'invalid_argument' };
      save({ ...docs, [path]: { ...docs[path], ...copy(data) } }); emit(path.split('/')[0]);
    },
    async delete() { const n = { ...docs }; delete n[path]; save(n); emit(path.split('/')[0]); }
  });
  const collection = col => {
    let by, dir = 1, max = Infinity;
    const q = {
      orderBy(f, d) { by = f; dir = d === 'desc' ? -1 : 1; return q; },
      limit(n) { max = n; return q; },
      onSnapshot(next, error) {
        if (broken) { setTimeout(() => error?.({ code: 'revoked' })); return; }
        const run = () => {
          let l = Object.keys(docs).filter(k => k.startsWith(col + '/')).map(k => ({ id: k.slice(col.length + 1), d: docs[k] }));
          if (by) l.sort((a, b) => dir * ((a.d[by] || 0) - (b.d[by] || 0)));
          l = l.slice(0, max).map(x => ({ id: x.id, data: () => copy(x.d) }));
          next({ docs: l, empty: !l.length, metadata: { fromCache: false } });
        };
        subs.push({ col, run }); setTimeout(run);
      }
    };
    return q;
  };
  addEventListener('storage', e => { if (e.key === KEY) { read(); emit(); } });
  window.claude = { use: async n => (n === 'db' ? { doc, collection } : null) };
  window.barStore = { dump: () => copy(docs), replace: d => { broken = false; save(copy(d)); } };
})();

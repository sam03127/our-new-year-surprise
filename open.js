// The photos, video and letter are encrypted. The key is the part of the link after "#".
addEventListener("hashchange", () => location.reload());
(async () => {
  const msg = document.getElementById('msg'), secret = decodeURIComponent(location.hash.slice(1));
  try {
    const key = await crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret)), 'AES-GCM', false, ['decrypt']);
    const get = async f => { for (let n = 0; ; n++) try { const r = await fetch(f); if (!r.ok) throw Error(r.status); const b = await r.arrayBuffer(); return await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, key, b.slice(12)); } catch (e) { if (n === 2 || e.name === 'OperationError') throw e; await new Promise(k => setTimeout(k, 800)); } };
    const url = async (f, type) => URL.createObjectURL(new Blob([await get(f)], { type }));
    const S = window.SURPRISE = JSON.parse(new TextDecoder().decode(await get('box/main.bin')));
    await new Promise((ok, no) => document.body.append(Object.assign(document.createElement('script'), { src: 'app.js', onload: ok, onerror: no })));
    const vid = document.getElementById('vid'), pics = document.querySelectorAll('.pol img');
    url(S.coverBox, 'image/jpeg').then(u => vid.poster = u);
    await Promise.all(S.photos.map(async (p, i) => pics[i].src = p.src = await url(p.box, 'image/jpeg')));
    vid.src = await url(S.videoBox, 'video/mp4'); if (document.body.dataset.s === 'film') vid.play().catch(() => {});
  } catch (e) { if (!window.SURPRISE) msg.textContent = secret ? 'This link looks incomplete. Please open the full link.' : 'Please open the full link, including the part after #'; }
})();

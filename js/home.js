(() => {
  const mapBox = document.getElementById('mapBox');
  const mapFallback = document.getElementById('mapFallback');
  const osmFrame = document.getElementById('osmFrame');

  const orgList = document.getElementById('orgList');
  const orgCount = document.getElementById('orgCount');

  if (!mapBox || !orgList) return;

  const filterQ = document.getElementById('filterQ');
  const filterFav = document.getElementById('filterFav');
  const btnApply = document.getElementById('btnApply');

  // ===== Favorites (localStorage) =====
  const favKey = 'pp_favs_v1';
  const loadFav = () => {
    try { return new Set(JSON.parse(localStorage.getItem(favKey) || '[]')); }
    catch { return new Set(); }
  };
  const saveFav = (set) => {
    try { localStorage.setItem(favKey, JSON.stringify([...set])); } catch {}
  };
  let favSet = loadFav();

  // ===== Map init (Leaflet if available, otherwise iframe fallback) =====
  let map = null;
  let markers = [];
  let useLeaflet = false;

  const hasLeaflet = () => !!(window.L && typeof window.L.map === 'function');

  const setFallbackVisible = (on) => {
    if (!mapFallback) return;
    if (on) {
      mapFallback.classList.remove('d-none');
      mapBox.classList.add('d-none');
    } else {
      mapFallback.classList.add('d-none');
      mapBox.classList.remove('d-none');
    }
  };

  const setIframeCenter = (lat, lng) => {
    if (!osmFrame) return;
    const d = 0.25; // bbox half-size
    const left = (lng - d).toFixed(6);
    const bottom = (lat - d).toFixed(6);
    const right = (lng + d).toFixed(6);
    const top = (lat + d).toFixed(6);
    osmFrame.src = `https://www.openstreetmap.org/export/embed.html?bbox=${left}%2C${bottom}%2C${right}%2C${top}&layer=mapnik&marker=${lat}%2C${lng}`;
  };

  const safeInitLeaflet = () => {
    try {
      map = L.map('mapBox', { zoomControl: true });
      map.setView([55.751244, 37.618423], 4);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(map);

      if (window.L?.Control?.Geocoder) {
        try { L.Control.geocoder({ defaultMarkGeocode: true }).addTo(map); } catch {}
      }

      useLeaflet = true;
      setFallbackVisible(false);
    } catch (e) {
      useLeaflet = false;
      setFallbackVisible(true);
      setIframeCenter(55.751244, 37.618423);
    }
  };

  if (hasLeaflet()) {
    safeInitLeaflet();
  } else {
    // show fallback immediately, then try to upgrade to Leaflet if it loads a moment later
    setFallbackVisible(true);
    setIframeCenter(55.751244, 37.618423);

    let tries = 0;
    const t = setInterval(() => {
      tries += 1;
      if (hasLeaflet()) {
        clearInterval(t);
        safeInitLeaflet();
        render(getFiltered());
      }
      if (tries >= 30) clearInterval(t);
    }, 150);
  }

  const clearMarkers = () => {
    if (!useLeaflet) return;
    markers.forEach(m => { try { m.remove(); } catch {} });
    markers = [];
  };

  const addMarker = (o) => {
    if (!useLeaflet || !map) return null;
    if (typeof o.lat !== 'number' || typeof o.lng !== 'number') return null;

    const popup = `
      <div style="min-width:220px">
        <div style="font-weight:700;margin-bottom:6px">${o.name || 'Организация'}</div>
        <div style="font-size:13px;opacity:.85">${o.city || ''}${o.category ? ' · ' + o.category : ''}</div>
        ${o.site ? `<div style="margin-top:8px"><a href="${o.site}" target="_blank" rel="noopener">Сайт</a></div>` : ''}
        ${o.phone ? `<div style="margin-top:4px;font-size:13px;opacity:.85">${o.phone}</div>` : ''}
      </div>
    `;
    const m = L.marker([o.lat, o.lng]).addTo(map).bindPopup(popup);
    markers.push(m);
    return m;
  };

  const centerOn = (o) => {
    if (typeof o.lat !== 'number' || typeof o.lng !== 'number') return;

    if (useLeaflet && map) {
      map.setView([o.lat, o.lng], 10, { animate: true });
    } else {
      setIframeCenter(o.lat, o.lng);
    }
  };

  // ===== Data + rendering =====
  let orgs = [];

  const isFav = (id) => favSet.has(id);

  const toggleFav = (id) => {
    if (!id) return;
    if (favSet.has(id)) favSet.delete(id);
    else favSet.add(id);
    saveFav(favSet);
  };

  const escapeHtml = (s) => String(s || '')
    .replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
    .replaceAll('"','&quot;').replaceAll("'",'&#039;');

  const renderList = (items) => {
    orgList.innerHTML = '';
    if (orgCount) orgCount.textContent = String(items.length);

    items.forEach(o => {
      const favOn = isFav(o.id);
      const card = document.createElement('div');
      card.className = 'card pp-orgcard';

      card.innerHTML = `
        <div class="card-body">
          <div class="d-flex align-items-start justify-content-between gap-3">
            <div class="flex-grow-1">
              <div class="fw-semibold">${escapeHtml(o.name || 'Организация')}</div>
              <div class="pp-orgmeta mt-1">${escapeHtml([o.city, o.category].filter(Boolean).join(' · '))}</div>
            </div>
            <button class="pp-favbtn ${favOn ? 'is-on' : ''}" type="button" data-fav="${escapeHtml(o.id)}" aria-label="В избранное">
              <span class="pp-heart">${favOn ? '♥' : '♡'}</span>
            </button>
          </div>

          ${o.description ? `<div class="small mt-3">${escapeHtml(o.description)}</div>` : ''}

          ${(o.site || o.phone) ? `
            <div class="small text-muted mt-2">
              ${o.site ? `<a href="${escapeHtml(o.site)}" target="_blank" rel="noopener">Сайт</a>` : ''}
              ${o.phone ? `${o.site ? ' · ' : ''}${escapeHtml(o.phone)}` : ''}
            </div>` : ''}
        </div>
      `;

      const favBtn = card.querySelector('[data-fav]');
      favBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleFav(o.id);
        render(getFiltered());
      });

      card.addEventListener('click', () => {
        centerOn(o);
        if (useLeaflet && map) {
          // open popup if marker exists
          const m = markers.find(mm => mm.getLatLng && mm.getLatLng().lat === o.lat && mm.getLatLng().lng === o.lng);
          if (m) { try { m.openPopup(); } catch {} }
        }
      });

      orgList.appendChild(card);
    });
  };

  const getFiltered = () => {
    const q = (filterQ?.value || '').trim().toLowerCase();
    const onlyFav = !!filterFav?.checked;

    return orgs.filter(o => {
      if (onlyFav && !isFav(o.id)) return false;
      if (!q) return true;
      const hay = `${o.name || ''} ${o.description || ''} ${o.city || ''} ${o.category || ''}`.toLowerCase();
      return hay.includes(q);
    });
  };

  const render = (items) => {
    renderList(items);

    clearMarkers();
    if (useLeaflet && map) {
      items.forEach(addMarker);
    }
  };

  const apply = () => render(getFiltered());

  btnApply?.addEventListener('click', apply);
  filterFav?.addEventListener('change', apply);
  filterQ?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') apply();
  });

  // Load demo data
  fetch('data/organizations.json')
    .then(r => r.json())
    .then(data => {
      orgs = Array.isArray(data) ? data : [];
      apply();
    })
    .catch(() => {
      orgList.innerHTML = '<div class="text-muted small">Не удалось загрузить organizations.json</div>';
    });
})();
// =========================================================================
// KONFIGURASI MULTI-SERVER ODHÈNG (Mendukung Manajemen Server Super Admin)
// =========================================================================
(function (global) {
    const STORAGE_KEY = 'odheng_active_server_id';
    const CUSTOM_KEY = 'odheng_custom_servers_v1';

    const DEFAULT_SERVERS = [
        {
            id: 'srv1',
            shortLabel: 'SRV-1',
            name: 'Server 1 — Utama',
            region: 'Utama',
            status: 'active',
            maxStudents: 1500,
            firebaseConfig: {
                apiKey: "AIzaSyATEkXujfP-Jmxw6Z45QveTNIqLoWwPA_w",
                authDomain: "odheng-8ad21.firebaseapp.com",
                projectId: "odheng-8ad21",
                storageBucket: "odheng-8ad21.firebasestorage.app",
                messagingSenderId: "710095848814",
                appId: "1:710095848814:web:0d6171c5b08fb21e40ed7f"
            }
        },
        {
            id: 'srv2',
            shortLabel: 'SRV-2',
            name: 'Server 2 — Ekspansi',
            region: 'Cadangan',
            status: 'standby',
            maxStudents: 1500,
            firebaseConfig: {
                apiKey: "",
                authDomain: "",
                projectId: "",
                storageBucket: "",
                messagingSenderId: "",
                appId: ""
            }
        }
    ];

    function getAll() {
        try {
            const raw = localStorage.getItem(CUSTOM_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed) && parsed.length > 0) return parsed;
            }
        } catch (e) {}
        return DEFAULT_SERVERS;
    }

    function isConfigured(s) {
        const c = s && s.firebaseConfig;
        return !!(c && c.apiKey && c.projectId && !String(c.apiKey).includes('GANTI') && !String(c.projectId).includes('GANTI'));
    }

    function getActive() {
        const all = getAll();
        const params = new URLSearchParams(window.location.search);
        const urlSrv = params.get('server');
        if (urlSrv) {
            const foundUrl = all.find(s => s.id === urlSrv && isConfigured(s));
            if (foundUrl) {
                try { localStorage.setItem(STORAGE_KEY, foundUrl.id); } catch (e) {}
                return foundUrl;
            }
        }
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            const foundSaved = all.find(s => s.id === saved && isConfigured(s));
            if (foundSaved) return foundSaved;
        } catch (e) {}
        return all.find(s => s.status === 'active' && isConfigured(s)) || all[0];
    }

    function switchTo(serverId) {
        const all = getAll();
        const target = all.find(s => s.id === serverId && isConfigured(s));
        if (!target) return;
        try { localStorage.setItem(STORAGE_KEY, target.id); } catch (e) {}
        const url = new URL(window.location.href);
        url.searchParams.set('server', target.id);
        window.location.href = url.toString();
    }

    function populateSelector(selectId, pillId) {
        const all = getAll();
        const cur = getActive();
        if (pillId) {
            const pill = document.getElementById(pillId);
            if (pill && cur) pill.textContent = cur.shortLabel || cur.id.toUpperCase();
        }
        if (selectId) {
            const sel = document.getElementById(selectId);
            if (sel) {
                const visible = all.filter(s => isConfigured(s) && s.status !== 'standby');
                sel.innerHTML = (visible.length ? visible : [cur]).map(s => {
                    const tag = s.status === 'full' ? ' [Penuh]' : '';
                    return `<option value="${s.id}" ${s.id === cur.id ? 'selected' : ''}>${s.name}${tag}</option>`;
                }).join('');
            }
        }
    }

    function getDirectLink(page, serverId) {
        const base = window.location.origin + (page ? '/' + page.replace(/^\//, '') : '');
        return `${base}?server=${encodeURIComponent(serverId)}`;
    }

    function getUsageUrl(s) {
        const pid = s && s.firebaseConfig && s.firebaseConfig.projectId ? s.firebaseConfig.projectId : 'odheng-8ad21';
        return `https://console.firebase.google.com/project/${pid}/firestore/usage`;
    }

    function saveCustomServers(newList) {
        try { localStorage.setItem(CUSTOM_KEY, JSON.stringify(newList)); } catch (e) {}
    }

    global.OdhengServer = {
        getAll, getActive, isConfigured, switchTo,
        populateSelector, getDirectLink, getUsageUrl, saveCustomServers
    };
})(window);

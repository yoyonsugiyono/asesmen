// =========================================================================
// ODHÈNG MULTI-SERVER REGISTRY (servers.js)
// =========================================================================
// Cara Menambah Server Baru (Server 2, Server 3, dst.):
// 1. Buat proyek Firebase baru (Spark Plan Gratis) -> aktifkan Auth (Email & Google)
//    dan Firestore Database, lalu tempel Firestore Security Rules ODHÈNG.
// 2. Salin firebaseConfig dari Firebase Console ke slot di bawah ini.
// 3. Ubah status dari "standby" menjadi "active", lalu simpan & unggah servers.js.
//    Seluruh halaman (index.html, portal.html, studio.html, ai-generator.html)
//    otomatis mendeteksi server baru tanpa perlu mengedit file HTML lagi!
// =========================================================================

window.ODHENG_SERVERS = [
    {
        id: "srv1",
        shortLabel: "SRV-1",
        name: "Server 1 — Utama",
        region: "Wilayah 1 / Umum",
        status: "active", // "active" | "full" | "maintenance" | "standby"
        description: "Server utama ekosistem ODHÈNG (odheng-8ad21).",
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
        id: "srv2",
        shortLabel: "SRV-2",
        name: "Server 2 — Wilayah 2",
        region: "Persiapan Ekspansi",
        status: "standby", // Ubah ke "active" setelah mengisi firebaseConfig Server 2
        description: "Slot cadangan untuk sekolah baru saat kapasitas Server 1 penuh.",
        firebaseConfig: {
            apiKey: "ISI_API_KEY_SERVER_2",
            authDomain: "ISI_PROJECT_ID_2.firebaseapp.com",
            projectId: "ISI_PROJECT_ID_2",
            storageBucket: "ISI_PROJECT_ID_2.firebasestorage.app",
            messagingSenderId: "ISI_SENDER_ID_2",
            appId: "ISI_APP_ID_2"
        }
    },
    {
        id: "srv3",
        shortLabel: "SRV-3",
        name: "Server 3 — Wilayah 3",
        region: "Persiapan Ekspansi",
        status: "standby", // Ubah ke "active" setelah mengisi firebaseConfig Server 3
        description: "Slot cadangan ketiga untuk pertumbuhan sekolah masa depan.",
        firebaseConfig: {
            apiKey: "ISI_API_KEY_SERVER_3",
            authDomain: "ISI_PROJECT_ID_3.firebaseapp.com",
            projectId: "ISI_PROJECT_ID_3",
            storageBucket: "ISI_PROJECT_ID_3.firebasestorage.app",
            messagingSenderId: "ISI_SENDER_ID_3",
            appId: "ISI_APP_ID_3"
        }
    }
];

window.OdhengServer = (function () {
    const STORAGE_KEY = "odheng_active_server";

    function isConfigured(srv) {
        return !!(
            srv &&
            srv.firebaseConfig &&
            srv.firebaseConfig.apiKey &&
            !String(srv.firebaseConfig.apiKey).startsWith("ISI_") &&
            srv.firebaseConfig.projectId &&
            !String(srv.firebaseConfig.projectId).startsWith("ISI_")
        );
    }

    function getAll() {
        return Array.isArray(window.ODHENG_SERVERS) ? window.ODHENG_SERVERS : [];
    }

    function getSelectable() {
        const list = getAll().filter(s => isConfigured(s) && s.status !== "standby");
        return list.length ? list : getAll().slice(0, 1);
    }

    function getById(id) {
        return getAll().find(s => s.id === id) || null;
    }

    function getActive() {
        const selectable = getSelectable();
        try {
            const params = new URLSearchParams(window.location.search);
            const fromUrl = params.get("server");
            if (fromUrl) {
                const foundUrl = selectable.find(s => s.id === fromUrl);
                if (foundUrl) {
                    localStorage.setItem(STORAGE_KEY, foundUrl.id);
                    return foundUrl;
                }
            }
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved) {
                const foundSaved = selectable.find(s => s.id === saved);
                if (foundSaved) return foundSaved;
            }
        } catch (e) {}
        return selectable[0];
    }

    function switchTo(serverId) {
        const target = getSelectable().find(s => s.id === serverId);
        if (!target) return false;
        const cur = getActive();
        if (cur && cur.id === target.id) return false;
        try {
            localStorage.setItem(STORAGE_KEY, target.id);
        } catch (e) {}
        // Hapus parameter ?server= lama agar tidak menimpa pilihan baru saat reload
        try {
            const url = new URL(window.location.href);
            url.searchParams.delete("server");
            window.location.href = url.toString();
        } catch (e) {
            window.location.reload();
        }
        return true;
    }

    function getUsageUrl(srv) {
        const s = srv || getActive();
        const pid = (s && s.firebaseConfig && s.firebaseConfig.projectId) ? s.firebaseConfig.projectId : "odheng-8ad21";
        return `https://console.firebase.google.com/project/${pid}/firestore/usage`;
    }

    function getDirectLink(path, serverId) {
        const id = serverId || getActive().id;
        const origin = (window.location.origin && window.location.origin !== "null")
            ? window.location.origin
            : "https://odheng.pages.dev";
        const cleanPath = path ? (path.startsWith("/") ? path : "/" + path) : "";
        return `${origin}${cleanPath}?server=${encodeURIComponent(id)}`;
    }

    function populateSelector(selectId, badgeId) {
        const active = getActive();
        const selectable = getSelectable();
        const sel = document.getElementById(selectId);
        if (sel) {
            sel.innerHTML = selectable.map(s => {
                const suffix = s.status === "full" ? " (Penuh)" : (s.status === "maintenance" ? " (Perawatan)" : "");
                return `<option value="${s.id}" ${s.id === active.id ? "selected" : ""}>${s.name}${suffix} — ${s.region}</option>`;
            }).join("");
        }
        if (badgeId) {
            const b = document.getElementById(badgeId);
            if (b) {
                b.textContent = active.shortLabel || active.id.toUpperCase();
                b.title = `${active.name} (${active.firebaseConfig.projectId})`;
            }
        }
    }

    return {
        isConfigured,
        getAll,
        getSelectable,
        getById,
        getActive,
        switchTo,
        getUsageUrl,
        getDirectLink,
        populateSelector
    };
})();

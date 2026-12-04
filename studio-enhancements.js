/* ODHÈNG Studio enhancements: direct question type conversion, reordering, and text formatting. */
(function () {
    'use strict';

    const TYPE_OPTIONS = [
        ['mcq', 'Pilihan Ganda'], ['cmcq', 'Pilgan Kompleks'], ['pgk_kategori', 'PGK Kategori (B/S)'],
        ['short', 'Isian Singkat'], ['cloze', 'Kalimat Rumpang'], ['matching', 'Menjodohkan'],
        ['line_matching', 'Menarik Garis'], ['hotspot', 'Hotspot'], ['highlight_text', 'Menyorot Teks'],
        ['draw_sketch', 'Menggambar / Anotasi'], ['audio_response', 'Respon Audio'], ['essay', 'Uraian / Esai'],
        ['dnd', 'D&D: Mengelompokkan'], ['dnd_urut', 'D&D: Mengurutkan'], ['dnd_rumpang', 'D&D: Kalimat Rumpang'],
        ['dnd_jodoh', 'D&D: Menjodohkan'], ['dnd_gambar', 'D&D: Melabeli Gambar']
    ];

    function defaultsFor(type) {
        switch (type) {
            case 'mcq': return { options: [{ id: makeId(), text: 'Opsi A', isCorrect: true }, { id: makeId(), text: 'Opsi B', isCorrect: false }, { id: makeId(), text: 'Opsi C', isCorrect: false }, { id: makeId(), text: 'Opsi D', isCorrect: false }] };
            case 'cmcq': return { options: [{ id: makeId(), text: 'Pernyataan benar 1', isCorrect: true }, { id: makeId(), text: 'Pernyataan benar 2', isCorrect: true }, { id: makeId(), text: 'Pernyataan salah 1', isCorrect: false }] };
            case 'short': return { correctAnswer: '' };
            case 'cloze': return {};
            case 'matching':
            case 'dnd_jodoh':
            case 'line_matching': return { pairs: [{ id: makeId(), left: 'Pasangan 1', right: 'Jawaban 1', leftImageUrl: null }, { id: makeId(), left: 'Pasangan 2', right: 'Jawaban 2', leftImageUrl: null }] };
            case 'pgk_kategori': return { labels: ['Benar', 'Salah'], statements: [{ id: makeId(), text: 'Pernyataan 1', correctLabel: 'Benar' }, { id: makeId(), text: 'Pernyataan 2', correctLabel: 'Salah' }] };
            case 'dnd': return { categories: ['Kategori 1', 'Kategori 2'], items: [{ id: makeId(), text: 'Item 1', category: 'Kategori 1' }, { id: makeId(), text: 'Item 2', category: 'Kategori 2' }] };
            case 'dnd_urut': return { items: [{ id: makeId(), text: 'Langkah 1' }, { id: makeId(), text: 'Langkah 2' }, { id: makeId(), text: 'Langkah 3' }] };
            case 'dnd_rumpang': return { distractors: [] };
            case 'hotspot': return { bgImageUrl: null, targetZones: [] };
            case 'dnd_gambar': return { bgImageUrl: null, hotspots: [], distractors: [] };
            case 'highlight_text': return { passageText: '', highlightMode: 'sentence' };
            case 'draw_sketch': return { canvasBg: 'blank', bgImageUrl: null };
            case 'audio_response': return { maxDuration: 60 };
            default: return {};
        }
    }

    function makeId() {
        return 'q_' + Math.random().toString(36).slice(2, 10);
    }

    function htmlEscape(value) {
        return String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function formatText(value) {
        // Escape first; only the three explicitly supported Markdown markers become markup.
        return htmlEscape(value)
            .replace(/\*\*(.+?)\*\*/gs, '<strong>$1</strong>')
            .replace(/__(.+?)__/gs, '<u>$1</u>')
            .replace(/\*(.+?)\*/gs, '<em>$1</em>');
    }

    function cardFor(id) {
        return document.getElementById('q-card-' + id);
    }

    function moveQuestion(id, delta) {
        const list = window.AppState && window.AppState.questions;
        if (!Array.isArray(list)) return;
        const index = list.findIndex(q => q.id === id);
        const next = index + delta;
        if (index < 0 || next < 0 || next >= list.length) return;
        [list[index], list[next]] = [list[next], list[index]];
        window.renderEditor();
    }

    function convertQuestion(id, type) {
        const list = window.AppState && window.AppState.questions;
        const q = Array.isArray(list) && list.find(item => item.id === id);
        if (!q || q.type === type) return;
        const common = {
            id: q.id, type, questionText: q.questionText || '', imageUrl: q.imageUrl || null,
            bloom: q.bloom || 'C2 - Paham', solo: q.solo || 'Multistruktural',
            difficulty: q.difficulty || 'Sedang', weight: q.weight || 10,
            indicator: q.indicator || '', explanation: q.explanation || '', explanationImageUrl: q.explanationImageUrl || null
        };
        Object.assign(q, defaultsFor(type), common);
        if (type === 'mcq' || type === 'cmcq') {
            q.options = Array.isArray(q.options) && q.options.length ? q.options : defaultsFor(type).options;
        }
        if (type === 'matching' || type === 'dnd_jodoh' || type === 'line_matching') {
            q.pairs = Array.isArray(q.pairs) && q.pairs.length ? q.pairs : defaultsFor(type).pairs;
        }
        window.renderEditor();
        if (typeof window.showToast === 'function') window.showToast('Jenis soal diubah. Periksa kembali bagian jawaban khusus tipe soal baru.');
    }

    function applyFormat(textarea, marker, id) {
        if (!textarea) return;
        const start = textarea.selectionStart ?? 0;
        const end = textarea.selectionEnd ?? start;
        const selected = textarea.value.slice(start, end);
        const value = selected ? `${marker}${selected}${marker}` : `${marker}${marker}`;
        textarea.setRangeText(value, start, end, 'select');
        if (typeof window.updateQText === 'function') window.updateQText(id, textarea.value);
        window.renderEditor();
        if (!selected && typeof window.showToast === 'function') window.showToast('Ketik teks di antara penanda format yang disisipkan.');
    }

    function button(label, title, action) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = label;
        b.title = title;
        b.className = 'px-2 py-1 rounded-md border border-slate-300 bg-white hover:bg-slate-100 text-[11px] font-bold text-slate-700';
        b.addEventListener('click', action);
        return b;
    }

    function installCardTools() {
        const questions = window.AppState && window.AppState.questions;
        if (!Array.isArray(questions)) return;
        questions.forEach((q, index) => {
            const card = cardFor(q.id);
            if (!card || card.querySelector('[data-studio-enhancement-tools]')) return;
            const toolbar = document.createElement('div');
            toolbar.dataset.studioEnhancementTools = 'true';
            toolbar.className = 'mb-3 flex flex-wrap items-center gap-1.5 rounded-lg bg-slate-50 p-2';
            const label = document.createElement('span');
            label.className = 'mr-1 text-[10px] font-bold uppercase text-slate-500';
            label.textContent = 'Ubah tipe / format teks';
            toolbar.append(label);

            const select = document.createElement('select');
            select.className = 'max-w-[210px] rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold';
            select.setAttribute('aria-label', 'Ubah jenis soal');
            TYPE_OPTIONS.forEach(([value, name]) => {
                const option = document.createElement('option');
                option.value = value;
                option.textContent = name;
                option.selected = value === q.type;
                select.append(option);
            });
            select.addEventListener('change', () => convertQuestion(q.id, select.value));
            toolbar.append(select);
            toolbar.append(button('B', 'Tebal (pilih teks dahulu)', () => applyFormat(findPrompt(card), '**', q.id)));
            toolbar.append(button('I', 'Miring (pilih teks dahulu)', () => applyFormat(findPrompt(card), '*', q.id)));
            toolbar.append(button('U', 'Garis bawah (pilih teks dahulu)', () => applyFormat(findPrompt(card), '__', q.id)));
            toolbar.append(button('↑', 'Pindahkan soal ke atas', () => moveQuestion(q.id, -1)));
            toolbar.append(button('↓', 'Pindahkan soal ke bawah', () => moveQuestion(q.id, 1)));
            if (index === 0) toolbar.querySelectorAll('button')[4].disabled = true;
            if (index === questions.length - 1) toolbar.querySelectorAll('button')[5].disabled = true;
            const header = card.firstElementChild;
            if (header) header.insertAdjacentElement('afterend', toolbar);
            else card.prepend(toolbar);
        });
    }

    function findPrompt(card) {
        return Array.from(card.querySelectorAll('textarea')).find(el => /updateQText/.test(el.getAttribute('onchange') || '')) || null;
    }

    document.addEventListener('DOMContentLoaded', () => {
        // Keep the existing renderer and model; add controls after each normal render.
        if (typeof window.renderEditor === 'function') {
            const original = window.renderEditor;
            window.renderEditor = function (...args) {
                const result = original.apply(this, args);
                installCardTools();
                return result;
            };
        }
        // The studio's renderer escapes question text before inserting it. Preserve only
        // these formatting markers, escaping all user-authored text first.
        if (typeof window.escapeHtml === 'function') window.escapeHtml = formatText;
        installCardTools();
    });
})();

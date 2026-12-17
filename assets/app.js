(() => {
  "use strict";

  const DATA = window.__FORMASI__;
  const PER_PAGE = 24;
  const SAVED_KEY = "indeks-formasi-tersimpan-v1";

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];

  const elements = {
    topbarEvent: $("#topbarEvent"),
    mastheadEvent: $("#mastheadEvent"),
    stampDate: $("#stampDate"),
    stampCount: $("#stampCount"),
    footerDate: $("#footerDate"),
    searchInput: $("#searchInput"),
    clearSearch: $("#clearSearch"),
    instansiSelect: $("#instansiSelect"),
    provinsiSelect: $("#provinsiSelect"),
    kabupatenSelect: $("#kabupatenSelect"),
    kelompokSelect: $("#kelompokSelect"),
    skbSelect: $("#skbSelect"),
    kualifikasiSelect: $("#kualifikasiSelect"),
    jenisChips: $("#jenisChips"),
    strCheck: $("#strCheck"),
    resetButton: $("#resetButton"),
    railClose: $("#railClose"),
    applyFilters: $("#applyFilters"),
    filterToggle: $("#filterToggle"),
    filterCount: $("#filterCount"),
    savedButton: $("#savedButton"),
    savedCount: $("#savedCount"),
    resultCount: $("#resultCount"),
    statJabatan: $("#statJabatan"),
    statInstansi: $("#statInstansi"),
    statKuota: $("#statKuota"),
    resultNote: $("#resultNote"),
    sortSelect: $("#sortSelect"),
    exportButton: $("#exportButton"),
    activeFilters: $("#activeFilters"),
    formationList: $("#formationList"),
    emptyState: $("#emptyState"),
    emptyMessage: $("#emptyMessage"),
    emptyReset: $("#emptyReset"),
    pagination: $("#pagination"),
    filters: $("#filters"),
    detailDialog: $("#detailDialog"),
    detailClose: $("#detailClose"),
    detailScroll: $("#detailScroll"),
    detailInstansi: $("#detailInstansi"),
    detailTitle: $("#detailTitle"),
    detailBadges: $("#detailBadges"),
    detailFacts: $("#detailFacts"),
    detailSkd: $("#detailSkd"),
    detailSkb: $("#detailSkb"),
    detailRequirements: $("#detailRequirements"),
    detailDescSection: $("#detailDescSection"),
    detailDesc: $("#detailDesc"),
    detailSave: $("#detailSave"),
    detailSaveLabel: $("#detailSaveLabel"),
    toast: $("#toast"),
    mapSection: $("#mapSection"),
    mapBack: $("#mapBack"),
    mapLevelLabel: $("#mapLevelLabel"),
    mapCount: $("#mapCount"),
    mapWorld: $("#mapWorld"),
    mapRegion: $("#mapRegion"),
    mapListToggle: $("#mapListToggle"),
    mapListPanel: $("#mapListPanel"),
    mapListContent: $("#mapListContent"),
    mapListTitle: $("#mapListTitle"),
    mapListClose: $("#mapListClose"),
  };

  if (!DATA || !Array.isArray(DATA.rows)) {
    elements.resultNote.textContent = "Data formasi gagal dimuat.";
    elements.formationList.setAttribute("aria-busy", "false");
    return;
  }

  const { meta, dict, persyaratan, skb: skbRules = [] } = DATA;
  const numberFormat = new Intl.NumberFormat("id-ID");
  const compactFormat = new Intl.NumberFormat("id-ID", {
    notation: "compact",
    maximumFractionDigits: 1,
  });
  const collator = new Intl.Collator("id-ID", { sensitivity: "base", numeric: true });
  const dateFormatter = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const JENIS_LABELS = {
    UMUM: "Umum",
    "LULUSAN TERBAIK": "Lulusan terbaik",
    "PUTRA/PUTRI PAPUA": "Putra/putri Papua",
    "PENYANDANG DISABILITAS": "Penyandang disabilitas",
  };
  const JENIS_CLASSES = {
    UMUM: "umum",
    "LULUSAN TERBAIK": "lulusan",
    "PUTRA/PUTRI PAPUA": "papua",
    "PENYANDANG DISABILITAS": "disabilitas",
  };
  const JENIS_ORDER = [
    "UMUM",
    "LULUSAN TERBAIK",
    "PUTRA/PUTRI PAPUA",
    "PENYANDANG DISABILITAS",
  ];
  const SKB_ORDER = [
    "CAT 100%",
    "Campuran (CAT + non-CAT)",
    "Non-CAT 100%",
    "Belum dirinci",
  ];
  const SKB_SHORT = {
    "CAT 100%": "SKB CAT",
    "Campuran (CAT + non-CAT)": "SKB campuran",
    "Non-CAT 100%": "SKB non-CAT",
    "Belum dirinci": "SKB belum rinci",
  };
  const SKB_CLASS = {
    "CAT 100%": "skb-cat",
    "Campuran (CAT + non-CAT)": "skb-campuran",
    "Non-CAT 100%": "skb-noncat",
    "Belum dirinci": "skb-na",
  };

  const records = DATA.rows.map((row) => ({
    id: row[0],
    inst: dict.instansi[row[1]],
    jab: dict.jabatan[row[2]],
    kode: row[3],
    lok: dict.lokasi[row[4]],
    provinsi: dict.provinsi[row[5]],
    kabupaten: dict.kabupaten[row[6]],
    jenis: dict.jenis[row[7]],
    kelompok: dict.kelompok[row[8]],
    pend: dict.pendidikan[row[9]],
    kuota: row[10],
    umin: row[11],
    umax: row[12],
    gmin: row[13],
    gmax: row[14],
    str: row[15] === 1,
    dis: row[16],
    desc: dict.deskripsi[row[17]],
    req: row[18].map((index) => persyaratan[index]),
    skb: skbRules[row[19]] || null,
  }));

  const recordById = new Map(records.map((record) => [record.id, record]));
  for (const record of records) {
    record.search = [
      record.inst,
      record.jab,
      record.lok,
      record.provinsi,
      record.kabupaten,
      record.pend,
      record.kelompok,
      record.kode,
      record.skb?.metode,
    ]
      .join(" ")
      .toLocaleLowerCase("id-ID");
    record.pendCount = record.pend
      ? record.pend.split(" | ").filter(Boolean).length
      : 0;
  }

  const state = {
    q: "",
    instansi: "",
    jenis: "",
    kelompok: "",
    kualifikasi: "",
    skb: "",
    str: false,
    sort: "kuota-desc",
    page: 1,
    savedOnly: false,
    detailId: null,
    provinsi: "",
    kabupaten: "",
    mapLevel: "province",
    selectedProvinsiKey: "",
  };

  const saved = loadSaved();
  let toastTimer = 0;
  let searchTimer = 0;
  let lastFocused = null;

  const instansiOptions = [...new Set(dict.instansi.filter(Boolean))].sort(collator.compare);
  function kelompokOptionsFor(instansi) {
    const values = new Set();
    for (const record of records) {
      if (instansi && record.inst !== instansi) continue;
      if (record.kelompok) values.add(record.kelompok);
    }
    return [...values].sort(collator.compare);
  }

  function kualifikasiOptionsFor(instansi) {
    const values = new Set();
    for (const record of records) {
      if (instansi && record.inst !== instansi) continue;
      if (record.pend) {
        for (const item of record.pend.split(" | ")) {
          const v = item.trim();
          if (v) values.add(v);
        }
      }
    }
    return [...values].sort(collator.compare);
  }
  const skbOptions = SKB_ORDER.filter((metode) =>
    skbRules.some((rule) => rule.metode === metode),
  );
  const jenisOptions = [...new Set(dict.jenis.filter(Boolean))].sort((a, b) => {
    const ai = JENIS_ORDER.indexOf(a);
    const bi = JENIS_ORDER.indexOf(b);
    if (ai !== -1 && bi !== -1) return ai - bi;
    if (ai !== -1) return -1;
    if (bi !== -1) return 1;
    return collator.compare(a, b);
  });

  const wilayahAlias = {
    "kabupaten bair pidie": "kabupaten pidie",
    "kabupaten bener miah": "kabupaten bener meriah",
    "kabupaten boven digool": "kabupaten boven digoel",
    "kabupaten east manggarai": "kabupaten manggarai timur",
    "kabupaten labuhan bajo": "kabupaten manggarai barat",
    "kabupaten musabraw anyar": "kabupaten musi rawas",
    "kabupaten musabraw rawas": "kabupaten musi rawas",
    "kabupaten musabraw rawas utara": "kabupaten musi rawas utara",
    "kabupaten penukal abab nematan ilir": "kabupaten penukal abab lematang ilir",
    "kabupaten toraja": "kabupaten tana toraja",
  };
  const normalizeWilayah = (value) => String(value || "").toLocaleLowerCase("id-ID").replace(/\\s+/g, " ").trim();
  const provinsiOptions = [...new Set(dict.provinsi.filter(Boolean))].sort(collator.compare);

  const comparators = {
    "kuota-desc": (a, b) =>
      b.kuota - a.kuota ||
      collator.compare(a.jab, b.jab) ||
      collator.compare(a.inst, b.inst),
    "gaji-desc": (a, b) =>
      (b.gmin || 0) - (a.gmin || 0) ||
      b.kuota - a.kuota ||
      collator.compare(a.jab, b.jab),
    "jabatan-asc": (a, b) =>
      collator.compare(a.jab, b.jab) ||
      collator.compare(a.inst, b.inst) ||
      collator.compare(a.lok, b.lok),
    "instansi-asc": (a, b) =>
      collator.compare(a.inst, b.inst) ||
      collator.compare(a.jab, b.jab) ||
      collator.compare(a.lok, b.lok),
    "lokasi-asc": (a, b) =>
      collator.compare(a.lok, b.lok) ||
      collator.compare(a.jab, b.jab) ||
      collator.compare(a.id, b.id),
  };

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => {
      switch (char) {
        case "&":
          return "&amp;";
        case "<":
          return "&lt;";
        case ">":
          return "&gt;";
        case '"':
          return "&quot;";
        default:
          return "&#39;";
      }
    });
  }

  function formatNumber(value) {
    return numberFormat.format(Number(value) || 0);
  }

  function formatRupiah(value) {
    return `Rp ${formatNumber(value)}`;
  }

  function formatSalary(min, max) {
    if (!min && !max) return "Tidak dicantumkan";
    if (min && max && min !== max) return `${formatRupiah(min)} – ${formatRupiah(max)}`;
    return formatRupiah(min || max);
  }

  function shortRupiah(value) {
    return `Rp ${compactFormat.format(value)}`;
  }

  function labelJenis(value) {
    return JENIS_LABELS[value] || value;
  }

  function classJenis(value) {
    return JENIS_CLASSES[value] || "umum";
  }

  function classSkb(value) {
    return SKB_CLASS[value] || "skb-na";
  }

  function skbBadge(record) {
    if (!record.skb) return "";
    const metode = record.skb.metode;
    return `<span class="badge badge--${classSkb(metode)}">${escapeHtml(
      SKB_SHORT[metode] || metode,
    )}</span>`;
  }

  function skbBobotText(rule) {
    return rule.komponen
      .map((item) => {
        const bobot = typeof item.bobot === "number" ? `${item.bobot}%` : "";
        let sifat = item.sifat || "";
        if (bobot && /^tidak menggugurkan$/i.test(sifat)) sifat = "";
        sifat = sifat.replace(/^menggugurkan\s*\((.+)\)$/i, "menggugurkan, $1");
        if (bobot && sifat) return `${bobot} (${sifat})`;
        if (bobot) return bobot;
        if (sifat) return sifat.charAt(0).toUpperCase() + sifat.slice(1);
        return "—";
      })
      .join(" | ");
  }

  function skdHtml() {
    return `
      <div class="skb-head">
        <span class="badge badge--skb-cat">SKD CAT</span>
        <span class="skb-metode">Seleksi Kompetensi Dasar (SKD) CAT BKN</span>
      </div>
      <p class="skb-kelompok">Bobot 40% dari nilai akhir. Komponen dan ambang batas sesuai Keputusan Menteri PANRB T.A. 2026.</p>
      <div class="skb-table-wrap"><table class="skb-table">
        <thead><tr><th>Komponen</th><th>Soal</th><th>Ambang batas</th></tr></thead>
        <tbody>
          <tr><td>Tes Wawasan Kebangsaan (TWK)</td><td class="skb-bobot">30/35</td><td><span class="skb-sifat">65</span></td></tr>
          <tr><td>Tes Intelegensia Umum (TIU)</td><td class="skb-bobot">30/35</td><td><span class="skb-sifat">80</span></td></tr>
          <tr><td>Tes Karakteristik Pribadi (TKP)</td><td class="skb-bobot">45</td><td><span class="skb-sifat">166</span></td></tr>
        </tbody>
        <tfoot><tr><th>Total bobot SKD</th><th class="skb-bobot">40%</th><th></th></tr></tfoot>
      </table></div>
      <p class="skb-note">SKD dilaksanakan dengan CAT BKN. Peserta yang lulus ambang batas SKD dan berada dalam 3 kali jumlah kebutuhan mengikuti SKB. Hasil akhir diintegrasikan SKD 40% dan SKB 60%.</p>
      <p class="skb-source">Sumber: pengumuman CPNS 2026 tiap instansi dan Keputusan Menteri PANRB tentang nilai ambang batas SKD T.A. 2026.</p>`;
  }

  function skbHtml(record) {
    const rule = record.skb;
    if (!rule) {
      return '<p class="skb-empty">Rincian SKB belum tersedia untuk formasi ini.</p>';
    }

    const rows = rule.komponen
      .map((item) => {
        const bobot = typeof item.bobot === "number" ? `${item.bobot}%` : "—";
        const sifat = item.sifat
          ? `<span class="skb-sifat">${escapeHtml(item.sifat)}</span>`
          : '<span class="skb-sifat skb-sifat--none">—</span>';
        return `<tr><td>${escapeHtml(item.nama)}</td><td class="skb-bobot">${bobot}</td><td>${sifat}</td></tr>`;
      })
      .join("");

    const total = rule.komponen.reduce(
      (sum, item) => sum + (typeof item.bobot === "number" ? item.bobot : 0),
      0,
    );
    const totalRow = total
      ? `<tfoot><tr><th>Total bobot</th><th class="skb-bobot">${total}%</th><th></th></tr></tfoot>`
      : "";
    const table = rule.komponen.length
      ? `<div class="skb-table-wrap"><table class="skb-table">
          <thead><tr><th>Komponen</th><th>Bobot</th><th>Sifat</th></tr></thead>
          <tbody>${rows}</tbody>
          ${totalRow}
        </table></div>`
      : '<p class="skb-empty">Komponen dan bobot SKB belum dirinci dalam dokumen sumber.</p>';

    return `
      <div class="skb-head">
        <span class="badge badge--${classSkb(rule.metode)}">${escapeHtml(
          SKB_SHORT[rule.metode] || rule.metode,
        )}</span>
        <span class="skb-metode">${escapeHtml(rule.metode)}</span>
      </div>
      <p class="skb-kelompok">${escapeHtml(rule.kelompok)}</p>
      ${table}
      ${rule.catatan ? `<p class="skb-note">${escapeHtml(rule.catatan)}</p>` : ""}
      ${rule.sumber ? `<p class="skb-source">Sumber: ${escapeHtml(rule.sumber)}</p>` : ""}`;
  }

  function labelKelompok(value) {
    return value ? value.replace(/ \| /g, " / ") : "Tidak dicantumkan";
  }

  function displayLokasi(record) {
    const lokasi = record.lok || "";
    if (!lokasi) return "";
    if (lokasi.toLocaleLowerCase("id-ID") === record.inst.toLocaleLowerCase("id-ID")) {
      return "";
    }
    const separator = lokasi.indexOf(" | ");
    if (
      separator > 0 &&
      lokasi.slice(0, separator).toLocaleLowerCase("id-ID") ===
        record.inst.toLocaleLowerCase("id-ID")
    ) {
      return lokasi.slice(separator + 3).replace(/ \| /g, " · ");
    }
    return lokasi.replace(/ \| /g, " · ");
  }

  function formatDate(iso) {
    const date = new Date(iso);
    return Number.isFinite(date.getTime()) ? dateFormatter.format(date) : "—";
  }

  function loadSaved() {
    try {
      const raw = JSON.parse(localStorage.getItem(SAVED_KEY) || "[]");
      return new Set(Array.isArray(raw) ? raw.filter((id) => typeof id === "string") : []);
    } catch {
      return new Set();
    }
  }

  function persistSaved() {
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify([...saved]));
    } catch {
      /* localStorage bisa diblokir; simpan hanya di sesi ini. */
    }
  }

  function showToast(message) {
    elements.toast.textContent = message;
    elements.toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      elements.toast.classList.remove("is-visible");
    }, 2600);
  }

  function populateSelect(element, values, labelFn) {
    const $ = window.jQuery;
    const hasSelect2 = $ && typeof $.fn.select2 === "function" && $(element).hasClass("select2-hidden-accessible");
    if (hasSelect2) {
      $(element).select2("destroy");
    }

    const selected = element.value;
    element.innerHTML = '<option value="">Semua</option>';
    const fragment = document.createDocumentFragment();
    for (const value of values) {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = labelFn ? labelFn(value) : value;
      fragment.append(option);
    }
    element.append(fragment);
    if (values.includes(selected)) element.value = selected;

    if (hasSelect2) {
      const select2Options = { width: "100%", allowClear: true };
      const placeholders = {
        instansiSelect: "Semua instansi",
        kelompokSelect: "Semua pendidikan",
        kualifikasiSelect: "Semua kualifikasi",
        skbSelect: "Semua metode SKB",
        provinsiSelect: "Semua provinsi",
        kabupatenSelect: "Semua kabupaten/kota",
      };
      if (placeholders[element.id]) {
        select2Options.placeholder = placeholders[element.id];
      }
      $(element).select2(select2Options);
      element.style.display = "none";
    }
  }

  function kabupatenOptionsFor(provinsi) {
    const values = new Set();
    for (const record of records) {
      if (provinsi && record.provinsi !== provinsi) continue;
      if (record.kabupaten) values.add(record.kabupaten);
    }
    return [...values].sort(collator.compare);
  }

  function populateControls() {
    populateSelect(elements.instansiSelect, instansiOptions, (value) => value);
    populateSelect(elements.provinsiSelect, provinsiOptions, (value) => value);
    populateSelect(elements.kabupatenSelect, kabupatenOptionsFor(state.provinsi), (value) => value);
    populateSelect(elements.kelompokSelect, kelompokOptionsFor(state.instansi), (value) =>
      labelKelompok(value),
    );
    populateSelect(
      elements.kualifikasiSelect,
      kualifikasiOptionsFor(state.instansi),
      (value) => value,
    );
    populateSelect(elements.skbSelect, skbOptions, (value) => value);

    const chips = [{ value: "", label: "Semua" }];
    for (const value of jenisOptions) chips.push({ value, label: labelJenis(value) });

    elements.jenisChips.innerHTML = chips
      .map(
        (chip) =>
          `<button type="button" data-jenis="${escapeHtml(chip.value)}" aria-pressed="false">${escapeHtml(chip.label)}</button>`,
      )
      .join("");
  }

  function refreshDependentSelects() {
    const $ = window.jQuery;
    populateSelect(elements.kabupatenSelect, kabupatenOptionsFor(state.provinsi), (value) => value);
    if ($) $(elements.kabupatenSelect).val(state.kabupaten).trigger("change.select2");
    else elements.kabupatenSelect.value = state.kabupaten;
    populateSelect(elements.kelompokSelect, kelompokOptionsFor(state.instansi), (value) =>
      labelKelompok(value),
    );
    if ($) {
      $(elements.kelompokSelect).val(state.kelompok).trigger("change");
    } else {
      elements.kelompokSelect.value = state.kelompok;
    }
    populateSelect(
      elements.kualifikasiSelect,
      kualifikasiOptionsFor(state.instansi),
      (value) => value,
    );
    if ($) {
      $(elements.kualifikasiSelect).val(state.kualifikasi).trigger("change");
    } else {
      elements.kualifikasiSelect.value = state.kualifikasi;
    }
  }

  function allowedValue(value, options) {
    return value && options.includes(value) ? value : "";
  }

  function readUrl() {
    const params = new URLSearchParams(window.location.search);
    state.q = (params.get("q") || "").trim();
    state.instansi = allowedValue(params.get("instansi") || "", instansiOptions);
    state.provinsi = allowedValue(params.get("provinsi") || "", provinsiOptions);
    state.kabupaten = allowedValue(params.get("kabupaten") || "", kabupatenOptionsFor(state.provinsi));
    state.selectedProvinsiKey = mapKey(state.provinsi);
    state.mapLevel = state.provinsi ? "regency" : "province";
    state.jenis = allowedValue(params.get("jenis") || "", jenisOptions);
    state.kelompok = allowedValue(params.get("kelompok") || "", kelompokOptionsFor(state.instansi));
    state.kualifikasi = allowedValue(params.get("kualifikasi") || "", kualifikasiOptionsFor(state.instansi));
    state.skb = allowedValue(params.get("skb") || "", skbOptions);
    state.str = params.get("str") === "1";
    state.savedOnly = params.get("saved") === "1";
    state.sort = comparators[params.get("sort")] ? params.get("sort") : "kuota-desc";
    state.page = Math.max(1, Number.parseInt(params.get("page") || "1", 10) || 1);
    const detailId = params.get("id");
    state.detailId = detailId && recordById.has(detailId) ? detailId : null;
  }

  function syncUrl() {
    const params = new URLSearchParams();
    if (state.q) params.set("q", state.q);
    if (state.instansi) params.set("instansi", state.instansi);
    if (state.provinsi) params.set("provinsi", state.provinsi);
    if (state.kabupaten) params.set("kabupaten", state.kabupaten);
    if (state.jenis) params.set("jenis", state.jenis);
    if (state.kelompok) params.set("kelompok", state.kelompok);
    if (state.skb) params.set("skb", state.skb);
    if (state.str) params.set("str", "1");
    if (state.savedOnly) params.set("saved", "1");
    if (state.sort !== "kuota-desc") params.set("sort", state.sort);
    if (state.page > 1) params.set("page", String(state.page));
    if (state.detailId) params.set("id", state.detailId);

    const query = params.toString();
    const next = query ? `?${query}` : window.location.pathname;
    try {
      window.history.replaceState(null, "", next);
    } catch {
      /* Beberapa peramban membatasi riwayat saat dibuka lewat file://. */
    }
  }

  function syncControls() {
    elements.searchInput.value = state.q;
    elements.clearSearch.hidden = !state.q;
    elements.instansiSelect.value = state.instansi;
    elements.provinsiSelect.value = state.provinsi;
    elements.kabupatenSelect.value = state.kabupaten;
    elements.kelompokSelect.value = state.kelompok;
    elements.kualifikasiSelect.value = state.kualifikasi;
    elements.skbSelect.value = state.skb;
    elements.strCheck.checked = state.str;
    elements.sortSelect.value = state.sort;
    elements.savedButton.setAttribute("aria-pressed", String(state.savedOnly));

    for (const button of $$("#jenisChips button")) {
      button.setAttribute("aria-pressed", String(button.dataset.jenis === state.jenis));
    }
  }

  function activeFilterCount() {
    return [
      state.q,
      state.instansi,
      state.provinsi,
      state.kabupaten,
      state.jenis,
      state.kelompok,
      state.kualifikasi,
      state.skb,
      state.str,
      state.savedOnly,
    ].filter(Boolean).length;
  }

  function getFiltered() {
    const tokens = state.q
      .toLocaleLowerCase("id-ID")
      .split(/\s+/)
      .filter(Boolean);

    const list = records.filter((record) => {
      if (state.instansi && record.inst !== state.instansi) return false;
      if (state.provinsi && record.provinsi !== state.provinsi) return false;
      if (state.kabupaten && record.kabupaten !== state.kabupaten) return false;
      if (state.jenis && record.jenis !== state.jenis) return false;
      if (state.kelompok && record.kelompok !== state.kelompok) return false;
      if (state.kualifikasi && !record.pend.split(" | ").map((item) => item.trim()).includes(state.kualifikasi)) return false;
      if (state.skb && record.skb?.metode !== state.skb) return false;
      if (state.str && !record.str) return false;
      if (state.savedOnly && !saved.has(record.id)) return false;
      for (const token of tokens) {
        if (!record.search.includes(token)) return false;
      }
      return true;
    });

    list.sort(comparators[state.sort]);
    return list;
  }

  function renderActiveFilters() {
    const chips = [];
    if (state.q) chips.push({ key: "q", label: `"${state.q}"` });
    if (state.instansi) chips.push({ key: "instansi", label: state.instansi });
    if (state.provinsi) chips.push({ key: "provinsi", label: state.provinsi });
    if (state.kabupaten) chips.push({ key: "kabupaten", label: state.kabupaten });
    if (state.jenis) chips.push({ key: "jenis", label: labelJenis(state.jenis) });
    if (state.kelompok) chips.push({ key: "kelompok", label: labelKelompok(state.kelompok) });
    if (state.kualifikasi) chips.push({ key: "kualifikasi", label: state.kualifikasi });
    if (state.skb) chips.push({ key: "skb", label: `SKB: ${state.skb}` });
    if (state.str) chips.push({ key: "str", label: "Wajib STR" });
    if (state.savedOnly) chips.push({ key: "saved", label: "Formasi tersimpan" });

    if (!chips.length) {
      elements.activeFilters.hidden = true;
      elements.activeFilters.innerHTML = "";
      return;
    }

    elements.activeFilters.hidden = false;
    elements.activeFilters.innerHTML = chips
      .map(
        (chip) => `
          <button class="active-filter" type="button" data-clear="${chip.key}" aria-label="Hapus filter ${escapeHtml(chip.label)}">
            <span>${escapeHtml(chip.label)}</span>
            <svg class="icon" aria-hidden="true"><use href="#i-close"></use></svg>
          </button>`,
      )
      .join("");
  }

  function renderList(list) {
    const start = (state.page - 1) * PER_PAGE;
    const visible = list.slice(start, start + PER_PAGE);

    elements.formationList.innerHTML = visible
      .map((record) => {
        const salary = record.gmin
          ? `<span class="quota__salary">${shortRupiah(record.gmin)}</span>`
          : "";
        const pendidikan =
          record.pendCount > 1
            ? `${escapeHtml(labelKelompok(record.kelompok))} · ${record.pendCount} pilihan pendidikan`
            : escapeHtml(labelKelompok(record.kelompok));
        const lokasi = displayLokasi(record);

        return `
          <li class="formation">
            <a class="formation__link" href="?id=${encodeURIComponent(record.id)}" data-id="${escapeHtml(record.id)}">
              <div class="formation__main">
                <div class="formation__top">
                  <h3 class="formation__title">${escapeHtml(record.jab)}</h3>
                  <span class="badge badge--${classJenis(record.jenis)}">${escapeHtml(labelJenis(record.jenis))}</span>
                  ${skbBadge(record)}
                  ${record.str ? '<span class="badge badge--str">Wajib STR</span>' : ""}
                </div>
                <p class="formation__meta"><strong>${escapeHtml(record.inst)}</strong>${
                  lokasi ? ` · ${escapeHtml(lokasi)}` : ""
                }</p>
                <p class="formation__educ">${pendidikan}</p>
              </div>
              <div class="formation__quota">
                <span class="quota__number">${formatNumber(record.kuota)}</span>
                <span class="quota__label">kuota</span>
                ${salary}
              </div>
            </a>
          </li>`;
      })
      .join("");
  }

  function pageSequence(current, total) {
    if (total <= 7) {
      return Array.from({ length: total }, (_, index) => index + 1);
    }

    const pages = [...new Set([1, total, current - 1, current, current + 1])]
      .filter((page) => page >= 1 && page <= total)
      .sort((a, b) => a - b);

    const sequence = [];
    pages.forEach((page, index) => {
      if (index > 0 && page - pages[index - 1] > 1) sequence.push("…");
      sequence.push(page);
    });
    return sequence;
  }

  function renderPagination(total, pages) {
    if (pages <= 1) {
      elements.pagination.hidden = true;
      elements.pagination.innerHTML = "";
      return;
    }

    elements.pagination.hidden = false;
    const previous = state.page > 1;
    const next = state.page < pages;

    const pageButtons = pageSequence(state.page, pages)
      .map((page) =>
        page === "…"
          ? '<span class="page-ellipsis" aria-hidden="true">…</span>'
          : `<button class="page-button" type="button" data-page="${page}" ${
              page === state.page ? 'aria-current="page"' : ""
            } aria-label="Halaman ${page}">${page}</button>`,
      )
      .join("");

    elements.pagination.innerHTML = `
      <button class="page-button page-button--wide" type="button" data-page="${state.page - 1}" ${
        previous ? "" : "disabled"
      } aria-label="Halaman sebelumnya">
        <svg class="icon" aria-hidden="true"><use href="#i-left"></use></svg>
        Sebelumnya
      </button>
      ${pageButtons}
      <button class="page-button page-button--wide" type="button" data-page="${state.page + 1}" ${
        next ? "" : "disabled"
      } aria-label="Halaman berikutnya">
        Berikutnya
        <svg class="icon" aria-hidden="true"><use href="#i-right"></use></svg>
      </button>
      <span class="pagination__info">Halaman ${state.page} dari ${pages}</span>`;
  }

  let provinceMap;
  let regencyMap;

  function mapKey(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("id-ID")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  function mapColor(value, max) {
    const level = max ? value / max : 0;
    if (!value) return "#dce3dc";
    if (level > 0.66) return "#0f5b4e";
    if (level > 0.33) return "#3f8979";
    return "#9bcdbd";
  }

  function aggregateMap(records, field) {
    const result = new Map();
    for (const record of records) {
      const key = normalizeWilayah(record[field]);
      if (!key) continue;
      const value = result.get(key) || { formations: 0, quota: 0 };
      value.formations += 1;
      value.quota += record.kuota;
      result.set(key, value);
    }
    return result;
  }

  function baseMapOptions(container, paths, values, onClick) {
    return {
      selector: container,
      map: paths,
      zoomButtons: true,
      zoomOnScroll: false,
      regionStyle: {
        initial: { fill: "#cfe2da", stroke: "#5d6b64", strokeWidth: 0.7, fillOpacity: 1 },
        hover: { fill: "#d99a2b", cursor: "pointer" },
      },
      onLoaded(map) {
        const max = Math.max(1, ...Object.values(values).map((value) => value.quota));
        for (const [code, region] of Object.entries(map.regions || {})) {
          const value = values[code]?.quota || 0;
          region.element.setStyle("fill", value ? mapColor(value, max) : "#e2e8e3");
        }
      },
      onRegionTooltipShow(event, tooltip, code) {
        const value = values[code] || { formations: 0, quota: 0 };
        const name = paths[code]?.name || code;
        tooltip.text(`${name}\n${formatNumber(value.formations)} formasi · ${formatNumber(value.quota)} kuota`);
      },
      onRegionClick: onClick,
    };
  }

  function renderProvinceMap(list) {
    const admin = window.indonesia_admin;
    if (!window.jsVectorMap || !admin?.provinces || !elements.mapWorld) return;
    const paths = {};
    const values = {};
    const counts = aggregateMap(list, "provinsi");
    for (const [key, region] of Object.entries(admin.provinces)) {
      paths[key] = { name: region.name, path: region.path };
      values[key] = counts.get(normalizeWilayah(region.name)) || { formations: 0, quota: 0 };
    }
    window.jsVectorMap.addMap("indonesia-provinces", { width: admin.size.width, height: admin.size.height, paths });
    provinceMap?.destroy();
    elements.mapWorld.replaceChildren();
    const selectProvince = (code) => {
      const province = admin.provinces[code]?.name;
      if (!province) return;
      state.provinsi = province;
      state.kabupaten = "";
      state.selectedProvinsiKey = code;
      state.mapLevel = "regency";
      refreshDependentSelects();
      state.page = 1;
      syncControls();
      render();
    };
    provinceMap = new window.jsVectorMap(
      baseMapOptions(elements.mapWorld, "indonesia-provinces", values, (event, code) => selectProvince(code)),
    );
    renderMapList("Daftar Provinsi", admin.provinces, values, selectProvince);
    const total = list.reduce((sum, record) => sum + record.kuota, 0);
    elements.mapCount.textContent = `${formatNumber(total)} kuota · ${formatNumber(counts.size)} provinsi`;
    elements.mapLevelLabel.textContent = "Peta kuota per provinsi";
    elements.mapBack.hidden = true;
    elements.mapWorld.classList.remove("hidden");
    elements.mapRegion.classList.add("hidden");
  }

  function renderRegencyMap(list) {
    const admin = window.indonesia_admin;
    const key = state.selectedProvinsiKey || mapKey(state.provinsi);
    const regions = admin?.regencies?.[key];
    if (!regions || !window.jsVectorMap) {
      elements.mapLevelLabel.textContent = state.provinsi ? `Peta kabupaten/kota belum tersedia untuk ${state.provinsi}` : "Peta kuota per provinsi";
      elements.mapCount.textContent = "";
      elements.mapBack.hidden = !state.provinsi;
      elements.mapWorld.classList.add("hidden");
      elements.mapRegion.classList.remove("hidden");
      elements.mapRegion.innerHTML = `<p class="result-note">Peta kabupaten/kota belum tersedia untuk provinsi ini. Filter provinsi tetap aktif.</p>`;
      return;
    }
    const paths = {};
    const values = {};
    const counts = aggregateMap(list, "kabupaten");
    for (const [code, region] of Object.entries(regions)) {
      paths[code] = { name: region.name, path: region.path };
      values[code] = counts.get(normalizeWilayah(region.name)) || counts.get(wilayahAlias[normalizeWilayah(region.name)]) || { formations: 0, quota: 0 };
    }
    const mapName = `indonesia-regencies-${key}`;
    window.jsVectorMap.addMap(mapName, { width: admin.size.width, height: admin.size.height, paths });
    regencyMap?.destroy();
    elements.mapRegion.replaceChildren();
    const selectRegency = (code) => {
      const region = regions[code];
      if (!region) return;
      const normalized = normalizeWilayah(region.name);
      const candidates = [normalized, wilayahAlias[normalized]].filter(Boolean);
      state.kabupaten = kabupatenOptionsFor(state.provinsi).find((item) => candidates.includes(normalizeWilayah(item))) || "";
      if (!state.kabupaten) return;
      state.page = 1;
      syncControls();
      render();
    };
    regencyMap = new window.jsVectorMap(
      baseMapOptions(elements.mapRegion, mapName, values, (event, code) => selectRegency(code)),
    );
    renderMapList(`Daftar Kabupaten/Kota — ${state.provinsi}`, regions, values, selectRegency);
    const total = list.reduce((sum, record) => sum + record.kuota, 0);
    elements.mapCount.textContent = `${formatNumber(total)} kuota · ${formatNumber(counts.size)} kabupaten/kota`;
    elements.mapLevelLabel.textContent = `Peta kuota ${state.provinsi}`;
    elements.mapBack.hidden = false;
    elements.mapWorld.classList.add("hidden");
    elements.mapRegion.classList.remove("hidden");
  }

  function renderMapList(title, regions, values, onPick) {
    elements.mapListTitle.textContent = title;
    const items = Object.keys(regions)
      .map((code) => ({
        code,
        name: regions[code].name,
        formations: values[code]?.formations || 0,
        quota: values[code]?.quota || 0,
      }))
      .sort((a, b) => b.quota - a.quota || a.name.localeCompare(b.name, "id"));
    elements.mapListContent.innerHTML = items
      .map(
        (item) =>
          `<button type="button" class="map-list-item" data-code="${item.code}" style="display: flex; justify-content: space-between; gap: 8px; background: none; border: 0; border-bottom: 1px solid var(--line); padding: 5px 2px; text-align: left; cursor: pointer; color: inherit; font: inherit;"><span>${item.name}</span><span style="white-space: nowrap; color: var(--muted);">${formatNumber(item.formations)} · ${formatNumber(item.quota)}</span></button>`,
      )
      .join("");
    elements.mapListContent.onclick = (event) => {
      const button = event.target.closest("[data-code]");
      if (button) onPick(button.dataset.code);
    };
  }

  function renderMap(list) {
    if (state.mapLevel === "regency" && state.provinsi) renderRegencyMap(list);
    else renderProvinceMap(list);
  }

  function render() {
    const filtered = getFiltered();
    const pages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
    state.page = Math.min(Math.max(1, state.page), pages);

    const totalKuota = filtered.reduce((sum, record) => sum + record.kuota, 0);
    const uniqueJabatan = new Set(filtered.map((record) => record.jab)).size;
    const uniqueInstansi = new Set(filtered.map((record) => record.inst)).size;

    elements.resultCount.textContent = formatNumber(filtered.length);
    elements.statJabatan.textContent = formatNumber(uniqueJabatan);
    elements.statInstansi.textContent = formatNumber(uniqueInstansi);
    elements.statKuota.textContent = formatNumber(totalKuota);

    const start = (state.page - 1) * PER_PAGE;
    const visibleCount = Math.min(PER_PAGE, filtered.length - start);
    elements.resultNote.textContent = filtered.length
      ? `Menampilkan ${formatNumber(start + 1)}–${formatNumber(start + visibleCount)} dari ${formatNumber(
          filtered.length,
        )} formasi`
      : "Tidak ada formasi";

    const activeCount = activeFilterCount();
    elements.filterCount.hidden = activeCount === 0;
    elements.filterCount.textContent = String(activeCount);

    elements.formationList.setAttribute("aria-busy", "false");
    renderActiveFilters();
    renderList(filtered);

    const isEmpty = filtered.length === 0;
    elements.emptyState.hidden = !isEmpty;
    elements.formationList.hidden = isEmpty;

    if (isEmpty) {
      if (state.savedOnly && saved.size === 0) {
        elements.emptyMessage.textContent =
          "Buka satu formasi, lalu tekan Simpan formasi untuk menandainya di sini.";
        elements.emptyReset.textContent = "Tampilkan semua formasi";
      } else if (state.savedOnly) {
        elements.emptyMessage.textContent =
          "Tidak ada formasi tersimpan yang cocok dengan filter ini.";
        elements.emptyReset.textContent = "Hapus semua filter";
      } else {
        elements.emptyMessage.textContent =
          "Coba hapus satu filter atau gunakan kata kunci lain.";
        elements.emptyReset.textContent = "Hapus semua filter";
      }
    }

    renderPagination(filtered.length, pages);
    elements.savedCount.textContent = formatNumber(saved.size);
    elements.savedButton.setAttribute("aria-pressed", String(state.savedOnly));
    renderMap(filtered);
    syncUrl();
  }

  function resetFilters() {
    state.q = "";
    state.instansi = "";
    state.provinsi = "";
    state.kabupaten = "";
    state.mapLevel = "province";
    state.selectedProvinsiKey = "";
    state.jenis = "";
    state.kelompok = "";
    state.kualifikasi = "";
    state.skb = "";
    
    state.str = false;
    state.savedOnly = false;
    state.sort = "kuota-desc";
    state.page = 1;
    elements.searchInput.value = "";
    elements.clearSearch.hidden = true;
    elements.instansiSelect.value = "";
    elements.kelompokSelect.value = "";
    elements.kualifikasiSelect.value = "";
    elements.skbSelect.value = "";
    elements.instansiSelect.value = "";
    elements.strCheck.checked = false;
    elements.sortSelect.value = "kuota-desc";
    syncControls();
    render();
    elements.searchInput.focus({ preventScroll: true });
  }

  function updateSavedButton() {
    elements.savedCount.textContent = formatNumber(saved.size);
    elements.savedButton.setAttribute("aria-pressed", String(state.savedOnly));

    if (state.detailId && recordById.has(state.detailId)) {
      const isSaved = saved.has(state.detailId);
      elements.detailSave.setAttribute("aria-pressed", String(isSaved));
      elements.detailSaveLabel.textContent = isSaved ? "Tersimpan" : "Simpan formasi";
      elements.detailSave.classList.toggle("button--primary", !isSaved);
      elements.detailSave.classList.toggle("button--ghost", isSaved);
    }
  }

  function toggleSaved(id) {
    if (saved.has(id)) {
      saved.delete(id);
      showToast("Formasi dihapus dari tersimpan.");
    } else {
      saved.add(id);
      showToast("Formasi disimpan.");
    }
    persistSaved();
    updateSavedButton();
    render();
  }

  function factHtml(label, value, options = {}) {
    const classes = ["fact"];
    if (options.wide) classes.push("fact--wide");
    if (options.salary) classes.push("fact--salary");
    return `<div class="${classes.join(" ")}"><dt>${escapeHtml(label)}</dt><dd>${
      options.html ? value : escapeHtml(value)
    }</dd></div>`;
  }

  function requirementsHtml(record) {
    const required = record.req.filter((item) => item.wajib === 1);
    const optional = record.req.filter((item) => item.wajib !== 1);

    let html = `<div class="req-group"><h4>Wajib (${required.length})</h4>`;
    html += required.length
      ? `<ol class="req-list">${required
          .map((item) => `<li class="req-item">${escapeHtml(item.nama)}</li>`)
          .join("")}</ol>`
      : '<p class="req-empty">Tidak ada persyaratan wajib khusus yang dicantumkan.</p>';
    html += "</div>";

    if (optional.length) {
      html += `<div class="req-group"><h4>Opsional (${optional.length})</h4>
        <ul class="req-list req-list--plain">${optional
          .map((item) => `<li class="req-item">${escapeHtml(item.nama)}</li>`)
          .join("")}</ul></div>`;
    }

    return html;
  }

  function openDetail(id) {
    const record = recordById.get(id);
    if (!record) return;

    state.detailId = id;
    lastFocused = document.activeElement;

    elements.detailInstansi.textContent = record.inst;
    elements.detailTitle.textContent = record.jab;
    elements.detailBadges.innerHTML = `
      <span class="badge badge--${classJenis(record.jenis)}">${escapeHtml(labelJenis(record.jenis))}</span>
      ${skbBadge(record)}
      ${record.str ? '<span class="badge badge--str">Wajib STR</span>' : ""}`;

    const educationHtml = record.pend
      ? record.pend
          .split(" | ")
          .filter(Boolean)
          .map((item) => escapeHtml(item))
          .join('<span class="muted"> · </span>')
      : "Tidak dicantumkan";

    const facts = [
      factHtml("Kuota", `${formatNumber(record.kuota)} orang`),
      factHtml("Jenis formasi", labelJenis(record.jenis)),
      factHtml("Usia", `${formatNumber(record.umin)}–${formatNumber(record.umax)} tahun`),
      factHtml("Kelompok pendidikan", labelKelompok(record.kelompok)),
      factHtml("Kode jabatan", record.kode),
      factHtml("Jenis pengadaan", meta.jenisPengadaan || "CPNS"),
      factHtml("Gaji", formatSalary(record.gmin, record.gmax), {
        wide: true,
        salary: true,
      }),
      factHtml("Lokasi formasi", displayLokasi(record) || record.inst, { wide: true }),
      factHtml("Kualifikasi pendidikan", educationHtml, { wide: true, html: true }),
    ];

    elements.detailFacts.innerHTML = facts.join("");
    elements.detailSkd.innerHTML = skdHtml();
    elements.detailSkb.innerHTML = skbHtml(record);
    elements.detailRequirements.innerHTML = requirementsHtml(record);
    elements.detailDescSection.hidden = !record.desc;
    elements.detailDesc.textContent = record.desc || "";

    updateSavedButton();
    elements.detailScroll.scrollTop = 0;
    elements.detailDialog.showModal();
    document.body.style.overflow = "hidden";
    elements.detailClose.focus({ preventScroll: true });
    syncUrl();
  }

  function closeDetail() {
    if (elements.detailDialog.open) elements.detailDialog.close();
  }

  function csvCell(value) {
    const text = String(value ?? "");
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  }

  function exportCsv() {
    const list = getFiltered();
    if (!list.length) {
      showToast("Tidak ada formasi untuk diekspor.");
      return;
    }

    const original = elements.exportButton.innerHTML;
    elements.exportButton.disabled = true;
    elements.exportButton.textContent = "Menyiapkan…";

    window.setTimeout(() => {
      const headers = [
        "id_formasi",
        "instansi",
        "kode_jabatan",
        "nama_jabatan",
        "jenis_pengadaan",
        "jenis_formasi",
        "lokasi_formasi",
        "provinsi",
        "kabupaten",
        "kelompok_pendidikan",
        "kualifikasi_pendidikan",
        "jumlah_kebutuhan",
        "usia_min",
        "usia_max",
        "gaji_min",
        "gaji_max",
        "butuh_str",
        "flag_disabilitas",
        "deskripsi_pekerjaan",
        "jumlah_persyaratan",
        "persyaratan_wajib",
        "persyaratan_opsional",
        "skb_metode",
        "skb_komponen",
        "skb_bobot",
        "skb_catatan",
        "skb_sumber",
      ];

      const rows = list.map((record) => {
        const wajib = record.req.filter((item) => item.wajib === 1).map((item) => item.nama);
        const opsional = record.req.filter((item) => item.wajib !== 1).map((item) => item.nama);
        return [
          record.id,
          record.inst,
          record.kode,
          record.jab,
          meta.jenisPengadaan || "CPNS",
          record.jenis,
          record.lok,
          record.provinsi,
          record.kabupaten,
          record.kelompok,
          record.pend,
          record.kuota,
          record.umin,
          record.umax,
          record.gmin || "",
          record.gmax || "",
          record.str ? 1 : "",
          record.dis === -1 ? "" : record.dis,
          record.desc,
          record.req.length,
          wajib.join(" | "),
          opsional.join(" | "),
          record.skb?.metode || "",
          record.skb ? record.skb.komponen.map((item) => item.nama).join(" | ") : "",
          record.skb ? skbBobotText(record.skb) : "",
          record.skb?.catatan || "",
          record.skb?.sumber || "",
        ];
      });

      const csv = `\uFEFF${[headers, ...rows]
        .map((row) => row.map(csvCell).join(","))
        .join("\r\n")}\r\n`;

      const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const date = new Date().toISOString().slice(0, 10);
      link.href = url;
      link.download = `formasi-casn-nasional-${date}.csv`;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);

      elements.exportButton.innerHTML = original;
      elements.exportButton.disabled = false;
      showToast(`CSV berisi ${formatNumber(list.length)} formasi diunduh.`);
    }, 30);
  }

  function handleActiveFilter(key) {
    if (key === "q") {
      state.q = "";
      elements.searchInput.value = "";
      elements.clearSearch.hidden = true;
    } else if (key === "instansi") {
      state.instansi = "";
      elements.instansiSelect.value = "";
      state.provinsi = "";
      state.kabupaten = "";
      refreshDependentSelects();
    } else if (key === "provinsi") {
      state.provinsi = "";
      state.kabupaten = "";
      refreshDependentSelects();
    } else if (key === "kabupaten") {
      state.kabupaten = "";
    } else if (key === "jenis") {
      state.jenis = "";
    } else if (key === "kelompok") {
      state.kelompok = "";
      elements.kelompokSelect.value = "";
    } else if (key === "kualifikasi") {
      state.kualifikasi = "";
      elements.kualifikasiSelect.value = "";
    } else if (key === "skb") {
      state.skb = "";
      elements.skbSelect.value = "";
    } else if (key === "str") {
      state.str = false;
      elements.strCheck.checked = false;
    } else if (key === "saved") {
      state.savedOnly = false;
    }
    state.page = 1;
    syncControls();
    render();
  }

  function bindEvents() {
    elements.searchInput.addEventListener("input", () => {
      elements.clearSearch.hidden = !elements.searchInput.value;
      window.clearTimeout(searchTimer);
      searchTimer = window.setTimeout(() => {
        state.q = elements.searchInput.value.trim();
        state.page = 1;
        render();
      }, 130);
    });

    elements.searchInput.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        elements.searchInput.value = "";
        elements.clearSearch.hidden = true;
        state.q = "";
        state.page = 1;
        render();
      }
      if (event.key === "Enter") {
        event.preventDefault();
        window.clearTimeout(searchTimer);
        state.q = elements.searchInput.value.trim();
        state.page = 1;
        render();
      }
    });

    elements.clearSearch.addEventListener("click", () => {
      elements.searchInput.value = "";
      elements.clearSearch.hidden = true;
      state.q = "";
      state.page = 1;
      render();
      elements.searchInput.focus();
    });

    function bindSelectChange(element, handler) {
      if (window.jQuery) {
        window.jQuery(element).on("change", handler);
      } else {
        element.addEventListener("change", handler);
      }
    }

    bindSelectChange(elements.instansiSelect, () => {
      state.instansi = elements.instansiSelect.value;
      state.kelompok = "";
      state.kualifikasi = "";
      refreshDependentSelects();
      if (window.jQuery) {
        window.jQuery(elements.kabupatenSelect).trigger("change.select2");
        window.jQuery(elements.kelompokSelect).trigger("change.select2");
        window.jQuery(elements.kualifikasiSelect).trigger("change.select2");
      }
      state.page = 1;
      syncControls();
      render();
    });

    bindSelectChange(elements.provinsiSelect, () => {
      state.provinsi = elements.provinsiSelect.value;
      state.kabupaten = "";
      state.selectedProvinsiKey = mapKey(state.provinsi);
      state.mapLevel = state.provinsi ? "regency" : "province";
      refreshDependentSelects();
      state.page = 1;
      render();
    });

    bindSelectChange(elements.kabupatenSelect, () => {
      state.kabupaten = elements.kabupatenSelect.value;
      state.page = 1;
      render();
    });

    bindSelectChange(elements.kelompokSelect, () => {
      state.kelompok = elements.kelompokSelect.value;
      state.page = 1;
      render();
    });

    bindSelectChange(elements.kualifikasiSelect, () => {
      state.kualifikasi = elements.kualifikasiSelect.value;
      state.page = 1;
      render();
    });

    bindSelectChange(elements.skbSelect, () => {
      state.skb = elements.skbSelect.value;
      state.page = 1;
      render();
    });

    elements.jenisChips.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-jenis]");
      if (!button) return;
      state.jenis = button.dataset.jenis;
      state.page = 1;
      syncControls();
      render();
    });

    elements.strCheck.addEventListener("change", () => {
      state.str = elements.strCheck.checked;
      state.page = 1;
      render();
    });

    elements.sortSelect.addEventListener("change", () => {
      state.sort = elements.sortSelect.value;
      state.page = 1;
      render();
    });

    elements.resetButton.addEventListener("click", resetFilters);
    elements.emptyReset.addEventListener("click", resetFilters);

    elements.filterToggle.addEventListener("click", () => {
      const isOpen = elements.filters.classList.toggle("is-open");
      elements.filterToggle.setAttribute("aria-expanded", String(isOpen));
      if (isOpen) {
        elements.filters.scrollIntoView({
          behavior: reducedMotion ? "auto" : "smooth",
          block: "start",
        });
      }
    });

    function closeFilterPanel() {
      elements.filters.classList.remove("is-open");
      elements.filterToggle.setAttribute("aria-expanded", "false");
    }

    elements.railClose.addEventListener("click", () => {
      closeFilterPanel();
      elements.filterToggle.focus({ preventScroll: true });
    });

    elements.applyFilters.addEventListener("click", () => {
      closeFilterPanel();
      document.getElementById("hasil").scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "start",
      });
    });

    elements.savedButton.addEventListener("click", () => {
      state.savedOnly = !state.savedOnly;
      state.page = 1;
      elements.savedButton.setAttribute("aria-pressed", String(state.savedOnly));
      render();
      showToast(
        state.savedOnly ? "Menampilkan formasi tersimpan." : "Menampilkan semua formasi.",
      );
    });

    elements.activeFilters.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-clear]");
      if (button) handleActiveFilter(button.dataset.clear);
    });

    elements.formationList.addEventListener("click", (event) => {
      const link = event.target.closest("a[data-id]");
      if (!link) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
        return;
      }
      event.preventDefault();
      openDetail(link.dataset.id);
    });

    elements.pagination.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-page]");
      if (!button || button.disabled) return;
      const page = Number(button.dataset.page);
      if (!Number.isFinite(page)) return;
      state.page = page;
      render();
      document.getElementById("hasil").scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "start",
      });
    });

    elements.detailClose.addEventListener("click", closeDetail);

    elements.detailDialog.addEventListener("click", (event) => {
      if (event.target === elements.detailDialog) closeDetail();
    });

    elements.detailDialog.addEventListener("close", () => {
      state.detailId = null;
      document.body.style.overflow = "";
      syncUrl();
      if (lastFocused && typeof lastFocused.focus === "function") {
        lastFocused.focus({ preventScroll: true });
      }
    });

    elements.detailSave.addEventListener("click", () => {
      if (state.detailId) toggleSaved(state.detailId);
    });

    elements.exportButton.addEventListener("click", exportCsv);

    elements.mapBack?.addEventListener("click", () => {
      state.mapLevel = "province";
      state.selectedProvinsiKey = "";
      state.provinsi = "";
      state.kabupaten = "";
      refreshDependentSelects();
      syncControls();
      state.page = 1;
      render();
    });

    elements.mapListToggle?.addEventListener("click", () => {
      elements.mapListPanel.classList.toggle("hidden");
    });

    elements.mapListClose?.addEventListener("click", () => {
      elements.mapListPanel.classList.add("hidden");
    });

    document.addEventListener("keydown", (event) => {
      const tag = event.target?.tagName;
      const isTyping = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
      if (event.key === "/" && !isTyping && !elements.detailDialog.open) {
        event.preventDefault();
        elements.searchInput.focus();
      }
    });
  }

  function boot() {
    elements.topbarEvent.textContent = "CASN 2026";
    elements.mastheadEvent.textContent = meta.event;
    elements.stampDate.textContent = formatDate(meta.generated);
    elements.stampCount.textContent = `${formatNumber(meta.total)} formasi`;
    elements.footerDate.textContent = formatDate(meta.generated);
    document.title = `Indeks Formasi CASN 2026 — ${formatNumber(meta.total)} formasi`;

    populateControls();
    readUrl();
    refreshDependentSelects();
    syncControls();

    if (window.jQuery && typeof window.jQuery.fn.select2 === "function") {
      const $ = window.jQuery;
      const select2Options = { width: "100%", allowClear: true };
      $(elements.instansiSelect).select2(Object.assign({}, select2Options, { placeholder: "Semua instansi" }));
      $(elements.kelompokSelect).select2(Object.assign({}, select2Options, { placeholder: "Semua pendidikan" }));
      $(elements.kualifikasiSelect).select2(Object.assign({}, select2Options, { placeholder: "Semua kualifikasi" }));
      $(elements.provinsiSelect).select2(Object.assign({}, select2Options, { placeholder: "Semua provinsi" }));
      $(elements.kabupatenSelect).select2(Object.assign({}, select2Options, { placeholder: "Semua kabupaten/kota" }));
      $(elements.skbSelect).select2(Object.assign({}, select2Options, { placeholder: "Semua metode SKB" }));
      elements.instansiSelect.style.display = "none";
      elements.kelompokSelect.style.display = "none";
      elements.kualifikasiSelect.style.display = "none";
      elements.provinsiSelect.style.display = "none";
      elements.kabupatenSelect.style.display = "none";
      elements.skbSelect.style.display = "none";
    }
    bindEvents();
    render();

    if (state.detailId) {
      openDetail(state.detailId);
    }
  }

  boot();
})();

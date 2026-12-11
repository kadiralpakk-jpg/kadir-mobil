/* KADİR MOBİL - ANA UYGULAMA */
"use strict";

const content = document.getElementById("content");
const STORAGE_KEY = "kadir_finans";

let transactions = loadTransactions();
let pendingBankTransactions = [];
let activeFinanceMonth = getCurrentMonth();

if (typeof pdfjsLib !== "undefined") {
    pdfjsLib.GlobalWorkerOptions.workerSrc =
        "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
}

/* VERİ YÖNETİMİ */

function loadTransactions() {
    try {
        const saved = JSON.parse(
            localStorage.getItem(STORAGE_KEY) || "[]"
        );

        return Array.isArray(saved)
            ? saved.map(normalizeOldTransaction)
            : [];

    } catch (error) {
        console.error(error);
        return [];
    }
}

function normalizeOldTransaction(item) {
    const amount = Number(item.amount);

    return {
        id: item.id || makeId(),
        type: ["Gelir", "Gider"].includes(item.type)
            ? item.type
            : "Kontrol Et",
        amount: Number.isFinite(amount)
            ? Math.abs(amount)
            : 0,
        description: String(item.description || ""),
        date: normalizeDate(item.date) || getTodayISO()
    };
}

function makeId() {
    return Date.now().toString(36) +
        Math.random().toString(36).slice(2, 8);
}

function saveData() {
    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(transactions)
        );
    } catch (error) {
        alert("Veriler kaydedilemedi.");
        console.error(error);
    }
}

function getTodayISO() {
    const d = new Date();

    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function getCurrentMonth() {
    return getTodayISO().slice(0, 7);
}

function normalizeDate(value) {
    if (!value) return "";

    const s = String(value).trim();

    let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);

    if (m) {
        return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
    }

    m = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})/);

    if (m) {
        return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
    }

    m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})-(\d{2}):(\d{2}):(\d{2})$/);

    if (m) {
        return `${m[3]}-${m[2]}-${m[1]}`;
    }

    const d = new Date(s);

    if (!Number.isNaN(d.getTime())) {
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    }

    return "";
}

function formatMoney(value) {
    return `${Number(value || 0).toLocaleString("tr-TR", {
        maximumFractionDigits: 2
    })} TL`;
}

function formatDate(value) {
    const normalized = normalizeDate(value);

    if (!normalized) return String(value || "");

    const [y, m, d] = normalized.split("-");

    return `${d}.${m}.${y}`;
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

/* ANA SAYFA */

function goHome() {
    content.innerHTML = `
        <h2>KADİR MOBİL</h2>
        <p>Başlamak için yukarıdan bir modül seç.</p>
        <p class="muted">
            Finans kayıtların bu cihazda saklanmaya devam eder.
        </p>
    `;

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

function openModule(module) {

    if (module === "Finans") {
        return showFinance();
    }

    if (module === "Hesaplama") {
        return showCalculator();
    }

    if (module === "Tarım") {
    return kmAgShow();
    }

    if (module === "Eğitim") {
        return showSimpleModule("Eğitim", "📚");
    }

    if (module === "Drone") {
        return showSimpleModule("Drone", "🚁");
    }

    if (module === "Günlük Yaşam") {
        return showSimpleModule("Günlük Yaşam", "🏠");
    }
}

/* DİĞER MODÜLLER */

function showSimpleModule(title, icon) {

    content.innerHTML = `
        <h2>${icon} ${title}</h2>

        <div class="form-card">

            <input id="noteTitle"
                placeholder="Başlık">

            <textarea id="noteText"
                placeholder="Notunu yaz..."></textarea>

            <button class="primary-button"
                onclick="saveModuleNote('${title}')">
                Notu Kaydet
            </button>

        </div>

        <h3>Kaydedilen notlar</h3>

        <div id="moduleNotes"></div>
    `;

    renderModuleNotes(title);
}

function getModuleNotes() {
    try {
        return JSON.parse(
            localStorage.getItem("kadir_module_notes") || "{}"
        );
    } catch {
        return {};
    }
}

function saveModuleNote(module) {

    const title = document.getElementById("noteTitle").value.trim();

    const text = document.getElementById("noteText").value.trim();

    if (!title && !text) {
        return alert("Lütfen başlık veya not gir.");
    }

    const all = getModuleNotes();

    all[module] = all[module] || [];

    all[module].unshift({
        id: makeId(),
        title,
        text,
        date: getTodayISO()
    });

    localStorage.setItem(
        "kadir_module_notes",
        JSON.stringify(all)
    );

    document.getElementById("noteTitle").value = "";
    document.getElementById("noteText").value = "";

    renderModuleNotes(module);
}

function renderModuleNotes(module) {

    const target = document.getElementById("moduleNotes");

    if (!target) return;

    const notes = getModuleNotes()[module] || [];

    target.innerHTML = notes.length
        ? notes.map(note => `
            <article class="list-card">

                <b>${escapeHTML(note.title || "Not")}</b>

                <p>${escapeHTML(note.text)}</p>

                <small>${formatDate(note.date)}</small>

                <button class="small-button"
                    onclick="deleteModuleNote('${module}', '${note.id}')">
                    Sil
                </button>

            </article>
        `).join("")
        : `<div class="empty-state">Henüz not eklenmedi.</div>`;
}

function deleteModuleNote(module, id) {

    if (!confirm("Bu not silinsin mi?")) return;

    const all = getModuleNotes();

    all[module] = (all[module] || []).filter(
        note => note.id !== id
    );

    localStorage.setItem(
        "kadir_module_notes",
        JSON.stringify(all)
    );

    renderModuleNotes(module);
}

/* FİNANS YÖNETİMİ */

/* YILLIK FİNANS ÖZETİ */

function showYearlySummary(year = new Date().getFullYear()) {

    year = Number(year);

    const yearlyTransactions = transactions.filter(
        item => item.date.startsWith(String(year))
    );

    const totalIncome = yearlyTransactions
        .filter(x => x.type === "Gelir")
        .reduce((sum, x) => sum + Number(x.amount), 0);

    const totalExpense = yearlyTransactions
        .filter(x => x.type === "Gider")
        .reduce((sum, x) => sum + Number(x.amount), 0);

    const monthlyData = Array.from({ length: 12 }, (_, i) => {

        const month = String(i + 1).padStart(2, "0");

        const records = yearlyTransactions.filter(
            x => x.date.slice(5, 7) === month
        );

        const income = records
            .filter(x => x.type === "Gelir")
            .reduce((sum, x) => sum + Number(x.amount), 0);

        const expense = records
            .filter(x => x.type === "Gider")
            .reduce((sum, x) => sum + Number(x.amount), 0);

        return {
            month,
            income,
            expense,
            balance: income - expense
        };

    });

    const highestExpense = monthlyData.reduce(
        (best, current) =>
            current.expense > best.expense ? current : best,
        monthlyData[0]
    );

    content.innerHTML = `

        <h2>📊 Yıllık Finans Özeti</h2>

        <div class="form-card">

            <label>Yıl Seçimi</label>

            <select onchange="showYearlySummary(this.value)">

                ${[...new Set([
                    new Date().getFullYear(),
                    ...transactions.map(x => Number(x.date.slice(0, 4)))
                ])].sort((a,b) => b-a).map(y => `
                    <option value="${y}" ${y === year ? "selected" : ""}>
                        ${y}
                    </option>
                `).join("")}

            </select>

        </div>

        <div class="stats-grid">

            <div class="stat-card">
                <h3>Yıllık Gelir</h3>
                <strong class="positive">
                    ${formatMoney(totalIncome)}
                </strong>
            </div>

            <div class="stat-card">
                <h3>Yıllık Gider</h3>
                <strong class="negative">
                    ${formatMoney(totalExpense)}
                </strong>
            </div>

            <div class="stat-card">
                <h3>Yıllık Kalan</h3>
                <strong>
                    ${formatMoney(totalIncome-totalExpense)}
                </strong>
            </div>

        </div>

        <div class="form-card">

            <h3>🏆 En Yüksek Gider Ayı</h3>

            <strong>
                ${highestExpense.month}/${year}
            </strong>

            <p>${formatMoney(highestExpense.expense)}</p>

        </div>

        <h3>Ay Ay Finansal Durum</h3>

        ${monthlyData.map(m => `

            <article class="list-card">

                <h3>${m.month}/${year}</h3>

                <p class="positive">
                    Gelir: ${formatMoney(m.income)}
                </p>

                <p class="negative">
                    Gider: ${formatMoney(m.expense)}
                </p>

                <strong>
                    Kalan: ${formatMoney(m.balance)}
                </strong>

                <button class="small-button"
                    onclick="showFinance('${year}-${m.month}')">
                    Bu Ayı Görüntüle
                </button>

            </article>

        `).join("")}

        <button class="secondary-button"
            onclick="showFinance()">
            Finans Ekranına Dön
        </button>

    `;
}
function showFinance(month = activeFinanceMonth) {

    activeFinanceMonth = month || getCurrentMonth();

    const months = [...new Set([
        getCurrentMonth(),
        ...transactions.map(x => x.date.slice(0, 7))
    ])]
        .filter(Boolean)
        .sort()
        .reverse();

    if (!months.includes(activeFinanceMonth)) {
        months.unshift(activeFinanceMonth);
    }

    const filtered = transactions.filter(
        x => x.date.slice(0, 7) === activeFinanceMonth
    );

    const income = filtered
        .filter(x => x.type === "Gelir")
        .reduce((sum, x) => sum + x.amount, 0);

    const expense = filtered
        .filter(x => x.type === "Gider")
        .reduce((sum, x) => sum + x.amount, 0);

    const reviewCount = filtered.filter(
        x => x.type === "Kontrol Et"
    ).length;

    content.innerHTML = `

        <h2>💰 Finans Yönetimi</h2>

   <button class="primary-button"
    onclick="showYearlySummary()">
    📊 YILLIK FİNANS ÖZETİ
</button>     <div class="form-card">

            <label>📅 Ay seç</label>

            <select onchange="showFinance(this.value)">

                ${months.map(m => `
                    <option value="${m}"
                    ${m === activeFinanceMonth ? "selected" : ""}>
                        ${m.slice(5, 7)}/${m.slice(0, 4)}
                    </option>
                `).join("")}

            </select>

        </div>

        <div class="stats-grid">

            <div class="stat-card">
                <h3>Toplam Gelir</h3>
                <strong class="positive">
                    ${formatMoney(income)}
                </strong>
            </div>

            <div class="stat-card">
                <h3>Toplam Gider</h3>
                <strong class="negative">
                    ${formatMoney(expense)}
                </strong>
            </div>

            <div class="stat-card">
                <h3>Kalan Para</h3>
                <strong>
                    ${formatMoney(income - expense)}
                </strong>
            </div>

        </div>

        ${reviewCount ? `
            <p class="badge">
                Kontrol bekleyen işlem: ${reviewCount}
            </p>
        ` : ""}

        <h3>Yeni İşlem Ekle</h3>

        <div class="form-card">

            <select id="type">
                <option value="Gelir">Gelir</option>
                <option value="Gider">Gider</option>
            </select>

            <input id="amount"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="Tutar (TL)">

            <input id="description"
                maxlength="180"
                placeholder="Açıklama">

            <input id="transactionDate"
                type="date"
                value="${getTodayISO()}">

            <button class="primary-button"
                onclick="addTransaction()">
                İşlemi Kaydet
            </button>

        </div>

        <h3>📄 Banka Ekstresi Yükle</h3>

        <div class="form-card">

            <p class="muted">
                İş Bankası PDF ekstresini seç.
                İşlemler onayından sonra kaydedilir.
            </p>

            <input type="file"
                id="pdfFile"
                accept=".pdf,application/pdf">

            <button class="primary-button"
                onclick="readBankPDF()">
                PDF EKSTRESİNİ OKU
            </button>

            <div id="pdfResult"></div>

        </div>

        <div class="row-between">
            <h3>Hareketler</h3>
            <span class="badge">${filtered.length} kayıt</span>
        </div>

        <div id="history">

            ${filtered.length ? filtered
                .slice()
                .sort((a, b) => b.date.localeCompare(a.date))
                .map(item => `

                <article class="list-card">

                    <div class="row-between">

                        <b>${escapeHTML(item.description)}</b>

                        <span class="badge">
                            ${escapeHTML(item.type)}
                        </span>

                    </div>

                    <strong class="${
                        item.type === "Gelir"
                            ? "positive"
                            : item.type === "Gider"
                                ? "negative"
                                : ""
                    }">
                        ${formatMoney(item.amount)}
                    </strong>

                    <p>${formatDate(item.date)}</p>

                    <button class="small-button"
                        onclick="editTransaction('${item.id}')">
                        Düzenle
                    </button>

                    <button class="small-button"
                        onclick="deleteTransaction('${item.id}')">
                        Sil
                    </button>

                </article>

            `).join("") : `
                <div class="empty-state">
                    Bu ay için kayıt bulunmuyor.
                </div>
            `}

        </div>

        <h3>Veri Yedekleme</h3>

        <button class="secondary-button"
            onclick="exportFinanceData()">
            Finans Verilerini Yedekle
        </button>

        <button class="secondary-button"
            onclick="document.getElementById('backupFile').click()">
            Yedekten Geri Yükle
        </button>

        <input id="backupFile"
            type="file"
            accept=".json,application/json"
            hidden
            onchange="importFinanceData(event)">

    `;
}

/* MANUEL İŞLEM EKLEME */

function addTransaction() {

    const type = document.getElementById("type").value;

    const amount = Number(
        document.getElementById("amount").value
    );

    const description = document.getElementById("description")
        .value.trim();

    const date = normalizeDate(
        document.getElementById("transactionDate").value
    );

    if (
        !Number.isFinite(amount) ||
        amount <= 0 ||
        !description ||
        !date
    ) {
        alert("Geçerli tutar, açıklama ve tarih gir.");
        return;
    }

    transactions.push({
        id: makeId(),
        type,
        amount,
        description,
        date
    });

    saveData();

    showFinance(date.slice(0, 7));
}

/* İŞLEM DÜZENLEME */

function editTransaction(id) {

    const item = transactions.find(x => x.id === id);

    if (!item) return;

    const type = prompt(
        "Tür: Gelir veya Gider",
        item.type
    );

    if (type === null) return;

    if (!["Gelir", "Gider", "Kontrol Et"].includes(type.trim())) {
        alert("Geçersiz işlem türü.");
        return;
    }

    const amountText = prompt(
        "Tutar (TL)",
        String(item.amount)
    );

    if (amountText === null) return;

    const amount = Number(amountText.replace(",", "."));

    if (!Number.isFinite(amount) || amount <= 0) {
        alert("Geçersiz tutar.");
        return;
    }

    const description = prompt(
        "Açıklama",
        item.description
    );

    if (description === null || !description.trim()) return;

    item.type = type.trim();
    item.amount = amount;
    item.description = description.trim();

    saveData();

    showFinance(activeFinanceMonth);
}

/* İŞLEM SİLME */

function deleteTransaction(id) {

    if (!confirm("Bu işlemi silmek istiyor musun?")) {
        return;
    }

    transactions = transactions.filter(
        x => x.id !== id
    );

    saveData();

    showFinance(activeFinanceMonth);
}

/* YEDEKLEME */

function exportFinanceData() {

    const blob = new Blob(
        [JSON.stringify(transactions, null, 2)],
        { type: "application/json" }
    );

    downloadBlob(
        blob,
        `kadir-finans-yedek-${getTodayISO()}.json`
    );
}

function importFinanceData(event) {

    const file = event.target.files &&
        event.target.files[0];

    if (!file) return;

    const reader = new FileReader();

    reader.onload = () => {

        try {

            const data = JSON.parse(reader.result);

            if (!Array.isArray(data)) {
                throw new Error("Yedek dosyası geçersiz.");
            }

            if (!confirm(
                `${data.length} kayıt yüklenecek. Mevcut kayıtların yerine geçsin mi?`
            )) {
                return;
            }

            transactions = data.map(normalizeOldTransaction);

            saveData();

            showFinance();

            alert("Yedek başarıyla yüklendi.");

        } catch (error) {

            alert("Yedek okunamadı: " + error.message);

        }
    };

    reader.readAsText(file);

    event.target.value = "";
}

function downloadBlob(blob, filename) {

    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");

    a.href = url;
    a.download = filename;

    a.click();

    URL.revokeObjectURL(url);
}

/* BANKA PDF OKUMA */

async function readBankPDF() {

    const fileInput = document.getElementById("pdfFile");

    const result = document.getElementById("pdfResult");

    if (
        !fileInput ||
        !fileInput.files ||
        !fileInput.files.length
    ) {
        alert("Önce banka PDF dosyasını seç.");
        return;
    }

    if (typeof pdfjsLib === "undefined") {
        alert("PDF okuma motoru yüklenemedi. İnternet bağlantısını kontrol et.");
        return;
    }

    const file = fileInput.files[0];

    if (
        file.type !== "application/pdf" &&
        !file.name.toLowerCase().endsWith(".pdf")
    ) {
        alert("Lütfen PDF dosyası seç.");
        return;
    }

    result.innerHTML = `<p>PDF okunuyor...</p>`;

    try {

        const pdf = await pdfjsLib.getDocument({
            data: await file.arrayBuffer()
        }).promise;

        let fullText = "";

        for (
            let pageNo = 1;
            pageNo <= pdf.numPages;
            pageNo++
        ) {

            const page = await pdf.getPage(pageNo);

            const textContent = await page.getTextContent();

            const rows = new Map();

            textContent.items.forEach(item => {

                if (!item.str || !item.str.trim()) return;

                const y = Math.round(item.transform[5]);

                if (!rows.has(y)) {
                    rows.set(y, []);
                }

                rows.get(y).push({
                    x: item.transform[4],
                    text: item.str
                });

            });

            [...rows.keys()]
                .sort((a, b) => b - a)
                .forEach(y => {

                    const line = rows.get(y)
                        .sort((a, b) => a.x - b.x)
                        .map(x => x.text)
                        .join(" ");

                    fullText += line + "\n";

                });
        }

        pendingBankTransactions = parseBankText(fullText);

        if (!pendingBankTransactions.length) {

            result.innerHTML = `
                <div class="empty-state">
                    PDF okundu ancak işlem satırları bulunamadı.
                    PDF düzeni farklı olabilir veya dosya taranmış görüntü olabilir.
                </div>
            `;

            return;
        }

        showBankPreview();

    } catch (error) {

        console.error(error);

        result.innerHTML = `
            <p class="negative">
                PDF okunamadı: ${escapeHTML(error.message)}
            </p>
        `;
    }
}

/* BANKA İŞLEMLERİNİ SINIFLANDIRMA */

function parseBankText(fullText) {

    const dateRegex =
        /\b(\d{2})\/(\d{2})\/(\d{4})[- ](\d{2}):(\d{2}):(\d{2})\b/g;

    const matches = [...fullText.matchAll(dateRegex)];

    const parsed = [];

    for (let i = 0; i < matches.length; i++) {

        const match = matches[i];

        const start = match.index;

        const end = i + 1 < matches.length
            ? matches[i + 1].index
            : fullText.length;

        const block = fullText.slice(start, end).trim();

        const afterDate = block.slice(match[0].length);

        const amounts = [
            ...afterDate.matchAll(
                /-?\d{1,3}(?:\.\d{3})*,\d{2}|-?\d+,\d{2}/g
            )
        ];

        if (!amounts.length) continue;

        const amountText = amounts[0][0];

        const amount = Math.abs(
            parseTurkishAmount(amountText)
        );

        if (!Number.isFinite(amount) || amount <= 0) {
            continue;
        }

        const description = block
            .replace(/\s+/g, " ")
            .trim();

        const lower = description
            .toLocaleLowerCase("tr-TR");

        let type = "Kontrol Et";

        const isIncome =
            /(maaş|promosyon|prim\s*iade|sigorta primi iade|iade|hesaba gelen|eft gelen|havale gelen)/i
                .test(lower);

        const isExpense =
            /(kredi ödemesi|taksit|fatura|kira|aidat|alışveriş|kart borcu|eft gönder|havale gönder|ödeme)/i
                .test(lower);

        if (isIncome) {

            type = "Gelir";

        } else if (isExpense) {

            type = "Gider";

        }

        parsed.push({

            id: makeId(),

            date: `${match[3]}-${match[2]}-${match[1]}`,

            amount,

            amountText,

            description,

            type,

            selected: true

        });
    }

    const seen = new Set();

    return parsed.filter(item => {

        const key =
            `${item.date}|${item.amount}|${item.description}`;

        if (seen.has(key)) return false;

        seen.add(key);

        return true;
    });
}

function parseTurkishAmount(value) {

    return Number(
        String(value)
            .replace(/\./g, "")
            .replace(",", ".")
            .replace(/[^\d.-]/g, "")
    );
}

/* PDF ÖN İZLEME */

function showBankPreview() {

    const result = document.getElementById("pdfResult");

    if (!result) return;

    result.innerHTML = `

        <h3>📋 Aktarılacak İşlemler</h3>

        <p>
            Bulunan işlem:
            ${pendingBankTransactions.length}
        </p>

        ${pendingBankTransactions.map((item, i) => `

            <article class="list-card">

                <b>${formatDate(item.date)}</b>

                <p>${escapeHTML(item.description)}</p>

                <strong>
                    ${formatMoney(item.amount)}
                </strong>

                <select id="bankType${i}">

                    <option value="Gelir"
                    ${item.type === "Gelir" ? "selected" : ""}>
                        Gelir
                    </option>

                    <option value="Gider"
                    ${item.type === "Gider" ? "selected" : ""}>
                        Gider
                    </option>

                    <option value="Kontrol Et"
                    ${item.type === "Kontrol Et" ? "selected" : ""}>
                        Kontrol Et
                    </option>

                </select>

                <label class="checkbox-row">

                    <input type="checkbox"
                        id="bankSelect${i}"
                        checked>

                    Aktarılsın

                </label>

            </article>

        `).join("")}

        <button class="primary-button"
            onclick="importBankTransactions()">

            SEÇİLEN İŞLEMLERİ AKTAR

        </button>

    `;
}

/* BANKA İŞLEMLERİNİ AKTARMA */

function importBankTransactions() {
    let count = 0;
    let unchecked = 0;
    let control = 0;
    let duplicate = 0;
    let invalid = 0;

    pendingBankTransactions.forEach((item, i) => {
        const checkbox = document.getElementById("bankSelect" + i);
        const typeSelect = document.getElementById("bankType" + i);

        if (!checkbox || !checkbox.checked) {
            unchecked++;
            return;
        }

        if (!typeSelect) {
            invalid++;
            return;
        }

        const type = typeSelect.value;

        if (type === "Kontrol Et") {
            control++;
            return;
        }

        const amount = Number(item.amount);
        const date = normalizeDate(item.date);

        if (!Number.isFinite(amount) || amount <= 0 || !date) {
            invalid++;
            return;
        }

        const isDuplicate = transactions.some(existing =>
            existing.date === date &&
            Math.abs(Number(existing.amount) - amount) < 0.001 &&
            existing.description === item.description
        );

        if (isDuplicate) {
            duplicate++;
            return;
        }

        transactions.push({
            id: makeId(),
            type: type,
            amount: amount,
            description: item.description,
            date: date
        });

        count++;
    });

    saveData();
    showFinance(activeFinanceMonth);

    alert(
        "Aktarılan: " + count +
        "\nİşaretlenmeyen: " + unchecked +
        "\nKontrol Et: " + control +
        "\nTekrar kayıt: " + duplicate +
        "\nHatalı kayıt: " + invalid
    );
}
/* HESAPLAMA ARAÇLARI */

function showCalculator() {

    content.innerHTML = `

        <h2>🧮 Hesaplama Araçları</h2>

        <div class="form-card">

            <h3>Yüzde Hesaplama</h3>

            <input id="percentBase"
                type="number"
                placeholder="Ana tutar">

            <input id="percentRate"
                type="number"
                placeholder="Yüzde (%)">

            <button class="primary-button"
                onclick="calculatePercent()">

                Hesapla

            </button>

            <p id="percentResult"></p>

        </div>

        <div class="form-card">

            <h3>Kredi Taksit Tahmini</h3>

            <input id="loanPrincipal"
                type="number"
                placeholder="Kredi tutarı (TL)">

            <input id="loanRate"
                type="number"
                step="0.01"
                placeholder="Aylık faiz oranı (%)">

            <input id="loanTerm"
                type="number"
                placeholder="Vade (ay)">

            <button class="primary-button"
                onclick="calculateLoan()">

                Taksiti Hesapla

            </button>

            <p id="loanResult"></p>

            <small class="muted">
                Bu yaklaşık hesaplamadır. Banka masrafı,
                vergi ve sigortaları içermez.
            </small>

        </div>

    `;
}

function calculatePercent() {

    const base = Number(
        document.getElementById("percentBase").value
    );

    const rate = Number(
        document.getElementById("percentRate").value
    );

    if (!Number.isFinite(base) || !Number.isFinite(rate)) {
        return alert("İki alanı da doldur.");
    }

    document.getElementById("percentResult").textContent =
        formatMoney(base * rate / 100);
}

function calculateLoan() {

    const principal = Number(
        document.getElementById("loanPrincipal").value
    );

    const rate = Number(
        document.getElementById("loanRate").value
    ) / 100;

    const term = Number(
        document.getElementById("loanTerm").value
    );

    if (
        principal <= 0 ||
        term <= 0 ||
        rate < 0 ||
        !Number.isFinite(principal + rate + term)
    ) {
        return alert("Kredi bilgilerini kontrol et.");
    }

    const payment = rate === 0
        ? principal / term
        : principal * rate /
          (1 - Math.pow(1 + rate, -term));

    document.getElementById("loanResult").textContent =
        `Tahmini aylık taksit: ${formatMoney(payment)}`;
}

/* UYGULAMA BAŞLANGICI */

goHome();

/* ==========================================
   KADİR MOBİL - GELİŞMİŞ FİNANS MODÜLÜ
   ========================================== */

const KM_CATEGORIES = {
    Gelir: [
        "Maaş",
        "Promosyon",
        "Ek Gelir",
        "Kira Geliri",
        "Diğer Gelir"
    ],

    Gider: [
        "Konut",
        "Birevim",
        "Kredi",
        "TOKİ",
        "BES",
        "Hayat Sigortası",
        "Elektrik",
        "Su",
        "Doğalgaz",
        "İnternet",
        "Telefon",
        "Market",
        "Ulaşım",
        "Yakıt",
        "Araç",
        "Aile",
        "Çocuk",
        "Sağlık",
        "Giyim",
        "Eğlence",
        "Diğer Gider"
    ],

    Birikim: [
        "BES",
        "Altın",
        "Gümüş",
        "Yatırım Fonu",
        "Mevduat",
        "Diğer Birikim"
    ]
};

const KM_FIXED_KEY = "kadir_sabit_giderler";
const KM_BUDGET_KEY = "kadir_butce_hedefleri";

let kmActiveTab = "genel";

function kmRead(key, fallback) {
    try {
        return JSON.parse(localStorage.getItem(key) || "null") || fallback;
    } catch {
        return fallback;
    }
}

function kmWrite(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
}

function kmMoney(value) {
    return Number(value || 0).toLocaleString("tr-TR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }) + " TL";
}

function kmMonth() {
    return getCurrentMonth();
}

function kmCategory(description, type) {
    const text = String(description || "")
        .toLocaleLowerCase("tr-TR");

    if (type === "Gelir") {
        if (text.includes("maaş")) return "Maaş";
        if (text.includes("promosyon")) return "Promosyon";
        if (text.includes("iade")) return "Ek Gelir";
        return "Diğer Gelir";
    }

    if (type === "Birikim") {
        if (text.includes("bes")) return "BES";
        if (text.includes("altın")) return "Altın";
        if (text.includes("gümüş")) return "Gümüş";
        return "Diğer Birikim";
    }

    if (text.includes("birevim")) return "Birevim";
    if (text.includes("bes") || text.includes("emeklilik")) return "BES";
    if (text.includes("sigorta")) return "Hayat Sigortası";
    if (text.includes("toki")) return "TOKİ";
    if (text.includes("kredi")) return "Kredi";
    if (text.includes("elektrik")) return "Elektrik";
    if (text.includes("su fatur")) return "Su";
    if (text.includes("doğalgaz")) return "Doğalgaz";
    if (text.includes("internet")) return "İnternet";
    if (text.includes("telefon")) return "Telefon";
    if (text.includes("market")) return "Market";
    if (text.includes("yakıt") || text.includes("akaryakıt"))
        return "Yakıt";

    return "Diğer Gider";
}
function kmIsPaid(item) {
    return item.status !== "Bekliyor";
}

/* FİNANS ANA EKRANI */

function kmShowFinance(tab = "genel") {
    kmActiveTab = tab;

    const month = activeFinanceMonth || kmMonth();

    const current = transactions.filter(x =>
        String(x.date || "").slice(0, 7) === month
    );

    const paid = current.filter(kmIsPaid);

    const income = paid
        .filter(x => x.type === "Gelir")
        .reduce((s, x) => s + Number(x.amount), 0);

    const expense = paid
        .filter(x => x.type === "Gider")
        .reduce((s, x) => s + Number(x.amount), 0);

    const savings = paid
        .filter(x => x.type === "Birikim")
        .reduce((s, x) => s + Number(x.amount), 0);

    const pending = current
        .filter(x => x.status === "Bekliyor")
        .reduce((s, x) => s + Number(x.amount), 0);

    content.innerHTML = `
        <h2>💰 Finans Yönetim Merkezi</h2>

        <div class="form-card">
            <label>Raporlanacak ay</label>
            <input type="month" id="kmMonth"
                value="${month}"
                onchange="kmChangeMonth(this.value)">
        </div>

        <div class="stats-grid">
            <div class="stat-card">
                <h3>Gelir</h3>
                <strong class="positive">${kmMoney(income)}</strong>
            </div>

            <div class="stat-card">
                <h3>Gider</h3>
                <strong class="negative">${kmMoney(expense)}</strong>
            </div>

            <div class="stat-card">
                <h3>Birikim</h3>
                <strong>${kmMoney(savings)}</strong>
            </div>

            <div class="stat-card">
                <h3>Kullanılabilir</h3>
                <strong>${kmMoney(income - expense - savings)}</strong>
            </div>

            <div class="stat-card">
                <h3>Ödenmemiş</h3>
                <strong class="negative">${kmMoney(pending)}</strong>
            </div>
        </div>

        <div class="form-card">
            <div class="km-tabs">
                <button onclick="kmShowFinance('genel')">Genel Bakış</button>
                <button onclick="kmShowFinance('hareket')">Gelir-Gider</button>
                <button onclick="kmShowFinance('sabit')">Sabit Ödemeler</button>
                <button onclick="kmShowFinance('butce')">Bütçe</button>
                <button onclick="kmShowFinance('rapor')">Raporlar</button>
            </div>
        </div>

        <div id="kmFinanceContent"></div>
    `;

    if (tab === "genel") kmOverview();
    if (tab === "hareket") kmMovements();
    if (tab === "sabit") kmFixedPayments();
    if (tab === "butce") kmBudget();
    if (tab === "rapor") kmReports();
}

function kmChangeMonth(value) {
    if (!value) return;
    activeFinanceMonth = value;
    kmShowFinance(kmActiveTab);
}

/* GENEL BAKIŞ */

function kmOverview() {
    const target = document.getElementById("kmFinanceContent");
    if (!target) return;

    const month = activeFinanceMonth || kmMonth();

    const list = transactions.filter(x =>
        String(x.date || "").slice(0, 7) === month &&
        kmIsPaid(x)
    );

    const categories = {};

    list.forEach(x => {
        const category = x.category ||
            kmCategory(x.description, x.type);

        const key = `${x.type} - ${category}`;

        categories[key] = (categories[key] || 0) +
            Number(x.amount);
    });

    target.innerHTML = `
        <h3>📊 Bu Ayın Kategori Dağılımı</h3>

        ${Object.entries(categories).length
            ? Object.entries(categories).map(([name, amount]) => `
                <div class="list-card">
                    <b>${escapeHTML(name)}</b>
                    <strong>${kmMoney(amount)}</strong>
                </div>
            `).join("")
            : `<p>Henüz işlem bulunmuyor.</p>`
        }

        <h3>➕ Yeni Finans İşlemi</h3>

        <div class="form-card">
            <select id="kmType" onchange="kmUpdateCategories()">
                <option value="Gelir">Gelir</option>
                <option value="Gider">Gider</option>
                <option value="Birikim">Birikim</option>
            </select>

            <select id="kmCategory"></select>

            <input id="kmAmount" type="number"
                min="0.01" step="0.01"
                placeholder="Tutar (TL)">

            <input id="kmDescription"
                placeholder="Açıklama">

            <input id="kmDate" type="date"
                value="${getTodayISO()}">

            <button class="primary-button"
                onclick="kmAddTransaction()">
                Kaydet
            </button>
        </div>
    `;

    kmUpdateCategories();
}

/* KATEGORİLERİ GÜNCELLE */

function kmUpdateCategories() {
    const type = document.getElementById("kmType");
    const category = document.getElementById("kmCategory");

    if (!type || !category) return;

    category.innerHTML = KM_CATEGORIES[type.value]
        .map(x => `<option value="${x}">${x}</option>`)
        .join("");
}

/* YENİ İŞLEM EKLE */

function kmAddTransaction() {
    const type = document.getElementById("kmType").value;
    const category = document.getElementById("kmCategory").value;
    const amount = Number(document.getElementById("kmAmount").value);
    const description = document.getElementById("kmDescription").value.trim();
    const date = document.getElementById("kmDate").value;

    if (!amount || amount <= 0 || !description || !date) {
        alert("Tutar, açıklama ve tarih girmen gerekiyor.");
        return;
    }

    transactions.push({
        id: makeId(),
        type,
        category,
        amount,
        description,
        date,
        status: "Ödendi"
    });

    saveData();
    kmShowFinance("genel");
    alert("İşlem kaydedildi.");
}

/* GELİR GİDER HAREKETLERİ */

function kmMovements() {
const target = document.getElementById("kmFinanceContent");
if (!target) return;

const month = activeFinanceMonth || kmMonth();

const list = transactions.filter(x =>
    String(x.date || "").slice(0, 7) === month
);

target.innerHTML = `
    <h3>📋 Finans Hareketleri</h3>

    <div class="form-card">
        <h3>📄 İş Bankası PDF Ekstresi</h3>
        <p>Ekstreni seç, işlemleri oku ve onaylayarak finans kayıtlarına aktar.</p>

        <input type="file" id="kmPdfFile" accept=".pdf,application/pdf">

        <button class="primary-button" onclick="kmReadPDF()">
            PDF EKSTRESİNİ OKU
        </button>

        <div id="kmPdfResult"></div>
    </div>

    <h3>Hareketler (${list.length} kayıt)</h3>

    ${list.length ? list.slice().reverse().map(x => `
        <article class="list-card">
            <b>${escapeHTML(x.description)}</b>
            <p>${escapeHTML(x.category || "Kategorisiz")}</p>
            <strong>${kmMoney(x.amount)}</strong>
            <p>${formatDate(x.date)}</p>
            <p>${escapeHTML(x.type)} / ${escapeHTML(x.status || "Ödendi")}</p>

            <button class="small-button"
                onclick="kmDeleteTransaction('${x.id}')">
                Sil
            </button>
        </article>
    `).join("") : `<p>Bu ay kayıt yok.</p>`}
`;

}

function kmDeleteTransaction(id) {
if (!confirm("Bu işlemi silmek istiyor musun?")) return;

transactions = transactions.filter(x => x.id !== id);
saveData();
kmShowFinance("hareket");

}

/* SABİT ÖDEMELER */

function kmGetFixed() {
    return kmRead(KM_FIXED_KEY, []);
}

function kmFixedPayments() {
    const target = document.getElementById("kmFinanceContent");
    if (!target) return;

    const fixed = kmGetFixed();

    target.innerHTML = `
        <h3>🔁 Sabit Ödemeler</h3>

        <p>Her ay tekrarlanan ödemelerini buraya kaydet.</p>

        <div class="form-card">
            <input id="kmFixedName"
                placeholder="Ödeme adı (Örn: Birevim)">

            <select id="kmFixedCategory">
                ${KM_CATEGORIES.Gider.map(x =>
                    `<option value="${x}">${x}</option>`
                ).join("")}
            </select>

            <input id="kmFixedAmount"
                type="number" min="0.01"
                placeholder="Aylık tutar">

            <button class="primary-button"
                onclick="kmAddFixed()">
                Sabit Ödeme Ekle
            </button>
        </div>

        <button class="primary-button"
            onclick="kmGenerateFixed()">
            Bu Ayın Ödemelerini Oluştur
        </button>

        <h3>Kayıtlı Sabit Ödemeler</h3>

        ${fixed.length ? fixed.map(x => `
            <article class="list-card">
                <b>${escapeHTML(x.name)}</b>
                <p>${escapeHTML(x.category)}</p>
                <strong>${kmMoney(x.amount)}</strong>
                <button class="small-button"
                    onclick="kmDeleteFixed('${x.id}')">
                    Sil
                </button>
            </article>
        `).join("") : `<p>Henüz sabit ödeme eklenmedi.</p>`}
    `;
}

function kmAddFixed() {
    const name = document.getElementById("kmFixedName").value.trim();
    const category = document.getElementById("kmFixedCategory").value;
    const amount = Number(document.getElementById("kmFixedAmount").value);

    if (!name || !amount || amount <= 0) {
        alert("Ödeme adı ve tutarı gir.");
        return;
    }

    const fixed = kmGetFixed();

    fixed.push({
        id: makeId(),
        name,
        category,
        amount
    });

    kmWrite(KM_FIXED_KEY, fixed);
    kmFixedPayments();
}

function kmDeleteFixed(id) {
    if (!confirm("Sabit ödeme silinsin mi?")) return;

    kmWrite(KM_FIXED_KEY,
        kmGetFixed().filter(x => x.id !== id)
    );

    kmFixedPayments();
}

function kmGenerateFixed() {
    const month = activeFinanceMonth || kmMonth();
    const fixed = kmGetFixed();

    let count = 0;

    fixed.forEach(x => {
        const duplicate = transactions.some(t =>
            t.fixedId === x.id &&
            t.date.slice(0, 7) === month
        );

        if (duplicate) return;

        transactions.push({
            id: makeId(),
            fixedId: x.id,
            type: "Gider",
            category: x.category,
            amount: Number(x.amount),
            description: x.name,
            date: month + "-01",
            status: "Bekliyor"
        });

        count++;
    });

    saveData();
    kmShowFinance("sabit");

    alert(count + " sabit ödeme oluşturuldu.");
}

/* BÜTÇE YÖNETİMİ */

function kmGetBudgets() {
    return kmRead(KM_BUDGET_KEY, {});
}

function kmBudget() {
    const target = document.getElementById("kmFinanceContent");
    if (!target) return;

    const month = activeFinanceMonth || kmMonth();
    const budgets = kmGetBudgets();

    const list = transactions.filter(x =>
        x.date.slice(0, 7) === month &&
        x.type === "Gider" &&
        kmIsPaid(x)
    );

    const spent = {};

    list.forEach(x => {
        const category = x.category || "Diğer Gider";
        spent[category] = (spent[category] || 0) + Number(x.amount);
    });

    target.innerHTML = `
        <h3>🎯 Aylık Bütçe Hedefleri</h3>

        <div class="form-card">
            <select id="kmBudgetCategory">
                ${KM_CATEGORIES.Gider.map(x =>
                    `<option value="${x}">${x}</option>`
                ).join("")}
            </select>

            <input id="kmBudgetAmount"
                type="number" min="1"
                placeholder="Aylık harcama limiti">

            <button class="primary-button"
                onclick="kmSaveBudget()">
                Bütçe Belirle
            </button>
        </div>

        ${Object.entries(budgets).map(([category, limit]) => {
            const used = spent[category] || 0;
            const percent = limit > 0
                ? Math.min(100, used / limit * 100)
                : 0;

            return `
                <article class="list-card">
                    <b>${escapeHTML(category)}</b>
                    <p>Harcama: ${kmMoney(used)}</p>
                    <p>Limit: ${kmMoney(limit)}</p>
                    <p>Kalan: ${kmMoney(limit - used)}</p>

                    <progress value="${percent}" max="100"
                        style="width:100%;height:18px"></progress>

                    <p>%${percent.toFixed(0)} kullanıldı</p>

                    ${used > limit
                        ? `<strong class="negative">Bütçe aşıldı!</strong>`
                        : `<strong class="positive">Bütçe sınırında</strong>`
                    }

                    <button class="small-button"
                        onclick="kmDeleteBudget('${category}')">
                        Limiti Sil
                    </button>
                </article>
            `;
        }).join("")}
    `;
}

function kmSaveBudget() {
    const category = document.getElementById("kmBudgetCategory").value;
    const amount = Number(document.getElementById("kmBudgetAmount").value);

    if (!amount || amount <= 0) {
        alert("Geçerli bir bütçe tutarı gir.");
        return;
    }

    const budgets = kmGetBudgets();
    budgets[category] = amount;

    kmWrite(KM_BUDGET_KEY, budgets);
    kmBudget();
}

function kmDeleteBudget(category) {
    const budgets = kmGetBudgets();
    delete budgets[category];

    kmWrite(KM_BUDGET_KEY, budgets);
    kmBudget();
}

/* RAPORLAR */

function kmReports() {
    const target = document.getElementById("kmFinanceContent");
    if (!target) return;

    const year = activeFinanceMonth.slice(0, 4);

    const list = transactions.filter(x =>
        x.date.slice(0, 4) === year &&
        kmIsPaid(x)
    );

    const income = list
        .filter(x => x.type === "Gelir")
        .reduce((s, x) => s + Number(x.amount), 0);

    const expense = list
        .filter(x => x.type === "Gider")
        .reduce((s, x) => s + Number(x.amount), 0);

    const savings = list
        .filter(x => x.type === "Birikim")
        .reduce((s, x) => s + Number(x.amount), 0);

    const months = {};

    list.forEach(x => {
        const m = x.date.slice(0, 7);
        months[m] = months[m] || { gelir: 0, gider: 0, birikim: 0 };

        if (x.type === "Gelir") months[m].gelir += Number(x.amount);
        if (x.type === "Gider") months[m].gider += Number(x.amount);
        if (x.type === "Birikim") months[m].birikim += Number(x.amount);
    });

    target.innerHTML = `
        <h3>📊 ${year} Yıllık Finans Raporu</h3>

        <div class="list-card">
            <p>Yıllık gelir: <strong class="positive">${kmMoney(income)}</strong></p>
            <p>Yıllık gider: <strong class="negative">${kmMoney(expense)}</strong></p>
            <p>Yıllık birikim: <strong>${kmMoney(savings)}</strong></p>
            <p>Kalan: <strong>${kmMoney(income - expense - savings)}</strong></p>
        </div>

        <h3>Ay Ay Finansal Durum</h3>

        ${Object.keys(months).sort().reverse().map(m => `
            <article class="list-card">
                <b>${m}</b>
                <p>Gelir: ${kmMoney(months[m].gelir)}</p>
                <p>Gider: ${kmMoney(months[m].gider)}</p>
                <p>Birikim: ${kmMoney(months[m].birikim)}</p>
                <strong>Kalan: ${
                    kmMoney(months[m].gelir - months[m].gider - months[m].birikim)
                }</strong>
            </article>
        `).join("")}
    `;
}

/* PDF ÖNİZLEMESİNE KATEGORİ EKLE */

function showBankPreview() {
    const result = document.getElementById("pdfResult");
    if (!result) return;

    result.innerHTML = `
        <h3>📋 Aktarılacak İşlemler</h3>
        <p>Bulunan işlem: ${pendingBankTransactions.length}</p>

        ${pendingBankTransactions.map((item, i) => {
            const guessedCategory = kmCategory(item.description, item.type);

            return `
                <article class="list-card">
                    <b>${formatDate(item.date)}</b>
                    <p>${escapeHTML(item.description)}</p>
                    <strong>${kmMoney(item.amount)}</strong>

                    <select id="bankType${i}">
                        <option value="Gelir" ${item.type === "Gelir" ? "selected" : ""}>Gelir</option>
                        <option value="Gider" ${item.type === "Gider" ? "selected" : ""}>Gider</option>
                        <option value="Kontrol Et" ${item.type === "Kontrol Et" ? "selected" : ""}>Kontrol Et</option>
                    </select>

                    <select id="bankCategory${i}">
                        ${[
                            ...KM_CATEGORIES.Gelir,
                            ...KM_CATEGORIES.Gider,
                            ...KM_CATEGORIES.Birikim
                        ].map(c => `
                            <option value="${c}" ${c === guessedCategory ? "selected" : ""}>
                                ${c}
                            </option>
                        `).join("")}
                    </select>

                    <label>
                        <input type="checkbox" id="bankSelect${i}" checked>
                        Aktarılsın
                    </label>
                </article>
            `;
        }).join("")}

        <button class="primary-button"
            onclick="importBankTransactions()">
            SEÇİLEN İŞLEMLERİ AKTAR
        </button>
    `;
}

/* PDF AKTARIMINI YENİLE */

function importBankTransactions() {
    let count = 0;
    let skipped = 0;

    pendingBankTransactions.forEach((item, i) => {
        const checkbox = document.getElementById("bankSelect" + i);
        const typeSelect = document.getElementById("bankType" + i);
        const categorySelect = document.getElementById("bankCategory" + i);

        if (!checkbox || !checkbox.checked) {
            skipped++;
            return;
        }

        const type = typeSelect.value;

        if (type === "Kontrol Et") {
            skipped++;
            return;
        }

        const duplicate = transactions.some(existing =>
            existing.date === item.date &&
            Math.abs(Number(existing.amount) - Number(item.amount)) < 0.001 &&
            existing.description === item.description
        );

        if (duplicate) {
            skipped++;
            return;
        }

        transactions.push({
            id: makeId(),
            type,
            category: categorySelect ? categorySelect.value : kmCategory(item.description, type),
            amount: Number(item.amount),
            description: item.description,
            date: item.date,
            status: "Ödendi"
        });

        count++;
    });

    saveData();

    kmShowFinance("genel");

    alert(
        count + " işlem aktarıldı.\n" +
        skipped + " işlem atlandı."
    );
}

/* FİNANS MODÜLÜNÜ YENİ EKRANA BAĞLA */

const kmOldOpenModule = openModule;

window.openModule = function(module) {
    if (module === "Finans") {
        activeFinanceMonth = activeFinanceMonth || getCurrentMonth();
        kmShowFinance("genel");
        return;
    }

    kmOldOpenModule(module);
};
// PDF EKSTRESİ OKUMA TESTİ
window.kmReadPDF = async function () {
    const fileInput = document.getElementById("kmPdfFile");
    const result = document.getElementById("kmPdfResult");

    if (!fileInput || !fileInput.files.length) {
        alert("Lütfen önce PDF dosyası seç.");
        return;
    }

    if (typeof pdfjsLib === "undefined") {
        alert("PDF okuma kütüphanesi yüklenemedi. İnternet bağlantısını kontrol et.");
        return;
    }

    const file = fileInput.files[0];

    if (file.type !== "application/pdf") {
        alert("Lütfen PDF dosyası seç.");
        return;
    }

    result.textContent = "PDF okunuyor, lütfen bekle...";

    try {
        const buffer = await file.arrayBuffer();

        const pdf = await pdfjsLib.getDocument({
            data: new Uint8Array(buffer)
        }).promise;

        let fullText = "";

        for (let pageNo = 1; pageNo <= pdf.numPages; pageNo++) {
            const page = await pdf.getPage(pageNo);
            const content = await page.getTextContent();

            const lines = content.items
                .map(item => item.str)
                .filter(text => text.trim() !== "");

            fullText += "\n" + lines.join(" ") + "\n";
        }

        if (!fullText.trim()) {
            result.textContent = "PDF açıldı ancak metin bulunamadı. PDF taranmış görüntü olabilir.";
            return;
        }

        result.textContent =
            "PDF başarıyla okundu!\n" +
            "Sayfa sayısı: " + pdf.numPages +
            "\n\nEKSTRE İÇERİĞİ:\n\n" +
            fullText;

    } catch (error) {
        console.error("PDF okuma hatası:", error);
        result.textContent = "PDF okunamadı: " + error.message;
    }
};
/* =========================================
   HALKBANK PDF OTOMATİK İŞLEM AKTARIMI
   ========================================= */

let kmBankPending = [];

function kmBankMoney(value) {
    return Number(
        value.replace(/\./g, "").replace(",", ".")
    );
}

function kmBankDate(value) {
    const parts = value.split("-");
    return parts[2] + "-" + parts[1] + "-" + parts[0];
}

function kmBankEscape(value) {
    return String(value).replace(/[&<>"']/g, function (char) {
        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        }[char];
    });
}

function kmBankCategory(type, description) {
    const text = description.toLocaleUpperCase("tr-TR");

    if (text.includes("PROMOSYON")) return "Promosyon";

    if (text.includes("KREDİ DESTEK SİGORTASI") ||
        text.includes("PRIM IADE")) return "Sigorta İadesi";

    if (text.includes("KREDİ ÖDEMESİ") ||
        text.includes("KREDI ODEMESI")) return "Kredi Taksidi";

    if (text.includes("BIREVIM")) return "Birevim";

    if (text.includes("KREDI KART")) return "Kredi Kartı";

    if (text.includes("GIDEN FAST")) return "Transfer";

    if (text.includes("MAAS") ||
        text.includes("MAAŞ")) return "Maaş";

    if (text.includes("TAZ") ||
        text.includes("OPR.") ||
        text.includes("ZDHB")) return "Tazminat";

    if (type === "Gelir") return "Diğer Gelir";

    return "Diğer Gider";
}
/* PDF OKUMA */

window.kmReadPDF = async function () {

    const input = document.getElementById("kmPdfFile");
    const result = document.getElementById("kmPdfResult");

    if (!input || !input.files.length) {
        alert("Önce PDF dosyası seç.");
        return;
    }

    if (typeof pdfjsLib === "undefined") {
        alert("PDF okuma kütüphanesi yüklenemedi.");
        return;
    }

    result.innerHTML = "PDF okunuyor...";

    try {

        const file = input.files[0];
        const buffer = await file.arrayBuffer();

        const pdf = await pdfjsLib.getDocument({
            data: new Uint8Array(buffer)
        }).promise;

        let fullText = "";

        for (let i = 1; i <= pdf.numPages; i++) {

            const page = await pdf.getPage(i);
            const content = await page.getTextContent();

            fullText += content.items
                .map(item => item.str)
                .join(" ") + "\n";
        }

        kmBankParse(fullText);

    } catch (error) {

        console.error(error);

        result.innerHTML =
            "PDF okunamadı: " +
            kmBankEscape(error.message);
    }
};


/* İŞLEMLERİ AYIKLA */

function kmBankParse(text) {

    const result = document.getElementById("kmPdfResult");
    kmBankPending = [];
window.kmBankDetected = "";
    function money(value) {
        if (!value) return NaN;

        return Number(
            String(value).replace(/\./g, "").replace(",", ".")
        );
    }

    function normalizeDate(value) {
        if (!value) return "";

        const parts = value
            .replace(/\//g, ".")
            .replace(/-/g, ".")
            .split(".");

        if (parts.length !== 3) return "";

        return parts[2] + "-" + parts[1] + "-" + parts[0];
    }

    function add(dateValue, amountValue, description, bankType) {

        if (!dateValue || !amountValue) return;

        const amount = money(amountValue);
        const normalizedDate = normalizeDate(dateValue);

        if (!Number.isFinite(amount) ||
            amount === 0 ||
            !normalizedDate) return;

        description = String(description || "").trim();

        let type = amount > 0 ? "Gelir" : "Gider";

        let category = kmBankCategory(type, description);

        const upper = (
            description + " " + (bankType || "")
        ).toLocaleUpperCase("tr-TR");

        if (upper.includes("PROMOSYON")) {
            category = "Promosyon";
        }

        if (upper.includes("KREDİ DESTEK SİGORTASI") ||
            upper.includes("PRIM IADE")) {
            category = "Sigorta İadesi";
        }

        if (upper.includes("KREDİ ÖDEMESİ") ||
            upper.includes("KREDI ODEMESI")) {
            category = "Kredi Taksidi";
            type = "Gider";
        }

        if (String(bankType).toUpperCase() === "KREDI") {
            category = "Kredi Kullanımı";
        }

        kmBankPending.push({
            date: normalizedDate,
            amount: Math.abs(amount),
            type: type,
            category: category,
            description: description,
            selected: true
        });
    }

    const amountPattern =
        "-?\\d{1,3}(?:\\.\\d{3})*,\\d{2}|-?\\d+,\\d{2}";

    let match;

    // HALKBANK
    const halkPattern = new RegExp(
        "(\\d{2}-\\d{2}-\\d{4})\\s+(" +
        amountPattern +
        ")\\s+(" + amountPattern +
        ")\\s+([\\s\\S]*?)(?=\\s+\\d{2}-\\d{2}-\\d{4}\\s+|$)",
        "g"
    );

    while ((match = halkPattern.exec(text)) !== null) {

        add(match[1], match[2], match[4], "");
    }

    // VAKIFBANK
    if (!kmBankPending.length) {

        const vakifPattern = new RegExp(
            "(\\d{2}\\.\\d{2}\\.\\d{4})\\s+" +
            "\\d{2}:\\d{2}\\s+\\d+\\s+(" +
            amountPattern +
            ")\\s+(" + amountPattern +
            ")\\s+([\\s\\S]*?)(?=\\s+\\d{2}\\.\\d{2}\\.\\d{4}\\s+\\d{2}:\\d{2}\\s+|$)",
            "g"
        );

        while ((match = vakifPattern.exec(text)) !== null) {

            add(match[1], match[2], match[4], "");
        }
    }

    // IS BANKASI
    if (!kmBankPending.length) {

        const isPattern = new RegExp(
            "(\\d{2}/\\d{2}/\\d{4})-\\d{2}:\\d{2}:\\d{2}\\s+" +
            "\\S+\\s+(" + amountPattern + ")\\s+" +
            amountPattern + "\\s+" +
            amountPattern + "\\s+\\S+\\s+" +
            "(EFT|Havale|Kredi|Maaş|Maas|Hesap Açma)\\s+" +
            "([\\s\\S]*?)(?=\\s+\\d{2}/\\d{2}/\\d{4}-\\d{2}:\\d{2}:\\d{2}|$)",
            "gi"
        );

        while ((match = isPattern.exec(text)) !== null) {

            add(
                match[1],
                match[2],
                match[4],
                match[3]
            );
        }
    }

    if (!kmBankPending.length) {

        result.innerHTML =
            "İşlem bulunamadı. PDF formatı tanınamadı.";

        return;
    }

    kmBankShowPreview();
}
/* ÖNİZLEME */

function kmBankShowPreview() {

    const result = document.getElementById("kmPdfResult");

    let html = `
        <h3>📋 Bulunan İşlemler: ${kmBankPending.length}</h3>

        <p>İşlemleri kontrol et. Yanlış kategorileri değiştirebilirsin.</p>
    `;

    kmBankPending.forEach((item, index) => {

        const categories = item.type === "Gelir"
            ? ["Maaş", "Tazminat", "Diğer Gelir"]
            : ["Birevim", "Kredi Kartı", "Transfer", "Diğer Gider"];

        html += `
            <div class="list-card" style="margin-bottom:12px;padding:14px;">

                <label>
                    <input
                        type="checkbox"
                        ${item.selected ? "checked" : ""}
                        onchange="kmBankToggle(${index},this.checked)"
                    >
                    Aktar
                </label>

                <p><b>${kmBankEscape(item.date)}</b></p>

                <p style="color:${item.type === "Gelir" ? "#55d6a0" : "#ff8585"}">
                    ${item.type}: ${item.amount.toLocaleString("tr-TR", {
                        minimumFractionDigits: 2
                    })} TL
                </p>

                <select
                    onchange="kmBankChangeCategory(${index},this.value)"
                    style="width:100%;padding:10px;margin-bottom:8px;"
                >
                    ${categories.map(category => `
                        <option
                            value="${kmBankEscape(category)}"
                            ${item.category === category ? "selected" : ""}
                        >
                            ${kmBankEscape(category)}
                        </option>
                    `).join("")}
                </select>

                <small>${kmBankEscape(item.description)}</small>

            </div>
        `;
    });

    html += `
        <button
            class="primary-button"
            onclick="kmBankImport()"
        >
            SEÇİLEN İŞLEMLERİ FİNANSA AKTAR
        </button>
    `;

    result.innerHTML = html;
}


/* SEÇİM VE KATEGORİ */

window.kmBankToggle = function (index, checked) {

    kmBankPending[index].selected = checked;

};

window.kmBankChangeCategory = function (index, category) {

    kmBankPending[index].category = category;

};


/* TEKRAR KAYIT KONTROLÜ */

function kmBankExists(item) {

    return transactions.some(old => {

        const oldDate = String(old.date || "").replace(/\./g, "-");

        const dateParts = oldDate.split("-");

        const normalizedDate = dateParts[0].length === 4
            ? oldDate
            : dateParts.reverse().join("-");

        return (
            normalizedDate === item.date &&
            old.type === item.type &&
            Math.abs(Number(old.amount)) === item.amount &&
            String(old.description || "").trim() === item.description.trim()
        );

    });
}


/* FİNANSA AKTAR */

window.kmBankImport = function () {

    const selected = kmBankPending.filter(item => item.selected);

    if (!selected.length) {
        alert("Aktarılacak işlem seçilmedi.");
        return;
    }

    let imported = 0;
    let skipped = 0;

    selected.forEach(item => {

        if (kmBankExists(item)) {
            skipped++;
            return;
        }

        transactions.push({

            id: makeId(),

            type: item.type,

            category: item.category,

            amount: item.amount,

            description: item.description,

            date: item.date,

            status: "Ödendi"

        });

        imported++;

    });

    saveData();

    kmBankPending = [];

    kmShowFinance("genel");

    alert(
        imported + " işlem aktarıldı.\n" +
        skipped + " mükerrer işlem atlandı."
    );

};
/* ==================================
   KADİR MOBİL - TARIM YÖNETİM MERKEZİ
   ================================== */

function kmAgGetData() {
    try {
        return JSON.parse(
            localStorage.getItem("kadir_tarim_v1") || "[]"
        );
    } catch (e) {
        return [];
    }
}

function kmAgSaveData(data) {
    localStorage.setItem(
        "kadir_tarim_v1",
        JSON.stringify(data)
    );
}

function kmAgShow() {

    const fields = kmAgGetData();

    const totalArea = fields.reduce(
        (sum, item) => sum + Number(item.area || 0), 0
    );

    const products = [...new Set(
        fields.map(item => item.product).filter(Boolean)
    )];

    content.innerHTML = `
        <h2>🌱 Tarım Yönetim Merkezi</h2>

        <div class="stats-grid">

            <div class="stat-card">
                <small>Toplam Arazi</small>
                <h2>${totalArea.toLocaleString("tr-TR")} Dönüm</h2>
            </div>

            <div class="stat-card">
                <small>Tarla Sayısı</small>
                <h2>${fields.length}</h2>
            </div>

            <div class="stat-card">
                <small>Ürün Çeşidi</small>
                <h2>${products.length}</h2>
            </div>

        </div>

        <h3>➕ Yeni Tarla Ekle</h3>

        <div class="form-card">

            <input id="kmAgName"
                placeholder="Tarla adı">

            <input id="kmAgArea"
                type="number"
                min="0"
                step="0.1"
                placeholder="Arazi büyüklüğü (dönüm)">

            <select id="kmAgProduct">
                <option value="">Ekili ürün seç</option>
                <option value="Buğday">Buğday</option>
                <option value="Pamuk">Pamuk</option>
                <option value="Mısır">Mısır</option>
                <option value="Arpa">Arpa</option>
                <option value="Mercimek">Mercimek</option>
                <option value="Nohut">Nohut</option>
                <option value="Diğer">Diğer</option>
                <option value="Boş Tarla">Henüz ekilmedi</option>
            </select>

            <select id="kmAgWater">
                <option value="">Sulama yöntemi</option>
                <option value="Salma Sulama">Salma Sulama</option>
                <option value="Damla Sulama">Damla Sulama</option>
                <option value="Yağmurlama">Yağmurlama</option>
                <option value="Kuru Tarım">Kuru Tarım</option>
            </select>

            <input id="kmAgLocation"
                placeholder="Konum / Mevki">

            <textarea id="kmAgNote"
                placeholder="Tarla hakkında açıklama"></textarea>

            <button class="primary-button"
                onclick="kmAgAdd()">
                TARLAYI KAYDET
            </button>

        </div>

        <h3>🌾 Tarlalarım</h3>

        <div id="kmAgList"></div>
    `;

    kmAgRender();
}


/* YENİ TARLA KAYDET */

function kmAgAdd() {

    const name = document.getElementById("kmAgName").value.trim();

    const area = Number(
        document.getElementById("kmAgArea").value
    );

    const product = document.getElementById("kmAgProduct").value;

    const water = document.getElementById("kmAgWater").value;

    const location = document.getElementById("kmAgLocation").value.trim();

    const note = document.getElementById("kmAgNote").value.trim();

    if (!name || !Number.isFinite(area) || area <= 0) {
        alert("Tarla adı ve geçerli dönüm bilgisi gir.");
        return;
    }

    const fields = kmAgGetData();

    fields.push({

        id: makeId(),

        name: name,

        area: area,

        product: product || "Belirtilmedi",

        water: water || "Belirtilmedi",

        location: location,

        note: note,

        created: getTodayISO()

    });

    kmAgSaveData(fields);

    kmAgShow();

    alert("Tarla başarıyla kaydedildi.");

}


/* TARLA LİSTESİ */

function kmAgRender() {

    const target = document.getElementById("kmAgList");

    if (!target) return;

    const fields = kmAgGetData();

    if (!fields.length) {

        target.innerHTML = `
            <div class="empty-state">
                Henüz tarla kaydı bulunmuyor.
            </div>
        `;

        return;
    }

    target.innerHTML = fields.map(item => `

        <article class="list-card">

            <h3>🌾 ${escapeHTML(item.name)}</h3>

            <p>
                <b>Arazi:</b>
                ${Number(item.area).toLocaleString("tr-TR")} dönüm
            </p>

            <p>
                <b>Ürün:</b>
                ${escapeHTML(item.product)}
            </p>

            <p>
                <b>Sulama:</b>
                ${escapeHTML(item.water)}
            </p>

            <p>
                <b>Konum:</b>
                ${escapeHTML(item.location || "Belirtilmedi")}
            </p>

            <p>
                ${escapeHTML(item.note || "")}
            </p>

            <button class="small-button"
                onclick="kmAgDelete('${item.id}')">
                Tarlayı Sil
            </button>

        </article>

    `).join("");

}


/* TARLA SİL */

function kmAgDelete(id) {

    if (!confirm("Bu tarla kaydını silmek istiyor musun?")) {
        return;
    }

    const fields = kmAgGetData().filter(
        item => item.id !== id
    );

    kmAgSaveData(fields);

    kmAgShow();

}
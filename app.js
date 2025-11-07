// Storage helpers
const load = (key, defVal) => {
    try { return JSON.parse(localStorage.getItem(key)) ?? defVal; } catch { return defVal; }
};
const save = (key, val) => localStorage.setItem(key, JSON.stringify(val));

// Keys
const KEY_MENU = 'menuItems';
const KEY_CART = 'cart';
const KEY_SALES = 'sales';
const KEY_SETTINGS = 'settings';

// App state (derived from storage)
let menuItems = load(KEY_MENU, []);
let cart = load(KEY_CART, []);
let sales = load(KEY_SALES, []);
let settings = load(KEY_SETTINGS, null);

// Seed defaults
function seedDefaultsIfNeeded() {
    let seeded = false;
    if (!settings) {
        settings = {
            taxRatePct: 5,
            shopName: 'My Restaurant',
            address: 'Main Road, City',
            phone: '',
            paymentUpiId: 'demo@upi'
        };
        save(KEY_SETTINGS, settings);
        seeded = true;
    }
    if (!menuItems || menuItems.length === 0) {
        const seed = [
            { name: 'Idli', price: 30, imageUrl: 'https://images.unsplash.com/photo-1626776874484-9f2d6cce0c07?q=80&w=600&auto=format&fit=crop', isAvailable: true },
            { name: 'Puttu', price: 40, imageUrl: 'https://images.unsplash.com/photo-1604908554007-99a9f875f4c8?q=80&w=600&auto=format&fit=crop', isAvailable: true },
            { name: 'Poori', price: 45, imageUrl: 'https://images.unsplash.com/photo-1630396598369-a2b8f2eec2a3?q=80&w=600&auto=format&fit=crop', isAvailable: true },
            { name: 'Coffee', price: 20, imageUrl: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=600&auto=format&fit=crop', isAvailable: true },
            { name: 'Dosa', price: 50, imageUrl: 'https://images.unsplash.com/photo-1604908177079-8f8fe8e94cf0?q=80&w=600&auto=format&fit=crop', isAvailable: true },
            { name: 'Vadai', price: 15, imageUrl: 'https://images.unsplash.com/photo-1654715912572-ff29a0b57232?q=80&w=600&auto=format&fit=crop', isAvailable: true },
            { name: 'Pazham Pori', price: 25, imageUrl: 'https://images.unsplash.com/photo-1604907341970-44b2d2f6a393?q=80&w=600&auto=format&fit=crop', isAvailable: true }
        ].map((m, i) => ({ id: `m${i+1}`, ...m }));
        menuItems = seed;
        save(KEY_MENU, menuItems);
        seeded = true;
    }
    if (!Array.isArray(sales)) { sales = []; save(KEY_SALES, sales); seeded = true; }
    if (!Array.isArray(cart)) { cart = []; save(KEY_CART, cart); seeded = true; }
    return seeded;
}

// Utilities
const currency = (n) => `₹${Number(n || 0).toFixed(2)}`;
const byId = (id) => document.getElementById(id);
const genId = (prefix='id') => `${prefix}_${Math.random().toString(36).slice(2,9)}`;

// Rendering
function renderHeader() {
    byId('shopNameDisplay').textContent = settings.shopName || 'Restaurant';
    const meta = [];
    if (settings.address) meta.push(settings.address);
    if (settings.phone) meta.push(settings.phone);
    byId('shopMeta').textContent = meta.join(' • ');
}

function renderMenu() {
    const grid = byId('menuGrid');
    const q = (byId('menuSearch').value || '').toLowerCase();
    const showUnavailable = byId('showUnavailable').checked;
    grid.innerHTML = '';
    menuItems
        .filter(m => (showUnavailable || m.isAvailable))
        .filter(m => m.name.toLowerCase().includes(q))
        .forEach(item => {
            const card = document.createElement('div');
            card.className = 'menu-card';
            const img = document.createElement('img');
            img.src = item.imageUrl || '';
            img.alt = item.name;
            card.appendChild(img);
            const meta = document.createElement('div');
            meta.className = 'meta';
            const name = document.createElement('div');
            name.className = 'name';
            name.textContent = item.name + (item.isAvailable ? '' : ' (Unavailable)');
            const price = document.createElement('div');
            price.className = 'price';
            price.textContent = currency(item.price);
            meta.appendChild(name);
            meta.appendChild(price);
            card.appendChild(meta);
            const actions = document.createElement('div');
            actions.className = 'actions';
            const add = document.createElement('button');
            add.className = 'btn add';
            add.textContent = 'Add';
            add.disabled = !item.isAvailable;
            add.addEventListener('click', () => addToCart(item.id));
            actions.appendChild(add);
            card.appendChild(actions);
            grid.appendChild(card);
        });
}

function computeTotals() {
    const subtotal = cart.reduce((s, c) => s + c.price * c.qty, 0);
    const tax = subtotal * (Number(settings.taxRatePct || 0) / 100);
    const total = subtotal + tax;
    return { subtotal, tax, total };
}

function renderCart() {
    const wrap = byId('cartItems');
    wrap.innerHTML = '';
    cart.forEach(ci => {
        const row = document.createElement('div');
        row.className = 'cart-item';
        const name = document.createElement('div');
        name.textContent = ci.name;
        const price = document.createElement('div');
        price.textContent = currency(ci.price);
        const qty = document.createElement('div');
        qty.className = 'qty';
        const qtyInput = document.createElement('input');
        qtyInput.type = 'number';
        qtyInput.min = '1';
        qtyInput.value = String(ci.qty);
        qtyInput.addEventListener('change', () => updateQty(ci.itemId, Number(qtyInput.value)));
        qty.appendChild(qtyInput);
        const removeBtn = document.createElement('button');
        removeBtn.className = 'btn';
        removeBtn.textContent = 'Remove';
        removeBtn.addEventListener('click', () => removeFromCart(ci.itemId));
        row.appendChild(name);
        row.appendChild(price);
        row.appendChild(qty);
        row.appendChild(removeBtn);
        wrap.appendChild(row);
    });
    const { subtotal, tax, total } = computeTotals();
    byId('subtotal').textContent = currency(subtotal);
    byId('tax').textContent = currency(tax);
    byId('total').textContent = currency(total);
    byId('taxRateLabel').textContent = Number(settings.taxRatePct || 0).toFixed(1).replace(/\.0$/,'');
}

// Cart ops
function addToCart(itemId) {
    const item = menuItems.find(m => m.id === itemId);
    if (!item) return;
    const existing = cart.find(c => c.itemId === itemId);
    if (existing) existing.qty += 1; else cart.push({ itemId, name: item.name, price: item.price, qty: 1 });
    save(KEY_CART, cart); renderCart();
}
function updateQty(itemId, qty) {
    if (qty < 1 || !Number.isFinite(qty)) qty = 1;
    const idx = cart.findIndex(c => c.itemId === itemId);
    if (idx >= 0) { cart[idx].qty = qty; save(KEY_CART, cart); renderCart(); }
}
function removeFromCart(itemId) {
    cart = cart.filter(c => c.itemId !== itemId);
    save(KEY_CART, cart); renderCart();
}
function clearCart() {
    cart = []; save(KEY_CART, cart); renderCart();
}

// Pay + QR
function openPayModal() {
    const { total } = computeTotals();
    if (total <= 0) { alert('Cart is empty.'); return; }
    const dlg = byId('payModal');
    const container = byId('qrContainer');
    container.innerHTML = '';
    const note = `Bill ${new Date().toISOString().slice(0,10)}`;
    const upiUrl = `upi://pay?pa=${encodeURIComponent(settings.paymentUpiId)}&pn=${encodeURIComponent(settings.shopName)}&am=${total.toFixed(2)}&cu=INR&tn=${encodeURIComponent(note)}`;
    new QRCode(container, { text: upiUrl, width: 220, height: 220 });
    byId('payAmount').textContent = currency(total);
    byId('payTo').textContent = `${settings.shopName} (${settings.paymentUpiId})`;
    dlg.showModal();
}

function confirmPaymentAndSave() {
    const { subtotal, tax, total } = computeTotals();
    const invoiceId = genId('INV');
    const invoice = {
        invoiceId,
        items: cart.map(c => ({ name: c.name, qty: c.qty, price: c.price })),
        subtotal, tax, discount: 0, total,
        paidAtISO: new Date().toISOString()
    };
    sales.push(invoice); save(KEY_SALES, sales);
    preparePrint(invoice);
    clearCart();
}

// Printing
function preparePrint(invoice) {
    byId('printShopName').textContent = settings.shopName;
    const meta = [];
    if (settings.address) meta.push(settings.address);
    if (settings.phone) meta.push(settings.phone);
    byId('printShopMeta').textContent = meta.join(' • ');
    const invoMeta = `Invoice: ${invoice.invoiceId} • ${new Date(invoice.paidAtISO).toLocaleString()}`;
    byId('printInvoiceMeta').textContent = invoMeta;
    const body = byId('printItems');
    body.innerHTML = '';
    invoice.items.forEach(it => {
        const tr = document.createElement('tr');
        const td1 = document.createElement('td'); td1.textContent = it.name; tr.appendChild(td1);
        const td2 = document.createElement('td'); td2.textContent = it.qty; tr.appendChild(td2);
        const td3 = document.createElement('td'); td3.textContent = currency(it.price); tr.appendChild(td3);
        const td4 = document.createElement('td'); td4.textContent = currency(it.qty * it.price); tr.appendChild(td4);
        body.appendChild(tr);
    });
    byId('printSubtotal').textContent = currency(invoice.subtotal);
    byId('printTax').textContent = currency(invoice.tax);
    byId('printTotal').textContent = currency(invoice.total);
}

function printCurrentCart() {
    const { subtotal, tax, total } = computeTotals();
    if (total <= 0) { alert('Cart is empty.'); return; }
    const invoice = {
        invoiceId: genId('TEMP'),
        items: cart.map(c => ({ name: c.name, qty: c.qty, price: c.price })),
        subtotal, tax, discount: 0, total,
        paidAtISO: new Date().toISOString()
    };
    preparePrint(invoice);
    window.print();
}

// Menu CRUD
function populateMenuTable() {
    const tbody = document.querySelector('#menuTable tbody');
    tbody.innerHTML = '';
    menuItems.forEach(item => {
        const tr = document.createElement('tr');
        const imgTd = document.createElement('td');
        const img = document.createElement('img'); img.src = item.imageUrl || ''; img.alt = item.name; img.style.width='48px'; img.style.height='36px'; img.style.objectFit='cover';
        imgTd.appendChild(img);
        const nameTd = document.createElement('td'); nameTd.textContent = item.name;
        const priceTd = document.createElement('td'); priceTd.textContent = currency(item.price);
        const availTd = document.createElement('td'); availTd.textContent = item.isAvailable ? 'Yes' : 'No';
        const actionsTd = document.createElement('td');
        const editBtn = document.createElement('button'); editBtn.className='btn'; editBtn.textContent='Edit'; editBtn.addEventListener('click', () => loadItemIntoForm(item.id));
        const delBtn = document.createElement('button'); delBtn.className='btn danger'; delBtn.textContent='Delete'; delBtn.addEventListener('click', () => deleteMenuItem(item.id));
        const toggleBtn = document.createElement('button'); toggleBtn.className='btn'; toggleBtn.textContent=item.isAvailable?'Disable':'Enable'; toggleBtn.addEventListener('click', () => toggleAvailability(item.id));
        actionsTd.appendChild(editBtn); actionsTd.appendChild(toggleBtn); actionsTd.appendChild(delBtn);
        tr.appendChild(imgTd); tr.appendChild(nameTd); tr.appendChild(priceTd); tr.appendChild(availTd); tr.appendChild(actionsTd);
        tbody.appendChild(tr);
    });
}

function loadItemIntoForm(id) {
    const item = menuItems.find(m => m.id === id); if (!item) return;
    byId('menuItemId').value = item.id;
    byId('menuItemName').value = item.name;
    byId('menuItemPrice').value = String(item.price);
    byId('menuItemImage').value = item.imageUrl || '';
    byId('menuItemAvailable').checked = !!item.isAvailable;
}

function saveMenuItemFromForm() {
    const id = byId('menuItemId').value || genId('m');
    const name = byId('menuItemName').value.trim();
    const price = Number(byId('menuItemPrice').value);
    const imageUrl = byId('menuItemImage').value.trim();
    const isAvailable = byId('menuItemAvailable').checked;
    if (!name) { alert('Name is required'); return; }
    if (!(price >= 0)) { alert('Price must be ≥ 0'); return; }
    const existingIdx = menuItems.findIndex(m => m.id === id);
    const record = { id, name, price, imageUrl, isAvailable };
    if (existingIdx >= 0) menuItems[existingIdx] = record; else menuItems.push(record);
    save(KEY_MENU, menuItems);
    populateMenuTable(); renderMenu();
    // reset form id only
    byId('menuItemId').value = '';
}

function deleteMenuItem(id) {
    if (!confirm('Delete this item?')) return;
    menuItems = menuItems.filter(m => m.id !== id);
    save(KEY_MENU, menuItems);
    populateMenuTable(); renderMenu();
}

function toggleAvailability(id) {
    const idx = menuItems.findIndex(m => m.id === id); if (idx < 0) return;
    menuItems[idx].isAvailable = !menuItems[idx].isAvailable;
    save(KEY_MENU, menuItems);
    populateMenuTable(); renderMenu();
}

// Settings
function loadSettingsIntoForm() {
    byId('shopName').value = settings.shopName || '';
    byId('shopAddress').value = settings.address || '';
    byId('shopPhone').value = settings.phone || '';
    byId('taxRate').value = String(settings.taxRatePct ?? 0);
    byId('upiId').value = settings.paymentUpiId || '';
}
function saveSettingsFromForm() {
    const next = {
        shopName: byId('shopName').value.trim() || 'Restaurant',
        address: byId('shopAddress').value.trim(),
        phone: byId('shopPhone').value.trim(),
        taxRatePct: Number(byId('taxRate').value) || 0,
        paymentUpiId: byId('upiId').value.trim() || 'demo@upi'
    };
    settings = next; save(KEY_SETTINGS, settings);
    renderHeader(); renderCart();
}

// Reports
function monthKey(dateIso) { const d = new Date(dateIso); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`; }
function renderReports() {
    const monthInput = byId('reportMonth');
    const filterMonth = monthInput.value || monthKey(new Date().toISOString());
    monthInput.value = filterMonth;
    const rows = sales.filter(s => monthKey(s.paidAtISO) === filterMonth);
    const gross = rows.reduce((s, r) => s + r.total, 0);
    const tax = rows.reduce((s, r) => s + r.tax, 0);
    const net = gross - tax;
    const avg = rows.length ? gross / rows.length : 0;
    byId('kpiGross').textContent = currency(gross);
    byId('kpiTax').textContent = currency(tax);
    byId('kpiNet').textContent = currency(net);
    byId('kpiAvg').textContent = currency(avg);
    const tbody = document.querySelector('#salesTable tbody');
    tbody.innerHTML = '';
    rows.forEach(r => {
        const tr = document.createElement('tr');
        const dateTd = document.createElement('td'); dateTd.textContent = new Date(r.paidAtISO).toLocaleString();
        const invTd = document.createElement('td'); invTd.textContent = r.invoiceId;
        const itemsTd = document.createElement('td'); itemsTd.textContent = r.items.map(i => `${i.name}×${i.qty}`).join(', ');
        const subTd = document.createElement('td'); subTd.textContent = currency(r.subtotal);
        const taxTd = document.createElement('td'); taxTd.textContent = currency(r.tax);
        const totTd = document.createElement('td'); totTd.textContent = currency(r.total);
        tr.appendChild(dateTd); tr.appendChild(invTd); tr.appendChild(itemsTd); tr.appendChild(subTd); tr.appendChild(taxTd); tr.appendChild(totTd);
        tbody.appendChild(tr);
    });
}

function exportMonthCSV() {
    const m = byId('reportMonth').value || monthKey(new Date().toISOString());
    const rows = sales.filter(s => monthKey(s.paidAtISO) === m);
    const header = ['Invoice','Date','Item','Qty','Price','LineTotal','Subtotal','Tax','Total'];
    const lines = [header.join(',')];
    rows.forEach(r => {
        r.items.forEach(i => {
            lines.push([r.invoiceId, new Date(r.paidAtISO).toISOString(), i.name, i.qty, i.price, (i.qty*i.price).toFixed(2), r.subtotal.toFixed(2), r.tax.toFixed(2), r.total.toFixed(2)].join(','));
        });
    });
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `sales_${m}.csv`; a.click();
    URL.revokeObjectURL(url);
}

// Event wiring
function wireEvents() {
    byId('menuSearch').addEventListener('input', renderMenu);
    byId('showUnavailable').addEventListener('change', renderMenu);
    byId('btnClearCart').addEventListener('click', () => { if (confirm('Clear cart?')) clearCart(); });
    byId('btnPay').addEventListener('click', openPayModal);
    byId('btnPrint').addEventListener('click', printCurrentCart);
    byId('btnConfirmPaid').addEventListener('click', () => { confirmPaymentAndSave(); byId('payModal').close(); });

    // Menu modal
    byId('btnManageMenu').addEventListener('click', () => { populateMenuTable(); byId('menuModal').showModal(); });
    byId('btnSaveMenuItem').addEventListener('click', (e) => { e.preventDefault(); saveMenuItemFromForm(); });
    byId('btnResetMenuForm').addEventListener('click', () => { byId('menuItemId').value = ''; });

    // Settings
    byId('btnSettings').addEventListener('click', () => { loadSettingsIntoForm(); byId('settingsModal').showModal(); });
    byId('btnSaveSettings').addEventListener('click', (e) => { e.preventDefault(); saveSettingsFromForm(); });

    // Reports
    byId('btnReports').addEventListener('click', () => { renderReports(); byId('reportsModal').showModal(); });
    byId('reportMonth').addEventListener('change', renderReports);
    byId('btnExportCSV').addEventListener('click', exportMonthCSV);
}

// Bootstrap
window.addEventListener('DOMContentLoaded', () => {
    seedDefaultsIfNeeded();
    renderHeader();
    renderMenu();
    renderCart();
    wireEvents();
});

// Data keys
const KEYS = {
    MENU: 'rb_menu_items',
    SALES: 'rb_sales',
    SETTINGS: 'rb_settings'
};

// Default menu seed
const DEFAULT_MENU = [
    { name: 'Idli', price: 20, category: 'Breakfast', image: 'https://images.unsplash.com/photo-1668236540527-22a9811c8782?q=80&w=600&auto=format&fit=crop' },
    { name: 'Puttu', price: 30, category: 'Breakfast', image: 'https://images.unsplash.com/photo-1615485295541-3f66b4f6cb44?q=80&w=600&auto=format&fit=crop' },
    { name: 'Poori', price: 35, category: 'Breakfast', image: 'https://images.unsplash.com/photo-1625944525180-a2f3365df9da?q=80&w=600&auto=format&fit=crop' },
    { name: 'Coffee', price: 15, category: 'Beverage', image: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=600&auto=format&fit=crop' },
    { name: 'Dosa', price: 40, category: 'Breakfast', image: 'https://images.unsplash.com/photo-1589307004173-3c95204b63d8?q=80&w=600&auto=format&fit=crop' },
    { name: 'Vadai', price: 10, category: 'Snacks', image: 'https://images.unsplash.com/photo-1625944399803-2eaa6df079f3?q=80&w=600&auto=format&fit=crop' },
    { name: 'Palam Pori', price: 25, category: 'Snacks', image: 'https://images.unsplash.com/photo-1526318472351-c75fcf070305?q=80&w=600&auto=format&fit=crop' }
].map((item, idx) => ({ id: 'seed-' + (idx + 1), ...item }));

// State
let menuItems = [];
let cart = new Map(); // id -> { item, qty }
let settings = { businessName: 'Your Restaurant', qrData: 'Scan to Pay', taxPercent: 0 };

// DOM refs
const menuGrid = document.getElementById('menu-grid');
const menuSearch = document.getElementById('menu-search');
const cartItemsEl = document.getElementById('cart-items');
const subtotalEl = document.getElementById('subtotal');
const taxEl = document.getElementById('tax');
const totalEl = document.getElementById('total');
const clearCartBtn = document.getElementById('clear-cart');
const printBillBtn = document.getElementById('print-bill');
const payNowBtn = document.getElementById('pay-now');
const payModal = document.getElementById('pay-modal');
const qrPreview = document.getElementById('qr-preview');
const confirmPaymentBtn = document.getElementById('confirm-payment');

// Manage form refs
const formTitle = document.getElementById('form-title');
const itemIdInput = document.getElementById('item-id');
const itemNameInput = document.getElementById('item-name');
const itemPriceInput = document.getElementById('item-price');
const itemCategoryInput = document.getElementById('item-category');
const itemImageInput = document.getElementById('item-image');
const menuForm = document.getElementById('menu-form');
const resetFormBtn = document.getElementById('reset-form');
const manageMenuList = document.getElementById('manage-menu-list');

// Reports refs
const reportMonthInput = document.getElementById('report-month');
const reportBody = document.getElementById('report-body');
const reportTotal = document.getElementById('report-total');
const exportCsvBtn = document.getElementById('export-csv');
const printReportBtn = document.getElementById('print-report');

// Settings refs
const businessNameInput = document.getElementById('business-name');
const qrDataInput = document.getElementById('qr-data');
const taxPercentInput = document.getElementById('tax-percent');
const saveSettingsBtn = document.getElementById('save-settings');

// Utilities
function loadFromStorage(key, fallback) {
    try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
    } catch {
        return fallback;
    }
}

function saveToStorage(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
}

function formatCurrency(num) {
    const value = Number(num || 0);
    return `₹${value.toFixed(2)}`;
}

function uid() {
    return 'id-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

// Initialization
function initData() {
    const existingMenu = loadFromStorage(KEYS.MENU, []);
    if (!existingMenu || existingMenu.length === 0) {
        saveToStorage(KEYS.MENU, DEFAULT_MENU);
    }
    menuItems = loadFromStorage(KEYS.MENU, DEFAULT_MENU);
    settings = loadFromStorage(KEYS.SETTINGS, settings);
}

function initSettingsUI() {
    businessNameInput.value = settings.businessName || '';
    qrDataInput.value = settings.qrData || '';
    taxPercentInput.value = settings.taxPercent ?? 0;
}

// Menu rendering
function renderMenu(filterText = '') {
    const ft = filterText.trim().toLowerCase();
    const filtered = ft
        ? menuItems.filter(m =>
            m.name.toLowerCase().includes(ft) ||
            (m.category || '').toLowerCase().includes(ft))
        : menuItems;

    menuGrid.innerHTML = '';
    if (filtered.length === 0) {
        menuGrid.innerHTML = '<p class="muted">No items found.</p>';
        return;
    }
    for (const item of filtered) {
        const card = document.createElement('button');
        card.className = 'menu-card';
        card.setAttribute('data-id', item.id);
        card.innerHTML = `
            <div class="img-wrap">
                <img src="${item.image || ''}" alt="${item.name}" onerror="this.src='https://via.placeholder.com/300x200?text=No+Image'" />
            </div>
            <div class="info">
                <div class="name">${item.name}</div>
                <div class="meta">
                    <span class="category">${item.category || ''}</span>
                    <span class="price">${formatCurrency(item.price)}</span>
                </div>
            </div>
        `;
        card.addEventListener('click', () => addToCart(item.id));
        menuGrid.appendChild(card);
    }
}

// Cart logic
function addToCart(itemId) {
    const item = menuItems.find(m => m.id === itemId);
    if (!item) return;
    const entry = cart.get(itemId) || { item, qty: 0 };
    entry.qty += 1;
    cart.set(itemId, entry);
    renderCart();
}

function updateCartQty(itemId, qty) {
    if (!cart.has(itemId)) return;
    const entry = cart.get(itemId);
    entry.qty = Math.max(0, qty);
    if (entry.qty === 0) cart.delete(itemId);
    renderCart();
}

function clearCart() {
    cart.clear();
    renderCart();
}

function calcTotals() {
    let subtotal = 0;
    for (const { item, qty } of cart.values()) {
        subtotal += Number(item.price) * qty;
    }
    const tax = subtotal * (Number(settings.taxPercent || 0) / 100);
    const total = subtotal + tax;
    return { subtotal, tax, total };
}

function renderCart() {
    cartItemsEl.innerHTML = '';
    if (cart.size === 0) {
        cartItemsEl.innerHTML = '<p class="muted">Cart is empty.</p>';
    } else {
        for (const [id, { item, qty }] of cart.entries()) {
            const row = document.createElement('div');
            row.className = 'cart-row';
            row.innerHTML = `
                <div class="left">
                    <div class="title">${item.name}</div>
                    <div class="price">${formatCurrency(item.price)}</div>
                </div>
                <div class="right">
                    <button class="qty-btn" data-act="dec">−</button>
                    <input class="qty-input" type="number" min="0" value="${qty}" />
                    <button class="qty-btn" data-act="inc">+</button>
                    <div class="line-total">${formatCurrency(item.price * qty)}</div>
                </div>
            `;
            const input = row.querySelector('.qty-input');
            row.querySelector('[data-act="dec"]').addEventListener('click', () => updateCartQty(id, Number(input.value) - 1));
            row.querySelector('[data-act="inc"]').addEventListener('click', () => updateCartQty(id, Number(input.value) + 1));
            input.addEventListener('change', () => updateCartQty(id, Number(input.value)));
            cartItemsEl.appendChild(row);
        }
    }
    const { subtotal, tax, total } = calcTotals();
    subtotalEl.textContent = formatCurrency(subtotal);
    taxEl.textContent = formatCurrency(tax);
    totalEl.textContent = formatCurrency(total);
}

// Manage Menu CRUD
function renderManageList() {
    manageMenuList.innerHTML = '';
    if (menuItems.length === 0) {
        manageMenuList.innerHTML = '<p class="muted">No menu items.</p>';
        return;
    }
    for (const item of menuItems) {
        const row = document.createElement('div');
        row.className = 'manage-row';
        row.innerHTML = `
            <img class="thumb" src="${item.image || ''}" alt="${item.name}" onerror="this.src='https://via.placeholder.com/60x40?text=No+Image'" />
            <div class="details">
                <div class="name">${item.name}</div>
                <div class="meta">${item.category || ''} • ${formatCurrency(item.price)}</div>
            </div>
            <div class="actions">
                <button data-act="edit" class="secondary">Edit</button>
                <button data-act="delete" class="danger">Delete</button>
            </div>
        `;
        row.querySelector('[data-act="edit"]').addEventListener('click', () => fillFormForEdit(item.id));
        row.querySelector('[data-act="delete"]').addEventListener('click', () => deleteMenuItem(item.id));
        manageMenuList.appendChild(row);
    }
}

function fillFormForEdit(id) {
    const item = menuItems.find(m => m.id === id);
    if (!item) return;
    formTitle.textContent = 'Edit Menu Item';
    itemIdInput.value = item.id;
    itemNameInput.value = item.name;
    itemPriceInput.value = item.price;
    itemCategoryInput.value = item.category || '';
    itemImageInput.value = item.image || '';
}

function resetForm() {
    formTitle.textContent = 'Add Menu Item';
    itemIdInput.value = '';
    menuForm.reset();
}

function deleteMenuItem(id) {
    if (!confirm('Delete this item?')) return;
    menuItems = menuItems.filter(m => m.id !== id);
    saveToStorage(KEYS.MENU, menuItems);
    renderMenu(menuSearch.value);
    renderManageList();
}

menuForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = itemNameInput.value.trim();
    const price = Number(itemPriceInput.value);
    const category = itemCategoryInput.value.trim();
    const image = itemImageInput.value.trim();
    if (!name || !(price >= 0)) return;

    const existingId = itemIdInput.value;
    if (existingId) {
        menuItems = menuItems.map(m => m.id === existingId ? { ...m, name, price, category, image } : m);
    } else {
        menuItems.push({ id: uid(), name, price, category, image });
    }
    saveToStorage(KEYS.MENU, menuItems);
    renderMenu(menuSearch.value);
    renderManageList();
    resetForm();
});

resetFormBtn.addEventListener('click', resetForm);

// Search
menuSearch.addEventListener('input', () => renderMenu(menuSearch.value));

// Clear/Print/Pay
clearCartBtn.addEventListener('click', clearCart);

printBillBtn.addEventListener('click', () => {
    const { subtotal, tax, total } = calcTotals();
    const business = settings.businessName || 'Restaurant';
    const time = new Date();

    const lines = [];
    for (const { item, qty } of cart.values()) {
        lines.push({ name: item.name, qty, price: item.price, line: (item.price * qty) });
    }

    const root = document.getElementById('print-root');
    root.innerHTML = `
        <div class="receipt">
            <h2>${business}</h2>
            <div class="muted">${time.toLocaleString()}</div>
            <hr />
            <div class="receipt-lines">
                ${lines.map(l => `<div class='r-line'><span>${l.name} × ${l.qty}</span><span>${formatCurrency(l.line)}</span></div>`).join('')}
            </div>
            <hr />
            <div class="r-totals">
                <div><span>Subtotal</span><span>${formatCurrency(subtotal)}</span></div>
                <div><span>Tax (${settings.taxPercent || 0}%)</span><span>${formatCurrency(tax)}</span></div>
                <div class="total"><span>Total</span><span>${formatCurrency(total)}</span></div>
            </div>
        </div>
    `;
    window.print();
});

payNowBtn.addEventListener('click', () => {
    if (cart.size === 0) return;
    const { total } = calcTotals();
    const data = `${settings.qrData || 'Scan to Pay'} | Amount: ${total.toFixed(2)}`;
    const url = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(data)}`;
    qrPreview.innerHTML = `<img src="${url}" alt="QR Code" />`;
    if (typeof payModal.showModal === 'function') payModal.showModal();
    else payModal.setAttribute('open', '');
});

confirmPaymentBtn.addEventListener('click', () => {
    // Record sale
    const sale = {
        id: uid(),
        at: new Date().toISOString(),
        items: Array.from(cart.values()).map(({ item, qty }) => ({ id: item.id, name: item.name, price: item.price, qty })),
        ...calcTotals()
    };
    const sales = loadFromStorage(KEYS.SALES, []);
    sales.push(sale);
    saveToStorage(KEYS.SALES, sales);
    clearCart();
});

// Reports
function renderReport() {
    const sales = loadFromStorage(KEYS.SALES, []);
    const ym = reportMonthInput.value; // yyyy-mm
    let total = 0;
    reportBody.innerHTML = '';
    const rows = sales
        .filter(s => !ym || s.at.startsWith(ym))
        .sort((a, b) => (a.at < b.at ? 1 : -1));

    for (const s of rows) {
        const qty = s.items.reduce((n, it) => n + Number(it.qty), 0);
        total += Number(s.total);
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${new Date(s.at).toLocaleString()}</td>
            <td>${s.items.map(it => it.name).join(', ')}</td>
            <td>${qty}</td>
            <td>${formatCurrency(s.total)}</td>
        `;
        reportBody.appendChild(tr);
    }
    reportTotal.textContent = formatCurrency(total);
}

reportMonthInput.addEventListener('change', renderReport);

exportCsvBtn.addEventListener('click', () => {
    const sales = loadFromStorage(KEYS.SALES, []);
    const ym = reportMonthInput.value; // yyyy-mm
    const rows = [['Date', 'Items', 'Qty', 'Subtotal', 'Tax', 'Total']];
    for (const s of sales) {
        if (ym && !s.at.startsWith(ym)) continue;
        const qty = s.items.reduce((n, it) => n + Number(it.qty), 0);
        rows.push([
            new Date(s.at).toLocaleString(),
            s.items.map(it => `${it.name} x${it.qty}`).join(' | '),
            String(qty),
            s.subtotal.toFixed(2),
            s.tax.toFixed(2),
            s.total.toFixed(2)
        ]);
    }
    const csv = rows.map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sales_${reportMonthInput.value || 'all'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
});

printReportBtn.addEventListener('click', () => {
    window.print();
});

// Settings
saveSettingsBtn.addEventListener('click', () => {
    settings = {
        businessName: businessNameInput.value.trim() || 'Your Restaurant',
        qrData: qrDataInput.value.trim() || 'Scan to Pay',
        taxPercent: Number(taxPercentInput.value || 0)
    };
    saveToStorage(KEYS.SETTINGS, settings);
    renderCart();
    alert('Settings saved');
});

// Bootstrap
initData();
initSettingsUI();
renderMenu();
renderManageList();
renderCart();
// Default report month set to current month
const d = new Date();
reportMonthInput.value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
renderReport();



import React, { useState, useMemo, useEffect, createContext, useContext } from 'react';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import {
  LayoutDashboard, Shirt, Warehouse, Bot, ClipboardList, TrendingUp,
  Sparkles, BarChart3, Search, AlertTriangle, Package, Battery,
  Clock, ArrowRightLeft, Flame, Snowflake, CheckCircle2, XCircle,
  ChevronRight, Percent, Boxes, Truck, Users, Menu, Bell, Calendar,
  ChevronDown, UserCircle2, Plus, X, Loader2, ArrowDownCircle,
  ArrowUpCircle, Tag, Settings, Gauge, LogOut, ShoppingCart,
} from 'lucide-react';

/* ============================================================
   SEEDED RANDOM — deterministic mock data generator
   ============================================================ */
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20260801);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const randInt = (min, max) => Math.floor(rand() * (max - min + 1)) + min;
const weightedPick = (items, weights) => {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rand() * total;
  for (let i = 0; i < items.length; i++) { r -= weights[i]; if (r <= 0) return items[i]; }
  return items[items.length - 1];
};
function nowStr() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/* ============================================================
   PRODUCT TAXONOMY (Coolmate apparel warehouse)
   ============================================================ */
const CATEGORIES = [
  { code: 'TSH', name: 'Áo Thun', material: 'Cotton 100%', season: 'Summer', unit: 'Cái', price: 199000, colors: ['Đen', 'Trắng', 'Xanh Navy'] },
  { code: 'POL', name: 'Áo Polo', material: 'Cotton Cá Sấu', season: 'Summer', unit: 'Cái', price: 259000, colors: ['Đen', 'Xám', 'Xanh Rêu'] },
  { code: 'SMI', name: 'Áo Sơ Mi', material: 'Kate Lụa', season: 'Basic', unit: 'Cái', price: 359000, colors: ['Trắng', 'Xanh Navy', 'Xám'] },
  { code: 'QSH', name: 'Quần Short', material: 'Kaki Co Giãn', season: 'Summer', unit: 'Cái', price: 259000, colors: ['Đen', 'Xám', 'Xanh Navy'] },
  { code: 'QDA', name: 'Quần Dài', material: 'Kaki 4 Chiều', season: 'Basic', unit: 'Cái', price: 359000, colors: ['Đen', 'Xanh Navy', 'Xám'] },
  { code: 'AKH', name: 'Áo Khoác', material: 'Dù 2 Lớp', season: 'Winter', unit: 'Cái', price: 599000, colors: ['Đen', 'Xanh Rêu', 'Xám'] },
  { code: 'SWT', name: 'Áo Sweater', material: 'Nỉ Bông', season: 'Winter', unit: 'Cái', price: 459000, colors: ['Đen', 'Xám'] },
  { code: 'SOCK', name: 'Tất Cổ Ngắn', material: 'Cotton Co Giãn', season: 'Basic', unit: 'Đôi', price: 59000, colors: ['Đen', 'Trắng'], sizesOverride: ['Freesize'] },
  { code: 'BAG', name: 'Túi Tote Basic', material: 'Canvas', season: 'Basic', unit: 'Cái', price: 129000, colors: ['Đen'], sizesOverride: ['Freesize'] },
];
const COLOR_HEX = { 'Đen': '#1A1D24', 'Trắng': '#F4F5F7', 'Xanh Navy': '#22335C', 'Xám': '#8A93A6', 'Xanh Rêu': '#5B6B4E' };
const COLOR_WEIGHTS = { 'Đen': 38, 'Trắng': 22, 'Xanh Navy': 18, 'Xám': 14, 'Xanh Rêu': 8 };
const SIZES = ['S', 'M', 'L', 'XL', 'XXL'];
const SIZE_WEIGHTS = [10, 42, 31, 13, 4];
const MOVING_VI = { Fast: 'Nhanh', Medium: 'Trung bình', Slow: 'Chậm', Dead: 'Ngừng bán' };

function buildSkus() {
  const skus = [];
  let idx = 1;
  CATEGORIES.forEach((cat) => {
    const sizes = cat.sizesOverride || SIZES;
    const maxSizeW = cat.sizesOverride ? 100 : 42;
    cat.colors.forEach((color) => {
      sizes.forEach((size, si) => {
        const sizeW = cat.sizesOverride ? 100 : SIZE_WEIGHTS[si];
        const colorW = COLOR_WEIGHTS[color];
        const popularity = (sizeW / maxSizeW) * (colorW / 38);
        const sold30 = Math.max(0, Math.round(popularity * randInt(60, 140) + randInt(-8, 8)));
        const isDead = rand() < 0.08;
        const stock = isDead ? randInt(30, 90) : Math.max(0, Math.round(sold30 * (randInt(8, 20) / 10)) + randInt(-10, 30));
        const daysNoSale = isDead ? randInt(150, 240) : Math.round(randInt(0, 20) * (1 - popularity));
        const priceVariance = randInt(-5, 5) / 100;
        const price = Math.round((cat.price * (1 + priceVariance)) / 1000) * 1000;
        const sku = `CM-${cat.code}-${color.slice(0, 2).toUpperCase()}-${size}-${String(idx).padStart(3, '0')}`;
        skus.push({
          id: idx, sku, category: cat.name, code: cat.code, color, size, material: cat.material,
          season: cat.season, gender: 'Nam', price, stock, sold30, daysNoSale, revenue: sold30 * price,
          unit: cat.unit || 'Cái',
        });
        idx++;
      });
    });
  });
  const sorted = [...skus].sort((a, b) => b.revenue - a.revenue);
  const n = sorted.length;
  sorted.forEach((s, i) => { s.abc = i < n * 0.2 ? 'A' : i < n * 0.5 ? 'B' : 'C'; });
  skus.forEach((s) => {
    s.xyz = weightedPick(['X', 'Y', 'Z'], [45, 35, 20]);
    if (s.daysNoSale > 120) s.moving = 'Dead';
    else if (s.sold30 >= 70) s.moving = 'Fast';
    else if (s.sold30 >= 25) s.moving = 'Medium';
    else s.moving = 'Slow';
    s.sellThrough = Math.min(99, Math.round((s.sold30 / (s.sold30 + s.stock + 1)) * 100));
    s.turnover = +((s.sold30 / Math.max(s.stock, 1)) * 1).toFixed(2);
    s.doi = s.sold30 > 0 ? Math.round(s.stock / (s.sold30 / 30)) : 999;
  });
  return skus;
}
const SKUS_INITIAL = buildSkus();

/* ============================================================
   ROBOT FLEET
   ============================================================ */
const ROBOT_CODES = ['ROBOT_A_2', 'ROBOT_A_3', 'ROBOT_A_5', 'ROBOT_A_8', 'ROBOT_B_2', 'ROBOT_B_6', 'ROBOT_B_7', 'ROBOT_B_9'];
function buildRobots() {
  return ROBOT_CODES.map((id, i) => {
    const status = i < 3 ? weightedPick(['Rảnh', 'Đang sạc'], [70, 30]) : weightedPick(['Đang hoạt động', 'Rảnh', 'Đang sạc', 'Bảo trì'], [40, 30, 20, 10]);
    return {
      id, status,
      battery: status === 'Đang sạc' ? randInt(10, 40) : randInt(45, 99),
      task: status === 'Đang hoạt động' ? `Lấy hàng ${pick(['A', 'B'])}.${randInt(1, 3)}.${randInt(1, 4)}.${randInt(1, 6)}` : '—',
    };
  });
}
const ROBOTS_INITIAL = buildRobots();

/* ============================================================
   TRANSACTION LOG (Nhập lẻ / Xuất lẻ / Nhập lô / Xuất lô)
   ============================================================ */
function buildTransactions(skusList, robotsList) {
  const rows = [];
  const TYPES = ['Xuất lẻ', 'Nhập lẻ', 'Xuất lô', 'Nhập lô'];
  const TYPE_W = [40, 30, 15, 15];
  for (let i = 0; i < 26; i++) {
    const s = pick(skusList);
    const type = weightedPick(TYPES, TYPE_W);
    const hh = randInt(7, 18), mm = randInt(0, 59);
    const time = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    let cmm = mm + randInt(1, 6), ch = hh;
    if (cmm > 59) { cmm -= 60; ch += 1; }
    const completedAt = `${String(ch).padStart(2, '0')}:${String(cmm).padStart(2, '0')}`;
    const isBulk = type.includes('lô');
    const qtyRequested = isBulk ? randInt(20, 120) : randInt(1, 5);
    const mismatch = rand() < 0.08;
    const qtyReceived = Math.max(0, mismatch ? qtyRequested + (rand() < 0.5 ? 1 : -1) : qtyRequested);
    const wh = pick(['Kho A', 'Kho B']);
    const day = String(randInt(1, 25)).padStart(2, '0');
    const date = `2026-07-${day}`;
    rows.push({
      id: i + 1, time, date, robotCode: pick(robotsList).id, palletCode: 'P' + randInt(1, 20),
      sku: s.sku, skuName: `${s.category} ${s.color} - ${s.size}`,
      location: `${wh === 'Kho A' ? 'A' : 'B'}.${randInt(1, 3)}.${randInt(1, 4)}.${randInt(1, 6)}`,
      unit: s.unit, qtyRequested, qtyReceived, category: s.category,
      forecast30: Math.round(s.sold30 * (randInt(80, 140) / 100)) || randInt(300, 2900),
      forecastReorder: Math.max(50, Math.round(s.sold30 * 1.4)) || randInt(150, 1200),
      type, status: 'Hoàn thành', cancelledAt: null, completedAt, warehouse: wh,
    });
  }
  return rows.sort((a, b) => (a.time < b.time ? 1 : -1));
}
const TRANSACTIONS_INITIAL = buildTransactions(SKUS_INITIAL, ROBOTS_INITIAL);

/* ============================================================
   ORDERS ("Đơn hàng") — placed on marketplaces / sàn
   ============================================================ */
const PLATFORMS = ['Shopee', 'TikTok Shop', 'Lazada', 'Website Coolmate', 'Tại cửa hàng'];
const PLATFORM_COLOR = { 'Shopee': '#EE4D2D', 'TikTok Shop': '#FE2C55', 'Lazada': '#0F146D', 'Website Coolmate': '#1447E6', 'Tại cửa hàng': '#12805C' };
const ORDER_STATUSES = ['Chờ xử lý', 'Đang lấy hàng', 'Đang giao', 'Hoàn thành', 'Đã hủy'];
const ORDER_STATUS_BADGE = { 'Chờ xử lý': 'badge-warn', 'Đang lấy hàng': 'badge-info', 'Đang giao': 'badge-info', 'Hoàn thành': 'badge-ok', 'Đã hủy': 'badge-danger' };

function buildOrders(skusList, robotsList) {
  const names = ['Nguyễn Văn Nam', 'Trần Thị Hoa', 'Lê Minh Khang', 'Phạm Thu Hà', 'Đỗ Anh Tuấn', 'Vũ Ngọc Linh', 'Bùi Quang Huy', 'Hoàng Thị Mai'];
  const streets = ['Lê Lợi', 'Nguyễn Trãi', 'CMT8', 'Điện Biên Phủ', 'Phan Xích Long'];
  const rows = [];
  for (let i = 0; i < 12; i++) {
    const s1 = pick(skusList);
    const items = [{ sku: s1.sku, name: `${s1.category} ${s1.color} - ${s1.size}`, qty: randInt(1, 3) }];
    if (rand() < 0.35) {
      const s2 = pick(skusList);
      items.push({ sku: s2.sku, name: `${s2.category} ${s2.color} - ${s2.size}`, qty: randInt(1, 2) });
    }
    const status = weightedPick(ORDER_STATUSES, [25, 15, 15, 40, 5]);
    const hh = randInt(7, 19), mm = randInt(0, 59);
    rows.push({
      id: i + 1, code: 'DH' + String(1000 + i + 1),
      platform: pick(PLATFORMS), customer: pick(names), phone: `09${randInt(10000000, 99999999)}`,
      address: `${randInt(1, 200)} Đường ${pick(streets)}, TP.HCM`,
      items, totalQty: items.reduce((a, it) => a + it.qty, 0),
      status, robotCode: status === 'Đang lấy hàng' ? pick(robotsList).id : '—',
      createdAt: `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`,
      note: '',
    });
  }
  return rows.sort((a, b) => b.id - a.id);
}
const ORDERS_INITIAL = buildOrders(SKUS_INITIAL, ROBOTS_INITIAL);

/* ============================================================
   OTHER MOCK / ANALYTICS DATA (secondary pages)
   ============================================================ */
const dailyFlow = Array.from({ length: 14 }, (_, i) => ({
  day: `${i + 1}/07`, 'Nhập': randInt(800, 1600), 'Xuất': randInt(700, 1500),
}));
const CHART_PALETTE = ['#1447E6', '#5B8DEF', '#E8590C', '#12805C', '#8A93A6', '#B565D8'];

function buildDemandSeries(sku) {
  if (!sku) return [];
  const base = Math.max(15, sku.sold30);
  // Per-SKU deterministic seed so the same product always renders the same
  // (but distinct) fluctuating curve instead of a straight monotonic ramp.
  const seed = sku.id * 7919 + 13;
  const localRand = mulberry32(seed);

  // Random overall trend bias for this SKU: mostly-growing, mostly-declining,
  // or flat/seasonal — gives variety across products instead of "always up".
  const trendBias = weightedPick([0.05, 0.0, -0.05], [40, 30, 30]);

  const points = [];
  let value = base * (0.72 + localRand() * 0.18);
  const historyLabels = ['-28 ngày', '-21 ngày', '-14 ngày', '-7 ngày'];
  historyLabels.forEach((label) => {
    const swing = (localRand() - 0.5) * 0.26; // random up/down noise
    value = Math.max(3, value * (1 + trendBias + swing));
    points.push({ label, actual: Math.round(value), forecast: null });
  });

  // Anchor "today" to the SKU's real 30-day sales figure.
  points.push({ label: 'Hiện tại', actual: sku.sold30, forecast: sku.sold30 });

  let fVal = sku.sold30;
  const forecastLabels = ['+10 ngày', '+20 ngày', '+30 ngày'];
  forecastLabels.forEach((label) => {
    const swing = (localRand() - 0.5) * 0.22;
    fVal = Math.max(3, fVal * (1 + trendBias + swing));
    points.push({ label, actual: null, forecast: Math.round(fVal) });
  });
  return points;
}

const WAREHOUSES = ['Kho A', 'Kho B'];
function buildRacks(wh) {
  return Array.from({ length: 12 }, (_, i) => {
    const rack = `${wh === 'Kho A' ? 'A' : 'B'}${String(i + 1).padStart(2, '0')}`;
    const fill = randInt(10, 100);
    return { rack, fill, pallets: randInt(4, 20), sku: pick(SKUS_INITIAL).sku };
  });
}
const RACKS = { 'Kho A': buildRacks('Kho A'), 'Kho B': buildRacks('Kho B') };

const INVENTORY_SESSIONS = Array.from({ length: 10 }, (_, i) => ({
  id: i + 1,
  type: pick(['Theo SKU', 'Theo khu vực', 'Theo Robot', 'Theo Pallet']),
  ref: pick(['CM-TSH-DE-M-014', 'Kho A - Kệ A05', 'RB-03', 'PLT-1182']),
  date: `2026-07-${String(randInt(1, 31)).padStart(2, '0')}`,
  accuracy: +(96 + rand() * 3.8).toFixed(1),
  discrepancy: randInt(0, 6),
  staff: pick(['Nguyễn Văn A', 'Trần Thị B', 'Lê Minh C', 'Phạm Quốc D']),
}));

const TRANSFER_SUGGESTIONS = [
  { id: 1, qty: 150, from: 'Kho B', to: 'Kho A', reason: 'Nhu cầu Kho A tăng 22% trong tuần này' },
  { id: 2, qty: 80, from: 'Ô A01', to: 'Ô A05', reason: 'Ô A01 đã đầy 96% sức chứa' },
  { id: 3, qty: 60, from: 'Kho A', to: 'Kho B', reason: 'Cân bằng tải giữa hai kho' },
];
const DEAD_STOCK = SKUS_INITIAL.filter((s) => s.moving === 'Dead').slice(0, 8);

const revenueByCategory = CATEGORIES.map((cat) => ({ name: cat.name, doanhthu: Math.round(SKUS_INITIAL.filter((s) => s.category === cat.name).reduce((a, s) => a + s.revenue, 0) / 1e6) }));
const revenueByColor = Object.keys(COLOR_WEIGHTS).map((c) => ({ name: c, doanhthu: Math.round(SKUS_INITIAL.filter((s) => s.color === c).reduce((a, s) => a + s.revenue, 0) / 1e6) }));
const revenueBySize = SIZES.map((sz) => ({ name: sz, doanhthu: Math.round(SKUS_INITIAL.filter((s) => s.size === sz).reduce((a, s) => a + s.revenue, 0) / 1e6) }));
const EMPLOYEES = ['Nguyễn Văn A', 'Trần Thị B', 'Lê Minh C', 'Phạm Quốc D', 'Hoàng Thị E'].map((name) => ({
  name, orders: randInt(180, 420), accuracy: +(95 + rand() * 4.5).toFixed(1), avgTime: `${randInt(3, 9)} phút`,
}));

/* ============================================================
   NAVIGATION
   ============================================================ */
const NAV = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'orders', label: 'Đơn hàng', icon: ShoppingCart },
  { key: 'nhapkho', label: 'Nhập kho', icon: ArrowDownCircle },
  { key: 'xuatkho', label: 'Xuất kho', icon: ArrowUpCircle },
  { key: 'tonkho', label: 'Tồn kho', icon: Boxes },
  { key: 'products', label: 'Sản phẩm', icon: Shirt },
  { key: 'categories', label: 'Loại hàng', icon: Tag },
  { key: 'forecast', label: 'Dự báo nhu cầu', icon: TrendingUp },
  { key: 'reports', label: 'Báo cáo', icon: BarChart3 },
  { key: 'alerts', label: 'Cảnh báo', icon: AlertTriangle },
  { key: 'inventory', label: 'Kiểm kê', icon: ClipboardList },
  { key: 'location', label: 'Vị trí kho', icon: Warehouse },
  { key: 'robot', label: 'Robot & Picking', icon: Bot },
  { key: 'kpis', label: 'KPIs', icon: Gauge },
  { key: 'settings', label: 'Cài đặt', icon: Settings },
];

const TITLES = {
  dashboard: 'Quản lý kho', orders: 'Đơn hàng', nhapkho: 'Nhập kho', xuatkho: 'Xuất kho', tonkho: 'Tồn kho',
  products: 'Danh mục & phân loại sản phẩm', categories: 'Loại hàng', forecast: 'AI Forecast — nhu cầu 30 ngày tới',
  reports: 'Báo cáo & KPI vận hành', alerts: 'Cảnh báo tồn kho', inventory: 'Kiểm kê kho',
  location: 'Quản lý vị trí kho', robot: 'Robot & Picking', kpis: 'KPIs vận hành', settings: 'Cài đặt hệ thống',
};

/* ============================================================
   CONTEXT — shared warehouse state
   ============================================================ */
const WmsContext = createContext(null);
const useWms = () => useContext(WmsContext);

/* ============================================================
   STYLES
   ============================================================ */
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap');
*{box-sizing:border-box;}
.app{ --canvas:#F1F3F7; --surface:#FFFFFF; --surface-2:#F7F8FB; --ink:#10131C; --ink-soft:#4A5468; --muted:#8A93A6;
  --line:#E6E9F0; --primary:#1447E6; --primary-dark:#0C2F9E; --primary-soft:#E8EFFF; --accent-amber:#E8590C;
  --accent-amber-soft:#FDEEE3; --success:#12805C; --success-soft:#E3F6EE; --danger:#D92D20; --danger-soft:#FCEAE8;
  --yellow:#B45309; --yellow-soft:#FEF3D6;
  display:flex; min-height:100vh; background:var(--canvas); font-family:'Inter',sans-serif; color:var(--ink);
}
.mono{ font-family:'JetBrains Mono', monospace; font-size:12.5px; }
.sidebar{ width:222px; background:var(--surface); border-right:1px solid var(--line); color:var(--ink); display:flex; flex-direction:column; padding:18px 12px; flex-shrink:0; }
.sidebar-brand{ display:flex; align-items:center; gap:9px; padding:4px 8px 16px; border-bottom:1px solid var(--line); margin-bottom:10px;}
.brand-mark{ width:32px;height:32px;border-radius:8px;background:linear-gradient(135deg,var(--primary),#5B8DEF); display:flex;align-items:center;justify-content:center;color:#fff;font-family:'Barlow Condensed';font-weight:700;font-size:14px; flex-shrink:0;}
.brand-text{ display:flex; align-items:baseline; gap:6px; flex-wrap:wrap;}
.brand-name{ font-family:'Barlow Condensed'; font-weight:700; font-size:16.5px; letter-spacing:.2px; color:var(--ink); line-height:1.1;}
.brand-sub{ font-size:10px; color:var(--muted); font-weight:700; letter-spacing:.08em; background:var(--surface-2); border:1px solid var(--line); padding:2px 6px; border-radius:4px;}
.nav{ display:flex; flex-direction:column; gap:2px; flex:1; overflow-y:auto;}
.nav-item{ display:flex; align-items:center; gap:10px; padding:9px 10px; border-radius:7px; border:none; background:transparent; color:var(--ink-soft); font-family:'Inter'; font-size:13.5px; font-weight:500; cursor:pointer; text-align:left; transition:background .15s, color .15s; width:100%;}
.nav-item:hover{ background:var(--surface-2); color:var(--ink);}
.nav-item.active{ background:var(--primary-soft); color:var(--primary-dark); font-weight:600;}
.sidebar-foot{ border-top:1px solid var(--line); padding-top:12px; margin-top:12px; display:flex; flex-direction:column; gap:6px;}
.foot-row{ display:flex; justify-content:space-between; font-size:11.5px; color:var(--muted);}
.dot{ width:7px;height:7px;border-radius:50%; display:inline-block;}
.dot-ok{ background:var(--success);}
.dot-warn{ background:var(--accent-amber);}
.main{ flex:1; display:flex; flex-direction:column; min-width:0;}
.topbar{ display:flex; justify-content:space-between; align-items:center; padding:14px 28px; border-bottom:1px solid var(--line); background:var(--surface); flex-wrap:wrap; gap:12px; position:relative; z-index:30;}
.topbar-left{ display:flex; align-items:center; gap:10px;}
.topbar-left h1{ font-family:'Barlow Condensed'; font-weight:700; font-size:22px; color:var(--primary-dark); margin:0; letter-spacing:.2px;}
.topbar-right{ display:flex; align-items:center; gap:10px; flex-wrap:wrap;}
.hide-desktop{ display:none;}
.search-box{ display:flex; align-items:center; gap:6px; border:1px solid var(--line); border-radius:9px; padding:7px 11px; background:var(--surface-2); color:var(--muted);}
.search-box input{ border:none; background:transparent; outline:none; font-size:12.5px; color:var(--ink); width:170px;}
.search-box.wide{ width:250px;}
.search-box.wide input{ width:100%;}
.date-btn{ display:flex; align-items:center; gap:6px; border:1px solid var(--line); border-radius:9px; padding:8px 12px; font-size:12.5px; color:var(--ink-soft); background:var(--surface-2); white-space:nowrap; cursor:pointer;}
.date-btn input[type="date"]{ border:none; background:transparent; outline:none; font-size:12.5px; color:var(--ink-soft); font-family:'Inter'; cursor:pointer;}
.icon-btn{ border:1px solid var(--line); background:var(--surface); width:36px;height:36px;border-radius:9px; display:flex;align-items:center;justify-content:center; color:var(--ink-soft); cursor:pointer; position:relative;}
.icon-btn:hover{ background:var(--surface-2);}
.bell-badge{ position:absolute; top:-4px; right:-4px; background:var(--danger); color:#fff; font-size:10px; font-weight:700; border-radius:50%; width:16px;height:16px; display:flex;align-items:center;justify-content:center;}
.admin-chip{ display:flex; align-items:center; gap:6px; border:1px solid var(--line); border-radius:20px; padding:5px 12px 5px 5px; font-size:12.5px; font-weight:600; color:var(--ink); cursor:pointer; background:var(--surface); white-space:nowrap;}
.avatar{ width:26px;height:26px;border-radius:50%; background:var(--primary-soft); color:var(--primary-dark); display:flex;align-items:center;justify-content:center; flex-shrink:0;}
.content{ padding:20px 28px 48px; overflow-y:auto; display:flex; flex-direction:column; gap:16px;}
.card{ background:var(--surface); border:1px solid var(--line); border-radius:12px; padding:18px; }
.card-title{ font-family:'Barlow Condensed'; font-weight:600; font-size:15px; letter-spacing:.02em; color:var(--ink); margin-bottom:12px; display:flex; align-items:center; gap:6px;}
.card-title.standalone{ margin:2px 0 -6px;}
.card-title-row{ display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; flex-wrap:wrap; gap:8px;}
.card-title-row .card-title{ margin-bottom:0;}
.grid-2{ display:grid; grid-template-columns:1fr 1fr; gap:16px;}
.grid-3{ display:grid; grid-template-columns:repeat(3,1fr); gap:16px;}
.split{ display:grid; grid-template-columns:1fr 320px; gap:16px; align-items:start;}
.kpi-grid{ display:grid; grid-template-columns:repeat(4,1fr); gap:14px;}
.kpi-card{ position:relative; padding:16px 16px 14px;}
.kpi-icon{ color:var(--primary); margin-bottom:10px;}
.kpi-value{ font-family:'Barlow Condensed'; font-weight:700; font-size:23px; line-height:1;}
.kpi-label{ font-size:12px; color:var(--ink-soft); margin-top:4px; font-weight:500;}
.kpi-sub{ font-size:10.5px; color:var(--muted); text-transform:uppercase; letter-spacing:.05em; margin-top:2px;}
.table-card{ padding:16px;}
.table-scroll{ overflow-x:auto;}
.table{ width:100%; border-collapse:collapse; font-size:12.5px;}
.table thead th{ text-align:left; font-family:'Barlow Condensed'; font-weight:600; font-size:11px; text-transform:uppercase; letter-spacing:.04em; color:var(--muted); padding:8px 9px; border-bottom:1px solid var(--line); white-space:nowrap;}
.table tbody td{ padding:9px 9px; border-bottom:1px solid var(--surface-2); vertical-align:middle; white-space:nowrap;}
.table tbody tr{ transition:background .12s;}
.table tbody tr:hover{ background:var(--surface-2);}
.table tbody tr.row-active{ background:var(--primary-soft);}
.table tbody tr.clickable{ cursor:pointer;}
.empty-row{ text-align:center; color:var(--muted); padding:24px !important;}
.filter-bar{ display:flex; gap:8px; flex-wrap:wrap; align-items:center; margin-bottom:12px;}
select{ border:1px solid var(--line); border-radius:8px; padding:6px 10px; font-size:12.5px; background:var(--surface); color:var(--ink-soft); outline:none;}
.result-count{ font-size:11.5px; color:var(--muted); font-weight:500;}
.sku-tag{ display:inline-flex; align-items:center; gap:6px; font-size:12.5px; font-weight:500; color:var(--ink-soft); background:var(--surface-2); border:1px solid var(--line); border-radius:6px; padding:4px 8px;}
.sku-tag.lg{ padding:10px; gap:10px; align-items:flex-start; margin-bottom:14px;}
.swatch{ width:12px;height:12px;border-radius:50%; border:1px solid rgba(0,0,0,.1); flex-shrink:0;}
.swatch.sm{ width:9px;height:9px; margin-right:6px; display:inline-block; vertical-align:middle;}
.intel-name{ font-weight:600; font-size:13px;}
.muted-sm{ color:var(--muted); font-size:11px;}
.badge{ display:inline-block; padding:3px 8px; border-radius:5px; font-size:11px; font-weight:600; letter-spacing:.02em; white-space:nowrap;}
.badge-abc-a{ background:var(--primary-soft); color:var(--primary-dark);}
.badge-abc-b{ background:var(--surface-2); color:var(--ink-soft); border:1px solid var(--line);}
.badge-abc-c{ background:var(--surface-2); color:var(--muted); border:1px solid var(--line);}
.badge-xyz{ background:var(--surface-2); color:var(--ink-soft); border:1px solid var(--line);}
.badge-move-fast{ background:var(--success-soft); color:var(--success);}
.badge-move-medium{ background:var(--primary-soft); color:var(--primary-dark);}
.badge-move-slow{ background:var(--accent-amber-soft); color:var(--accent-amber);}
.badge-move-dead{ background:var(--danger-soft); color:var(--danger);}
.badge-ok{ background:var(--success-soft); color:var(--success);}
.badge-warn{ background:var(--accent-amber-soft); color:var(--accent-amber);}
.badge-danger{ background:var(--danger-soft); color:var(--danger);}
.badge-info{ background:var(--primary-soft); color:var(--primary-dark);}
.intel-card{ position:sticky; top:0; height:fit-content;}
.intel-list{ display:flex; flex-direction:column; gap:2px;}
.intel-row{ display:flex; justify-content:space-between; padding:9px 2px; border-bottom:1px solid var(--surface-2); font-size:12.5px; gap:10px;}
.intel-row span:first-child{ color:var(--muted); flex-shrink:0;}
.intel-value{ font-weight:600; color:var(--ink); text-align:right;}
.intel-row.tone-warn .intel-value{ color:var(--accent-amber);}
.intel-row.tone-danger .intel-value{ color:var(--danger);}
.intel-row.tone-ok .intel-value{ color:var(--success);}
.rack-grid{ display:grid; grid-template-columns:repeat(6,1fr); gap:10px; margin-top:4px;}
.rack-cell{ position:relative; height:76px; border:1.5px solid var(--line); border-radius:8px; background:var(--surface-2); cursor:pointer; overflow:hidden; display:flex; flex-direction:column; justify-content:flex-end; align-items:center; padding-bottom:6px;}
.rack-fill{ position:absolute; bottom:0; left:0; right:0; opacity:.18;}
.rack-code{ font-family:'JetBrains Mono'; font-size:12px; font-weight:600; z-index:1;}
.rack-pct{ font-size:10px; color:var(--muted); z-index:1;}
.legend-row{ display:flex; gap:16px; margin-top:12px; font-size:11px; color:var(--muted); flex-wrap:wrap;}
.legend-row .dot{ margin-right:5px;}
.seg{ display:flex; gap:4px; background:var(--surface-2); padding:3px; border-radius:8px; border:1px solid var(--line);}
.seg-btn{ border:none; background:transparent; padding:6px 12px; font-size:12px; font-weight:600; border-radius:6px; cursor:pointer; color:var(--ink-soft);}
.seg-btn.active{ background:var(--surface); color:var(--primary); box-shadow:0 1px 2px rgba(16,19,28,.08);}
.ai-note{ margin-top:14px; display:flex; gap:8px; align-items:flex-start; background:var(--accent-amber-soft); color:var(--accent-amber); padding:10px 12px; border-radius:8px; font-size:12.5px; font-weight:500;}
.pipeline{ display:flex; align-items:center; justify-content:space-between; gap:4px; padding:6px 0; flex-wrap:wrap;}
.pipeline-step{ display:flex; flex-direction:column; align-items:center; gap:4px; flex:1; min-width:64px;}
.pipeline-icon{ width:38px;height:38px;border-radius:50%; background:var(--primary-soft); color:var(--primary-dark); display:flex;align-items:center;justify-content:center;}
.pipeline-count{ font-family:'Barlow Condensed'; font-weight:700; font-size:19px;}
.pipeline-label{ font-size:11px; color:var(--muted);}
.pipeline-arrow{ color:var(--line); flex-shrink:0;}
.robot-grid{ display:grid; grid-template-columns:repeat(4,1fr); gap:14px;}
.robot-card{ padding:14px;}
.robot-top{ display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;}
.robot-id{ font-weight:600; font-size:13px;}
.status-ok{ background:var(--success-soft); color:var(--success);}
.status-info{ background:var(--primary-soft); color:var(--primary-dark);}
.status-warn{ background:var(--accent-amber-soft); color:var(--accent-amber);}
.status-muted{ background:var(--surface-2); color:var(--muted);}
.battery-row{ display:flex; align-items:center; gap:6px; margin-bottom:10px; color:var(--ink-soft);}
.battery-track{ flex:1; height:6px; background:var(--surface-2); border-radius:4px; overflow:hidden;}
.battery-fill{ height:100%; border-radius:4px;}
.robot-meta{ display:flex; justify-content:space-between; font-size:11.5px; color:var(--muted); padding:3px 0; gap:8px;}
.robot-meta span:last-child{ color:var(--ink-soft); font-weight:500; text-align:right;}
.ai-grid{ display:grid; grid-template-columns:repeat(3,1fr); gap:14px;}
.ai-card{ display:flex; flex-direction:column; gap:8px;}
.ai-icon{ color:var(--primary);}
.ai-text{ font-size:13px; line-height:1.4;}
.ai-reason{ font-size:11.5px; color:var(--muted);}
.btn-ghost{ margin-top:6px; align-self:flex-start; border:1px solid var(--primary); color:var(--primary); background:transparent; padding:6px 12px; border-radius:7px; font-size:11.5px; font-weight:600; cursor:pointer; display:inline-flex; align-items:center; gap:4px;}
.btn-ghost:hover{ background:var(--primary-soft);}
.suggest-banner{ display:flex; align-items:center; gap:8px; background:var(--primary-soft); color:var(--primary-dark); padding:10px 14px; border-radius:8px; font-size:12.5px; margin-top:12px; flex-wrap:wrap;}
.mini-table{ margin-top:10px; display:flex; flex-direction:column; gap:2px;}
.mini-row{ display:flex; justify-content:space-between; font-size:12px; padding:5px 2px; border-bottom:1px solid var(--surface-2); align-items:center;}
.panel-toolbar{ display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:14px; margin-bottom:14px;}
.filter-group{ display:flex; gap:14px; flex-wrap:wrap; align-items:flex-end;}
.filter-field{ display:flex; flex-direction:column; gap:4px;}
.filter-field label{ font-size:10.5px; color:var(--muted); font-weight:700; text-transform:uppercase; letter-spacing:.05em;}
.filter-field select{ min-width:132px;}
.filter-input{ display:flex; align-items:center; gap:6px; border:1px solid var(--line); border-radius:8px; padding:7px 10px; font-size:12.5px; color:var(--ink-soft); background:var(--surface-2); white-space:nowrap;}
.filter-input input[type="date"]{ border:none; background:transparent; outline:none; font-size:12.5px; color:var(--ink-soft); font-family:'Inter'; width:112px; cursor:pointer;}
.date-sep{ color:var(--muted);}
.action-group{ display:flex; gap:10px; flex-wrap:wrap;}
.btn-primary{ display:inline-flex; align-items:center; gap:6px; background:var(--primary); color:#fff; border:none; border-radius:8px; padding:9px 14px; font-size:12.5px; font-weight:600; cursor:pointer; white-space:nowrap;}
.btn-primary:hover{ background:var(--primary-dark);}
.btn-primary:disabled{ opacity:.5; cursor:not-allowed;}
.btn-outline{ display:inline-flex; align-items:center; gap:6px; background:var(--surface); color:var(--primary); border:1px solid var(--primary); border-radius:8px; padding:9px 14px; font-size:12.5px; font-weight:600; cursor:pointer; white-space:nowrap;}
.btn-outline:hover{ background:var(--primary-soft);}
.btn-ghost-plain{ background:transparent; border:1px solid var(--line); color:var(--ink-soft); border-radius:8px; padding:9px 14px; font-size:12.5px; font-weight:600; cursor:pointer;}
.btn-search{ height:34px;}
.mismatch{ color:var(--danger); font-weight:700;}
.processing{ color:var(--primary); font-style:italic; font-size:12px; display:inline-flex; align-items:center; gap:4px;}
.spin{ animation:spin 1s linear infinite;}
@keyframes spin{ to{ transform:rotate(360deg);} }
.cancel-btn{ border:1px solid var(--danger); color:var(--danger); background:transparent; border-radius:6px; padding:4px 8px; font-size:11px; font-weight:600; cursor:pointer;}
.cancel-btn:hover{ background:var(--danger-soft);}
.modal-overlay{ position:fixed; inset:0; background:rgba(16,19,28,.5); display:flex; align-items:center; justify-content:center; z-index:100; padding:20px;}
.modal-box{ background:var(--surface); border-radius:14px; padding:22px; width:460px; max-width:100%; max-height:88vh; overflow-y:auto; box-shadow:0 20px 60px rgba(16,19,28,.28);}
.modal-head{ display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;}
.modal-head h3{ font-family:'Barlow Condensed'; font-size:19px; font-weight:700; margin:0;}
.field{ display:flex; flex-direction:column; gap:5px; margin-bottom:12px;}
.field label{ font-size:12px; font-weight:600; color:var(--ink-soft);}
.field input, .field select, .field textarea{ border:1px solid var(--line); border-radius:8px; padding:8px 10px; font-size:13px; font-family:'Inter'; color:var(--ink); outline:none; width:100%;}
.field input:disabled{ background:var(--surface-2); color:var(--muted);}
.field-row{ display:grid; grid-template-columns:1fr 1fr; gap:12px;}
.sku-select{ font-family:'JetBrains Mono'; font-size:11.5px;}
.modal-actions{ display:flex; justify-content:flex-end; gap:10px; margin-top:16px;}
.modal-warn{ background:var(--danger-soft); color:var(--danger); padding:8px 10px; border-radius:8px; font-size:12px; margin-bottom:12px;}
.modal-ok{ background:var(--success-soft); color:var(--success); padding:8px 10px; border-radius:8px; font-size:12px; margin-top:12px;}
.grid-overview{ display:grid; grid-template-columns:1fr 1.3fr 1fr; gap:16px;}
.overview-grid{ display:grid; grid-template-columns:repeat(3,1fr); gap:12px;}
.overview-stat{ display:flex; flex-direction:column; align-items:flex-start; gap:5px; padding:11px; background:var(--surface-2); border-radius:10px;}
.overview-icon{ color:var(--primary);}
.overview-value{ font-family:'Barlow Condensed'; font-weight:700; font-size:19px;}
.overview-label{ font-size:10.5px; color:var(--muted);}
.ring-stat{ align-items:center;}
.top5-list{ display:flex; flex-direction:column; gap:13px;}
.top5-row{ display:grid; grid-template-columns:120px 1fr 42px; align-items:center; gap:8px; font-size:11.5px;}
.top5-name{ color:var(--ink-soft); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;}
.top5-bar-track{ height:8px; background:var(--surface-2); border-radius:5px; overflow:hidden;}
.top5-bar-fill{ height:100%; background:linear-gradient(90deg,var(--primary),#5B8DEF); border-radius:5px;}
.top5-value{ text-align:right; font-weight:600;}
.grid-analysis{ display:grid; grid-template-columns:1fr 1fr 1.6fr 1fr; gap:16px;}
.legend-list{ display:flex; flex-direction:column; gap:6px; margin-top:8px; font-size:11px; color:var(--ink-soft);}
.legend-item{ display:flex; align-items:center; gap:6px;}
.alert-list{ display:flex; flex-direction:column; gap:10px;}
.alert-row{ display:flex; align-items:center; gap:8px; padding:9px 10px; border-radius:8px; font-size:12px; font-weight:500;}
.alert-row.tone-danger{ background:var(--danger-soft); color:var(--danger);}
.alert-row.tone-warn{ background:var(--accent-amber-soft); color:var(--accent-amber);}
.alert-row.tone-yellow{ background:var(--yellow-soft); color:var(--yellow);}
.alert-row.tone-info{ background:var(--primary-soft); color:var(--primary-dark);}
.platform-tag{ display:inline-block; padding:3px 8px; border-radius:5px; font-size:11px; font-weight:600; white-space:nowrap;}
.dropdown-overlay{ position:fixed; inset:0; z-index:40;}
.notif-panel{ position:absolute; top:calc(100% + 8px); right:0; width:320px; max-height:420px; overflow-y:auto; background:var(--surface); border:1px solid var(--line); border-radius:12px; box-shadow:0 16px 36px rgba(16,19,28,.2); z-index:50; padding:8px;}
.notif-head{ font-family:'Barlow Condensed'; font-weight:700; font-size:13px; padding:8px 10px; color:var(--ink-soft);}
.notif-empty{ padding:18px; text-align:center; color:var(--muted); font-size:12px;}
.notif-row{ display:flex; align-items:flex-start; gap:8px; width:100%; text-align:left; background:transparent; border:none; padding:8px 10px; border-radius:8px; cursor:pointer;}
.notif-row:hover{ background:var(--surface-2);}
.platform-dot{ width:8px;height:8px;border-radius:50%; margin-top:5px; flex-shrink:0;}
.notif-body{ flex:1; min-width:0;}
.notif-title{ font-size:12.5px; font-weight:600; color:var(--ink);}
.notif-sub{ font-size:11.5px; color:var(--muted); margin-top:3px; display:flex; align-items:center; gap:5px; flex-wrap:wrap;}
.notif-time{ font-size:10.5px; color:var(--muted); flex-shrink:0;}
.user-menu{ position:absolute; top:calc(100% + 8px); right:0; width:190px; background:var(--surface); border:1px solid var(--line); border-radius:12px; box-shadow:0 16px 36px rgba(16,19,28,.2); z-index:50; padding:10px;}
.user-menu-name{ font-weight:700; font-size:13px;}
.user-menu-role{ font-size:11px; color:var(--muted); margin-bottom:8px;}
.user-menu-item{ display:flex; align-items:center; gap:8px; width:100%; border:none; background:transparent; padding:8px; border-radius:8px; font-size:12.5px; font-weight:600; cursor:pointer; color:var(--ink-soft);}
.user-menu-item:hover{ background:var(--surface-2);}
.user-menu-item.danger{ color:var(--danger);}
.user-menu-item.danger:hover{ background:var(--danger-soft);}
.login-screen{ flex:1; min-height:100vh; width:100%; display:flex; align-items:center; justify-content:center; background:var(--canvas); padding:20px;}
.login-card{ background:var(--surface); border:1px solid var(--line); border-radius:16px; padding:32px; width:380px; max-width:100%; box-shadow:0 20px 60px rgba(16,19,28,.12);}
.login-brand{ display:flex; align-items:center; gap:9px; margin-bottom:20px;}
.login-card h2{ font-family:'Barlow Condensed'; font-weight:700; font-size:22px; margin:0 0 4px;}
.login-sub{ font-size:12.5px; color:var(--muted); margin:0 0 20px;}
.login-hint{ font-size:11px; color:var(--muted); text-align:center; margin-top:14px;}
@media (max-width: 1180px){
  .grid-overview{ grid-template-columns:1fr; }
  .grid-analysis{ grid-template-columns:1fr 1fr; }
}
@media (max-width: 980px){
  .grid-3{ grid-template-columns:1fr 1fr;}
  .kpi-grid{ grid-template-columns:1fr 1fr;}
  .robot-grid{ grid-template-columns:1fr 1fr;}
  .ai-grid{ grid-template-columns:1fr 1fr;}
  .split{ grid-template-columns:1fr;}
  .overview-grid{ grid-template-columns:repeat(2,1fr);}
}
@media (max-width: 640px){
  .app{ flex-direction:column;}
  .sidebar{ width:100%; flex-direction:row; align-items:center; padding:12px 14px; gap:14px;}
  .sidebar-brand{ border-bottom:none; padding:0; margin:0;}
  .brand-sub{ display:none;}
  .nav{ flex-direction:row; overflow-x:auto; flex:1;}
  .nav-item span{ display:none;}
  .sidebar-foot{ display:none;}
  .grid-2, .grid-3, .kpi-grid, .robot-grid, .ai-grid, .rack-grid, .grid-analysis{ grid-template-columns:1fr 1fr;}
  .content{ padding:16px;}
  .topbar{ padding:14px 16px;}
  .search-box.wide{ width:150px;}
}
`;

/* ============================================================
   GENERIC MODAL
   ============================================================ */
function Modal({ title, onClose, children, width }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" style={width ? { maxWidth: width } : undefined} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose}><X size={16} /></button>
        </div>
        <div>{children}</div>
      </div>
    </div>
  );
}

/* ============================================================
   DEMO ACCOUNTS — fixed username / password pairs for login
   ============================================================ */
const ACCOUNTS = [
  { username: 'admin', password: 'coolmate123', displayName: 'Admin', role: 'Quản trị viên' },
  { username: 'nhanvien', password: 'coolmate123', displayName: 'Nhân viên kho', role: 'Nhân viên kho' },
];

/* ============================================================
   LOGIN SCREEN
   ============================================================ */
function LoginScreen({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const submit = (e) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) { setError('Vui lòng nhập đầy đủ tài khoản và mật khẩu.'); return; }
    const account = ACCOUNTS.find(
      (acc) => acc.username.toLowerCase() === username.trim().toLowerCase() && acc.password === password.trim()
    );
    if (!account) { setError('Sai tài khoản hoặc mật khẩu. Vui lòng thử lại.'); return; }
    setError('');
    onLogin(account);
  };

  return (
    <div className="login-screen">
      <div className="login-card">
        <div className="login-brand">
          <div className="brand-mark">CM</div>
          <div className="brand-text"><span className="brand-name">COOL MATE</span><span className="brand-sub">WMS</span></div>
        </div>
        <h2>Đăng nhập hệ thống</h2>
        <p className="login-sub">Quản lý kho thông minh Coolmate</p>
        <form onSubmit={submit}>
          <div className="field"><label>Tài khoản</label><input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="admin" autoFocus /></div>
          <div className="field"><label>Mật khẩu</label><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" /></div>
          {error && <div className="modal-warn">{error}</div>}
          <button className="btn-primary" type="submit" style={{ width: '100%', justifyContent: 'center', marginTop: 6 }}>Đăng nhập</button>
        </form>
        <div className="login-hint">Tài khoản demo: <strong>admin</strong> / <strong>coolmate123</strong></div>
      </div>
    </div>
  );
}

/* ============================================================
   ADD PRODUCT MODAL — "Thêm hàng hóa"
   ============================================================ */
function AddProductModal({ onClose }) {
  const { addProduct } = useWms();
  const [category, setCategory] = useState(CATEGORIES[0].name);
  const catObj = CATEGORIES.find((c) => c.name === category);
  const [color, setColor] = useState(catObj.colors[0]);
  const [size, setSize] = useState((catObj.sizesOverride || SIZES)[0]);
  const [qty, setQty] = useState(50);
  const [hinhThuc, setHinhThuc] = useState('Nhập lẻ');
  const [warehouse, setWarehouse] = useState('Kho A');
  const [rack, setRack] = useState('A.1.2.4');
  const [note, setNote] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    const c = CATEGORIES.find((c2) => c2.name === category);
    setColor(c.colors[0]);
    setSize((c.sizesOverride || SIZES)[0]);
  }, [category]);

  const submit = () => {
    if (Number(qty) <= 0) return;
    addProduct({ category, color, size, qty: Number(qty), location: rack, warehouse, note, type: hinhThuc });
    setDone(true);
    setTimeout(onClose, 900);
  };

  return (
    <Modal title="Thêm hàng hóa mới" onClose={onClose}>
      <div className="field-row">
        <div className="field">
          <label>Danh mục</label>
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {CATEGORIES.map((c) => <option key={c.code}>{c.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Hình thức nhập</label>
          <select value={hinhThuc} onChange={(e) => setHinhThuc(e.target.value)}>
            <option>Nhập lẻ</option>
            <option>Nhập lô</option>
          </select>
        </div>
      </div>
      <div className="field-row">
        <div className="field">
          <label>Màu</label>
          <select value={color} onChange={(e) => setColor(e.target.value)}>
            {catObj.colors.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Size</label>
          <select value={size} onChange={(e) => setSize(e.target.value)}>
            {(catObj.sizesOverride || SIZES).map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="field-row">
        <div className="field">
          <label>Số lượng nhập</label>
          <input type="number" min="1" value={qty} onChange={(e) => setQty(e.target.value)} />
        </div>
        <div className="field">
          <label>Đơn vị tính</label>
          <input value={catObj.unit} disabled />
        </div>
      </div>
      <div className="field-row">
        <div className="field">
          <label>Kho</label>
          <select value={warehouse} onChange={(e) => setWarehouse(e.target.value)}>
            {WAREHOUSES.map((w) => <option key={w}>{w}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Vị trí kệ</label>
          <input value={rack} onChange={(e) => setRack(e.target.value)} placeholder="VD: A.1.2.4" />
        </div>
      </div>
      <div className="field">
        <label>Ghi chú</label>
        <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
      {done && <div className="modal-ok">Đã thêm hàng hóa vào kho.</div>}
      <div className="modal-actions">
        <button className="btn-ghost-plain" onClick={onClose}>Hủy</button>
        <button className="btn-primary" onClick={submit}>Lưu hàng hóa</button>
      </div>
    </Modal>
  );
}

/* ============================================================
   DISPATCH ROBOT MODAL — "Điều khiển Robot đi lấy hàng"
   ============================================================ */
function DispatchRobotModal({ onClose }) {
  const { robots, skus, dispatchRobot } = useWms();
  const idleRobots = robots.filter((r) => r.status === 'Rảnh');
  const [type, setType] = useState('Xuất lẻ');
  const [robotId, setRobotId] = useState(idleRobots[0]?.id || '');
  const [skuId, setSkuId] = useState(skus[0]?.id);
  const [qty, setQty] = useState(1);
  const [location, setLocation] = useState('A.1.2.4');
  const [q, setQ] = useState('');
  const [sent, setSent] = useState(false);

  const filteredSkus = useMemo(() => skus.filter((s) =>
    s.sku.toLowerCase().includes(q.toLowerCase()) || s.category.toLowerCase().includes(q.toLowerCase())
  ).slice(0, 40), [skus, q]);

  const chosenSku = skus.find((s) => s.id === Number(skuId));
  const overStock = type.startsWith('Xuất') && chosenSku && Number(qty) > chosenSku.stock;
  const canSubmit = robotId && chosenSku && Number(qty) > 0 && !overStock;

  const submit = () => {
    if (!canSubmit) return;
    dispatchRobot({ type, robotId, skuId: Number(skuId), qty: Number(qty), location });
    setSent(true);
    setTimeout(onClose, 900);
  };

  return (
    <Modal title="Điều khiển Robot đi lấy hàng" onClose={onClose} width={520}>
      {idleRobots.length === 0 && (
        <div className="modal-warn">Hiện không có Robot nào đang rảnh. Vui lòng thử lại sau ít phút.</div>
      )}
      <div className="field-row">
        <div className="field">
          <label>Loại thao tác</label>
          <select value={type} onChange={(e) => setType(e.target.value)}>
            <option>Xuất lẻ</option>
            <option>Nhập lẻ</option>
            <option>Xuất lô</option>
            <option>Nhập lô</option>
          </select>
        </div>
        <div className="field">
          <label>Chọn Robot</label>
          <select value={robotId} onChange={(e) => setRobotId(e.target.value)}>
            <option value="">— Chọn robot —</option>
            {idleRobots.map((r) => <option key={r.id} value={r.id}>{r.id} · Pin {r.battery}%</option>)}
          </select>
        </div>
      </div>
      <div className="field">
        <label>Tìm sản phẩm (SKU hoặc danh mục)</label>
        <input placeholder="VD: CM-TSH hoặc Áo Thun..." value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="field">
        <label>Chọn sản phẩm</label>
        <select className="sku-select" value={skuId} onChange={(e) => setSkuId(e.target.value)} size={5}>
          {filteredSkus.map((s) => (
            <option key={s.id} value={s.id}>{s.sku} — {s.category} {s.color} {s.size} (tồn: {s.stock})</option>
          ))}
        </select>
      </div>
      <div className="field-row">
        <div className="field">
          <label>Số lượng</label>
          <input type="number" min="1" value={qty} onChange={(e) => setQty(e.target.value)} />
        </div>
        <div className="field">
          <label>Vị trí kệ</label>
          <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="VD: A.1.2.4" />
        </div>
      </div>
      {overStock && <div className="modal-warn">Số lượng xuất vượt quá tồn kho hiện có ({chosenSku.stock}).</div>}
      {sent && <div className="modal-ok">Đã giao nhiệm vụ cho robot {robotId}.</div>}
      <div className="modal-actions">
        <button className="btn-ghost-plain" onClick={onClose}>Hủy</button>
        <button className="btn-primary" disabled={!canSubmit} onClick={submit}><Bot size={14} />Giao nhiệm vụ</button>
      </div>
    </Modal>
  );
}

/* ============================================================
   CREATE ORDER MODAL — "Tạo đơn hàng"
   ============================================================ */
function CreateOrderModal({ onClose }) {
  const { skus, createOrder } = useWms();
  const [platform, setPlatform] = useState(PLATFORMS[0]);
  const [customer, setCustomer] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [items, setItems] = useState([{ skuId: skus[0]?.id, qty: 1 }]);
  const [note, setNote] = useState('');
  const [done, setDone] = useState(false);

  const updateItem = (idx, patch) => setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  const addItemRow = () => setItems((prev) => [...prev, { skuId: skus[0]?.id, qty: 1 }]);
  const removeItemRow = (idx) => setItems((prev) => prev.filter((_, i) => i !== idx));

  const canSubmit = customer.trim() && address.trim() && items.length > 0 && items.every((it) => it.qty > 0);

  const submit = () => {
    if (!canSubmit) return;
    createOrder({ platform, customer, phone, address, items, note });
    setDone(true);
    setTimeout(onClose, 900);
  };

  return (
    <Modal title="Tạo đơn hàng mới" onClose={onClose} width={560}>
      <div className="field-row">
        <div className="field">
          <label>Sàn bán hàng</label>
          <select value={platform} onChange={(e) => setPlatform(e.target.value)}>
            {PLATFORMS.map((p) => <option key={p}>{p}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Số điện thoại</label>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="09xxxxxxxx" />
        </div>
      </div>
      <div className="field"><label>Tên khách hàng</label><input value={customer} onChange={(e) => setCustomer(e.target.value)} placeholder="Nguyễn Văn A" /></div>
      <div className="field"><label>Địa chỉ giao hàng</label><input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Số nhà, đường, quận..." /></div>

      <div className="field">
        <label>Sản phẩm</label>
        {items.map((it, idx) => (
          <div className="field-row" key={idx} style={{ marginBottom: 8, gridTemplateColumns: '1fr 70px 32px', alignItems: 'center' }}>
            <select value={it.skuId} onChange={(e) => updateItem(idx, { skuId: Number(e.target.value) })}>
              {skus.slice(0, 150).map((s) => <option key={s.id} value={s.id}>{s.sku} — {s.category} {s.color} {s.size}</option>)}
            </select>
            <input type="number" min="1" value={it.qty} onChange={(e) => updateItem(idx, { qty: Number(e.target.value) })} />
            {items.length > 1 ? <button className="icon-btn" onClick={() => removeItemRow(idx)}><X size={14} /></button> : <span />}
          </div>
        ))}
        <button className="btn-ghost" onClick={addItemRow}><Plus size={12} />Thêm sản phẩm</button>
      </div>

      <div className="field"><label>Ghi chú</label><textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} /></div>
      {done && <div className="modal-ok">Đã tạo đơn hàng thành công.</div>}
      <div className="modal-actions">
        <button className="btn-ghost-plain" onClick={onClose}>Hủy</button>
        <button className="btn-primary" disabled={!canSubmit} onClick={submit}>Tạo đơn hàng</button>
      </div>
    </Modal>
  );
}

/* ============================================================
   TRANSACTIONS PANEL — table matching the reference screenshot
   ============================================================ */
function TransactionsPanel({ fixedDirection }) {
  const { transactions, cancelTransaction, search } = useWms();
  const [loaiHang, setLoaiHang] = useState('Tất cả');
  const [trangThai, setTrangThai] = useState('Tất cả');
  const [hinhThuc, setHinhThuc] = useState('Tất cả');
  const [kho, setKho] = useState('Tất cả');
  const [fromDate, setFromDate] = useState('2026-07-01');
  const [toDate, setToDate] = useState('2026-07-25');
  const [showAdd, setShowAdd] = useState(false);
  const [showDispatch, setShowDispatch] = useState(false);

  const categories = useMemo(() => ['Tất cả', ...CATEGORIES.map((c) => c.name)], []);

  const filtered = useMemo(() => transactions.filter((t) => (
    (!fixedDirection || t.type.startsWith(fixedDirection)) &&
    (loaiHang === 'Tất cả' || t.category === loaiHang) &&
    (trangThai === 'Tất cả' || t.status === trangThai) &&
    (hinhThuc === 'Tất cả' || t.type.toLowerCase().includes(hinhThuc.toLowerCase())) &&
    (kho === 'Tất cả' || t.warehouse === kho) &&
    (!t.date || !fromDate || t.date >= fromDate) &&
    (!t.date || !toDate || t.date <= toDate) &&
    (!search || t.sku.toLowerCase().includes(search.toLowerCase()) || t.skuName.toLowerCase().includes(search.toLowerCase()) || t.palletCode.toLowerCase().includes(search.toLowerCase()) || t.robotCode.toLowerCase().includes(search.toLowerCase()))
  )), [transactions, fixedDirection, loaiHang, trangThai, hinhThuc, kho, fromDate, toDate, search]);

  return (
    <div className="card table-card">
      <div className="panel-toolbar">
        <div className="filter-group">
          <div className="filter-field">
            <label>Thời gian</label>
            <div className="filter-input">
              <Calendar size={13} />
              <input type="date" value={fromDate} max={toDate} onChange={(e) => setFromDate(e.target.value)} />
              <span className="date-sep">–</span>
              <input type="date" value={toDate} min={fromDate} onChange={(e) => setToDate(e.target.value)} />
            </div>
          </div>
          <div className="filter-field">
            <label>Loại hàng</label>
            <select value={loaiHang} onChange={(e) => setLoaiHang(e.target.value)}>
              {categories.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div className="filter-field">
            <label>Hình thức</label>
            <select value={hinhThuc} onChange={(e) => setHinhThuc(e.target.value)}>
              <option>Tất cả</option>
              <option>Lẻ</option>
              <option>Lô</option>
            </select>
          </div>
          <div className="filter-field">
            <label>Tình trạng</label>
            <select value={trangThai} onChange={(e) => setTrangThai(e.target.value)}>
              {['Tất cả', 'Đang xử lý', 'Hoàn thành', 'Đã hủy'].map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div className="filter-field">
            <label>Kho</label>
            <select value={kho} onChange={(e) => setKho(e.target.value)}>
              {['Tất cả', 'Kho A', 'Kho B'].map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <span className="result-count">{filtered.length} kết quả</span>
        </div>
        <div className="action-group">
          <button className="btn-outline" onClick={() => setShowAdd(true)}><Plus size={14} />Thêm hàng hóa</button>
          <button className="btn-primary" onClick={() => setShowDispatch(true)}><Bot size={14} />Điều khiển Robot</button>
        </div>
      </div>
      <div className="table-scroll">
        <table className="table">
          <thead>
            <tr>
              <th>#</th><th>Ngày</th><th>Thời gian</th><th>Robot/Code</th><th>Mã pallet</th><th>Mã SKU</th><th>Tên SKU</th>
              <th>Vị trí</th><th>DVT</th><th>SL yêu cầu</th><th>SL thực nhận</th><th>Loại hàng</th>
              <th>Dự báo nhu cầu (30 ngày)</th><th>Dự báo nhập thêm</th><th>Trạng thái</th>
              <th>Hủy bỏ lúc</th><th>Hoàn thành lúc</th><th></th>
            </tr>
          </thead>
          <tbody>
            {filtered.slice(0, 30).map((t, i) => (
              <tr key={t.id}>
                <td className="mono">{i + 1}</td>
                <td className="mono">{t.date || '–'}</td>
                <td className="mono">{t.time}</td>
                <td className="mono">{t.robotCode}</td>
                <td className="mono">{t.palletCode}</td>
                <td className="mono">{t.sku}</td>
                <td>{t.skuName}</td>
                <td className="mono">{t.location}</td>
                <td>{t.unit}</td>
                <td className="mono">{t.qtyRequested}</td>
                <td className={`mono ${t.qtyReceived !== null && t.qtyReceived !== t.qtyRequested ? 'mismatch' : ''}`}>
                  {t.qtyReceived === null ? <Loader2 size={13} className="spin" /> : t.qtyReceived}
                </td>
                <td>{t.category}</td>
                <td className="mono">{t.forecast30.toLocaleString('vi-VN')}</td>
                <td className="mono">{t.forecastReorder.toLocaleString('vi-VN')}</td>
                <td><span className={`badge ${t.type.startsWith('Xuất') ? 'badge-info' : 'badge-warn'}`}>{t.type}</span></td>
                <td>{t.cancelledAt || '–'}</td>
                <td>{t.completedAt || (t.status === 'Đang xử lý' ? <span className="processing"><Loader2 size={11} className="spin" />Đang xử lý</span> : '–')}</td>
                <td>{t.status === 'Đang xử lý' && <button className="cancel-btn" onClick={() => cancelTransaction(t.id)}>Hủy</button>}</td>
              </tr>
            ))}
            {filtered.length === 0 && <tr><td colSpan={17} className="empty-row">Không có dữ liệu phù hợp với bộ lọc hiện tại</td></tr>}
          </tbody>
        </table>
      </div>
      {showAdd && <AddProductModal onClose={() => setShowAdd(false)} />}
      {showDispatch && <DispatchRobotModal onClose={() => setShowDispatch(false)} />}
    </div>
  );
}

/* ============================================================
   ORDERS VIEW — "Đơn hàng"
   ============================================================ */
function OrdersView() {
  const { orders, assignRobotToOrder, cancelOrder } = useWms();
  const [platformFilter, setPlatformFilter] = useState('Tất cả');
  const [statusFilter, setStatusFilter] = useState('Tất cả');
  const [showCreate, setShowCreate] = useState(false);

  const filtered = useMemo(() => orders.filter((o) => (
    (platformFilter === 'Tất cả' || o.platform === platformFilter) &&
    (statusFilter === 'Tất cả' || o.status === statusFilter)
  )), [orders, platformFilter, statusFilter]);

  return (
    <div className="card table-card">
      <div className="panel-toolbar">
        <div className="filter-group">
          <div className="filter-field">
            <label>Sàn</label>
            <select value={platformFilter} onChange={(e) => setPlatformFilter(e.target.value)}>
              <option>Tất cả</option>
              {PLATFORMS.map((p) => <option key={p}>{p}</option>)}
            </select>
          </div>
          <div className="filter-field">
            <label>Trạng thái</label>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option>Tất cả</option>
              {ORDER_STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <span className="result-count">{filtered.length} đơn hàng</span>
        </div>
        <div className="action-group">
          <button className="btn-primary" onClick={() => setShowCreate(true)}><Plus size={14} />Tạo đơn hàng</button>
        </div>
      </div>
      <div className="table-scroll">
        <table className="table">
          <thead>
            <tr><th>Mã đơn</th><th>Sàn</th><th>Khách hàng</th><th>SĐT</th><th>Sản phẩm</th><th>SL</th><th>Robot</th><th>Trạng thái</th><th>Tạo lúc</th><th></th></tr>
          </thead>
          <tbody>
            {filtered.map((o) => (
              <tr key={o.id}>
                <td className="mono">{o.code}</td>
                <td><span className="platform-tag" style={{ background: `${PLATFORM_COLOR[o.platform]}1A`, color: PLATFORM_COLOR[o.platform] }}>{o.platform}</span></td>
                <td>{o.customer}</td>
                <td className="mono">{o.phone}</td>
                <td>{o.items.map((it) => it.name).join(', ')}</td>
                <td className="mono">{o.totalQty}</td>
                <td className="mono">{o.robotCode}</td>
                <td><span className={`badge ${ORDER_STATUS_BADGE[o.status]}`}>{o.status}</span></td>
                <td className="mono">{o.createdAt}</td>
                <td>
                  {o.status === 'Chờ xử lý' && <button className="btn-outline" style={{ padding: '4px 8px', fontSize: 11 }} onClick={() => assignRobotToOrder(o.id)}><Bot size={12} />Giao Robot</button>}
                  {['Chờ xử lý', 'Đang lấy hàng'].includes(o.status) && <button className="cancel-btn" style={{ marginLeft: 6 }} onClick={() => cancelOrder(o.id)}>Hủy</button>}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && <tr><td colSpan={10} className="empty-row">Không có đơn hàng phù hợp</td></tr>}
          </tbody>
        </table>
      </div>
      {showCreate && <CreateOrderModal onClose={() => setShowCreate(false)} />}
    </div>
  );
}

/* ============================================================
   SMALL SUB-COMPONENTS
   ============================================================ */
function IntelRow({ label, value, tone }) {
  return (
    <div className={`intel-row ${tone ? `tone-${tone}` : ''}`}>
      <span>{label}</span>
      <span className="intel-value">{value}</span>
    </div>
  );
}

function ProductIntelligence({ sku }) {
  if (!sku) return null;
  return (
    <div className="card intel-card">
      <div className="card-title">Thông tin sản phẩm</div>
      <div className="sku-tag lg">
        <span className="swatch" style={{ background: COLOR_HEX[sku.color] || '#999' }} />
        <div>
          <div className="intel-name">{sku.category} · {sku.color} · {sku.size}</div>
          <div className="mono muted-sm">{sku.sku}</div>
        </div>
      </div>
      <div className="intel-list">
        <IntelRow label="Mức tồn kho" value={`${sku.stock} ${sku.unit || 'sp'}`} />
        <IntelRow label="Tỷ lệ bán ra" value={`${sku.sellThrough}%`} />
        <IntelRow label="Vòng quay tồn kho" value={`${sku.turnover}x`} />
        <IntelRow label="Số ngày tồn kho" value={`${sku.doi} ngày`} />
        <IntelRow label="Phân loại ABC / XYZ" value={`${sku.abc} / ${sku.xyz}`} />
        <IntelRow
          label="Đề xuất nhập thêm"
          value={sku.stock < 40 ? `Nhập thêm ${Math.max(50, Math.round(sku.sold30 * 1.5))}` : 'Chưa cần nhập'}
          tone={sku.stock < 40 ? 'warn' : 'ok'}
        />
        <IntelRow
          label="Rủi ro tồn kho lâu ngày"
          value={sku.moving === 'Dead' ? 'Cao' : sku.moving === 'Slow' ? 'Trung bình' : 'Thấp'}
          tone={sku.moving === 'Dead' ? 'danger' : sku.moving === 'Slow' ? 'warn' : 'ok'}
        />
      </div>
    </div>
  );
}

function Topbar({ view, setView, search, setSearch }) {
  const { orders, currentUser, currentRole, logout } = useWms();
  const [showNotif, setShowNotif] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const pendingOrders = orders.filter((o) => o.status === 'Chờ xử lý');
  const recentOrders = [...orders].sort((a, b) => b.id - a.id).slice(0, 8);

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button className="icon-btn hide-desktop"><Menu size={18} /></button>
        <h1>{TITLES[view]}</h1>
      </div>
      <div className="topbar-right">
        <div className="search-box wide">
          <Search size={14} />
          <input placeholder="Tìm SKU, tên hàng, mã pallet, robot..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <label className="date-btn">
          <Calendar size={14} />
          <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} />
        </label>

        <div style={{ position: 'relative' }}>
          <button className="icon-btn" onClick={() => { setShowNotif((v) => !v); setShowUserMenu(false); }}>
            <Bell size={18} />
            {pendingOrders.length > 0 && <span className="bell-badge">{pendingOrders.length}</span>}
          </button>
          {showNotif && (
            <>
              <div className="dropdown-overlay" onClick={() => setShowNotif(false)} />
              <div className="notif-panel">
                <div className="notif-head">Đơn hàng theo sàn — mới nhất</div>
                {recentOrders.length === 0 && <div className="notif-empty">Chưa có đơn hàng nào</div>}
                {recentOrders.map((o) => (
                  <button key={o.id} className="notif-row" onClick={() => { setView('orders'); setShowNotif(false); }}>
                    <span className="platform-dot" style={{ background: PLATFORM_COLOR[o.platform] }} />
                    <div className="notif-body">
                      <div className="notif-title">{o.code} · {o.platform}</div>
                      <div className="notif-sub">{o.customer} <span className={`badge ${ORDER_STATUS_BADGE[o.status]}`}>{o.status}</span></div>
                    </div>
                    <span className="notif-time">{o.createdAt}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        <div style={{ position: 'relative' }}>
          <div className="admin-chip" onClick={() => { setShowUserMenu((v) => !v); setShowNotif(false); }}>
            <div className="avatar"><UserCircle2 size={20} /></div>{currentUser}<ChevronDown size={14} />
          </div>
          {showUserMenu && (
            <>
              <div className="dropdown-overlay" onClick={() => setShowUserMenu(false)} />
              <div className="user-menu">
                <div className="user-menu-name">{currentUser}</div>
                <div className="user-menu-role">{currentRole}</div>
                <button className="user-menu-item danger" onClick={() => { logout(); setShowUserMenu(false); }}><LogOut size={14} />Đăng xuất</button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

function statusClass(s) {
  return s === 'Đang hoạt động' ? 'ok' : s === 'Đang sạc' ? 'info' : s === 'Rảnh' ? 'muted' : 'warn';
}

function OverviewStat({ icon: Icon, value, label }) {
  return (
    <div className="overview-stat">
      <Icon size={16} strokeWidth={1.8} className="overview-icon" />
      <div className="overview-value">{value}</div>
      <div className="overview-label">{label}</div>
    </div>
  );
}

function RingStat({ pct, label }) {
  const r = 22, c = 2 * Math.PI * r;
  const offset = c - (Math.min(100, pct) / 100) * c;
  return (
    <div className="overview-stat ring-stat">
      <svg width="56" height="56" viewBox="0 0 56 56">
        <circle cx="28" cy="28" r={r} fill="none" stroke="var(--line)" strokeWidth="6" />
        <circle cx="28" cy="28" r={r} fill="none" stroke="var(--success)" strokeWidth="6"
          strokeDasharray={c} strokeDashoffset={offset} strokeLinecap="round" transform="rotate(-90 28 28)" />
        <text x="28" y="32" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--ink)">{pct}%</text>
      </svg>
      <div className="overview-label">{label}</div>
    </div>
  );
}

function AlertRow({ tone, text }) {
  const icon = tone === 'danger' ? <XCircle size={15} /> : tone === 'warn' ? <AlertTriangle size={15} /> : tone === 'yellow' ? <Clock size={15} /> : <Snowflake size={15} />;
  return <div className={`alert-row tone-${tone}`}>{icon}<span>{text}</span></div>;
}

/* ============================================================
   VIEW: DASHBOARD
   ============================================================ */
function DashboardView() {
  const { skus } = useWms();
  const [flowRange, setFlowRange] = useState(7);
  const [forecastSkuId, setForecastSkuId] = useState(skus[5]?.id);

  const totalSkuCount = skus.length;
  const totalStock = skus.reduce((a, s) => a + s.stock, 0);
  const totalValue = skus.reduce((a, s) => a + s.stock * s.price, 0);
  const avgFill = Math.round(
    ([...RACKS['Kho A'], ...RACKS['Kho B']].reduce((a, r) => a + r.fill, 0)) / (RACKS['Kho A'].length + RACKS['Kho B'].length)
  );

  const top5 = useMemo(() => [...skus].sort((a, b) => b.sold30 - a.sold30).slice(0, 5), [skus]);
  const maxTop5 = top5[0]?.sold30 || 1;

  const abcAgg = useMemo(() => {
    const total = skus.length || 1;
    const counts = { A: 0, B: 0, C: 0 };
    skus.forEach((s) => { counts[s.abc] = (counts[s.abc] || 0) + 1; });
    return ['A', 'B', 'C'].map((k) => ({ name: k, value: counts[k], pct: Math.round((counts[k] / total) * 100) }));
  }, [skus]);

  const xyzAgg = useMemo(() => {
    const total = skus.length || 1;
    const counts = { X: 0, Y: 0, Z: 0 };
    skus.forEach((s) => { counts[s.xyz] = (counts[s.xyz] || 0) + 1; });
    return [
      { name: 'X (Ổn định)', value: counts.X, pct: Math.round((counts.X / total) * 100) },
      { name: 'Y (Trung bình)', value: counts.Y, pct: Math.round((counts.Y / total) * 100) },
      { name: 'Z (Biến động cao)', value: counts.Z, pct: Math.round((counts.Z / total) * 100) },
    ];
  }, [skus]);

  const forecastSku = skus.find((s) => s.id === forecastSkuId) || skus[0];
  const forecastSeries = useMemo(() => buildDemandSeries(forecastSku), [forecastSku]);

  const lowStockCount = skus.filter((s) => s.stock < 40).length;
  const overStockCount = skus.filter((s) => s.stock > 250).length;
  const deadStockCount = skus.filter((s) => s.moving === 'Dead').length;

  return (
    <>
      <TransactionsPanel />

      <div className="grid-overview">
        <div className="card">
          <div className="card-title">Tổng quan kho</div>
          <div className="overview-grid">
            <OverviewStat icon={Boxes} value={totalSkuCount} label="Tổng SKU" />
            <OverviewStat icon={Package} value={totalStock.toLocaleString('vi-VN')} label="Tổng số lượng tồn" />
            <OverviewStat icon={Percent} value={`${(totalValue / 1e9).toFixed(2)} tỷ`} label="Giá trị tồn kho" />
            <OverviewStat icon={ArrowDownCircle} value={215} label="Đơn nhập hôm nay" />
            <OverviewStat icon={ArrowUpCircle} value={342} label="Đơn xuất hôm nay" />
            <RingStat pct={avgFill} label="Tỷ lệ lấp đầy kho" />
          </div>
        </div>

        <div className="card">
          <div className="card-title-row">
            <div className="card-title">Nhập / Xuất theo ngày</div>
            <select value={flowRange} onChange={(e) => setFlowRange(Number(e.target.value))}>
              <option value={7}>7 ngày qua</option>
              <option value={14}>14 ngày qua</option>
            </select>
          </div>
          <ResponsiveContainer width="100%" height={210}>
            <LineChart data={dailyFlow.slice(-flowRange)}>
              <CartesianGrid stroke="var(--line)" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: 'var(--muted)' }} axisLine={{ stroke: 'var(--line)' }} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--muted)' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid var(--line)', fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="Nhập" stroke="#1447E6" strokeWidth={2} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="Xuất" stroke="#12805C" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <div className="card-title">Top 5 sản phẩm bán chạy</div>
          <div className="top5-list">
            {top5.map((s) => (
              <div className="top5-row" key={s.id}>
                <span className="top5-name">{s.category} {s.color} - {s.size}</span>
                <div className="top5-bar-track"><div className="top5-bar-fill" style={{ width: `${(s.sold30 / maxTop5) * 100}%` }} /></div>
                <span className="top5-value mono">{s.sold30.toLocaleString('vi-VN')}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid-analysis">
        <div className="card">
          <div className="card-title">ABC Analysis (giá trị)</div>
          <ResponsiveContainer width="100%" height={160}>
            <PieChart>
              <Pie data={abcAgg} dataKey="value" nameKey="name" innerRadius={38} outerRadius={62} paddingAngle={2}>
                {abcAgg.map((e, i) => <Cell key={i} fill={['#D92D20', '#E8590C', '#12805C'][i]} />)}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid var(--line)', fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="legend-list">
            {abcAgg.map((e, i) => (
              <div className="legend-item" key={i}><span className="swatch sm" style={{ background: ['#D92D20', '#E8590C', '#12805C'][i] }} />{e.name} ({e.pct}% SKU)</div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-title">XYZ Analysis (biến động)</div>
          <ResponsiveContainer width="100%" height={160}>
            <PieChart>
              <Pie data={xyzAgg} dataKey="value" nameKey="name" innerRadius={38} outerRadius={62} paddingAngle={2}>
                {xyzAgg.map((e, i) => <Cell key={i} fill={['#12805C', '#1447E6', '#E8590C'][i]} />)}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid var(--line)', fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="legend-list">
            {xyzAgg.map((e, i) => (
              <div className="legend-item" key={i}><span className="swatch sm" style={{ background: ['#12805C', '#1447E6', '#E8590C'][i] }} />{e.name} ({e.pct}%)</div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-title-row">
            <div className="card-title">Dự báo nhu cầu (30 ngày tới)</div>
            <select value={forecastSkuId} onChange={(e) => setForecastSkuId(Number(e.target.value))}>
              {skus.slice(0, 60).map((s) => <option key={s.id} value={s.id}>{s.category} {s.color} - {s.size}</option>)}
            </select>
          </div>
          <ResponsiveContainer width="100%" height={160}>
            <LineChart data={forecastSeries}>
              <CartesianGrid stroke="var(--line)" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: 'var(--muted)' }} axisLine={{ stroke: 'var(--line)' }} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: 'var(--muted)' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid var(--line)', fontSize: 12 }} />
              <Line type="monotone" dataKey="actual" stroke="#1447E6" strokeWidth={2} dot={{ r: 2 }} connectNulls />
              <Line type="monotone" dataKey="forecast" stroke="#8A93A6" strokeDasharray="5 4" strokeWidth={2} dot={{ r: 2 }} connectNulls />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <div className="card-title">Cảnh báo</div>
          <div className="alert-list">
            <AlertRow tone="danger" text={`${lowStockCount} SKU sắp hết hàng`} />
            <AlertRow tone="warn" text={`${overStockCount} SKU vượt quá tồn tối đa`} />
            <AlertRow tone="yellow" text="7 SKU cần kiểm tra hạn khuyến mãi (≤ 15 ngày)" />
            <AlertRow tone="info" text={`${deadStockCount} SKU tồn kho > 90 ngày`} />
          </div>
        </div>
      </div>
    </>
  );
}

function NhapKhoView() { return <TransactionsPanel fixedDirection="Nhập" />; }
function XuatKhoView() { return <TransactionsPanel fixedDirection="Xuất" />; }

/* ============================================================
   VIEW: PRODUCTS / TỒN KHO (catalog + Product Intelligence)
   ============================================================ */
function ProductsView() {
  const { skus } = useWms();
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState('Tất cả');
  const [color, setColor] = useState('Tất cả');
  const [moving, setMoving] = useState('Tất cả');
  const [selected, setSelected] = useState(null);
  const [showAdd, setShowAdd] = useState(false);

  useEffect(() => { if (!selected && skus.length) setSelected(skus[0]); }, [skus, selected]);

  const filtered = useMemo(() => skus.filter((s) => (
    (cat === 'Tất cả' || s.category === cat) &&
    (color === 'Tất cả' || s.color === color) &&
    (moving === 'Tất cả' || s.moving === moving) &&
    (s.sku.toLowerCase().includes(search.toLowerCase()) || s.category.toLowerCase().includes(search.toLowerCase()))
  )), [skus, search, cat, color, moving]);

  return (
    <div className="split">
      <div className="card table-card">
        <div className="filter-bar">
          <div className="search-box">
            <Search size={14} />
            <input placeholder="Tìm theo SKU, danh mục..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select value={cat} onChange={(e) => setCat(e.target.value)}>
            <option>Tất cả</option>
            {CATEGORIES.map((c) => <option key={c.code}>{c.name}</option>)}
          </select>
          <select value={color} onChange={(e) => setColor(e.target.value)}>
            <option>Tất cả</option>
            {Object.keys(COLOR_WEIGHTS).map((c) => <option key={c}>{c}</option>)}
          </select>
          <select value={moving} onChange={(e) => setMoving(e.target.value)}>
            <option value="Tất cả">Tất cả</option>
            {['Fast', 'Medium', 'Slow', 'Dead'].map((m) => <option key={m} value={m}>{MOVING_VI[m]}</option>)}
          </select>
          <span className="result-count">{filtered.length} SKU</span>
          <button className="btn-outline" onClick={() => setShowAdd(true)}><Plus size={14} />Thêm hàng hóa</button>
        </div>
        <div className="table-scroll">
          <table className="table">
            <thead>
              <tr>
                <th>SKU</th><th>Danh mục</th><th>Màu / Size</th><th>Tồn kho</th>
                <th>ABC</th><th>XYZ</th><th>Tốc độ bán</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => (
                <tr key={s.id} className={`clickable ${selected?.id === s.id ? 'row-active' : ''}`} onClick={() => setSelected(s)}>
                  <td><span className="mono">{s.sku}</span></td>
                  <td>{s.category}</td>
                  <td>
                    <span className="sku-tag">
                      <span className="swatch" style={{ background: COLOR_HEX[s.color] || '#999' }} />
                      {s.color} · {s.size}
                    </span>
                  </td>
                  <td className="mono">{s.stock}</td>
                  <td><span className={`badge badge-abc-${s.abc.toLowerCase()}`}>{s.abc}</span></td>
                  <td><span className="badge badge-xyz">{s.xyz}</span></td>
                  <td><span className={`badge badge-move-${s.moving.toLowerCase()}`}>{MOVING_VI[s.moving]}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <ProductIntelligence sku={selected} />
      {showAdd && <AddProductModal onClose={() => setShowAdd(false)} />}
    </div>
  );
}

/* ============================================================
   VIEW: LOẠI HÀNG
   ============================================================ */
function CategoriesView() {
  const { skus } = useWms();
  const rows = CATEGORIES.map((cat) => {
    const items = skus.filter((s) => s.category === cat.name);
    return {
      ...cat,
      count: items.length,
      stock: items.reduce((a, s) => a + s.stock, 0),
      revenue: items.reduce((a, s) => a + s.sold30 * s.price, 0),
    };
  });
  return (
    <div className="card">
      <div className="card-title">Danh sách loại hàng</div>
      <div className="table-scroll">
        <table className="table">
          <thead><tr><th>Mã</th><th>Loại hàng</th><th>Chất liệu</th><th>DVT</th><th>Số SKU</th><th>Tổng tồn</th><th>Doanh thu 30 ngày (ước tính)</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.code}>
                <td className="mono">{r.code}</td><td>{r.name}</td><td>{r.material}</td><td>{r.unit}</td>
                <td className="mono">{r.count}</td><td className="mono">{r.stock.toLocaleString('vi-VN')}</td>
                <td className="mono">{r.revenue.toLocaleString('vi-VN')} đ</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ============================================================
   VIEW: WAREHOUSE LOCATION
   ============================================================ */
function LocationView() {
  const [wh, setWh] = useState('Kho A');
  const [selRack, setSelRack] = useState(RACKS['Kho A'][0]);
  const racks = RACKS[wh];
  return (
    <div className="split">
      <div className="card">
        <div className="card-title-row">
          <div className="card-title">Sơ đồ vị trí kho</div>
          <div className="seg">
            {WAREHOUSES.map((w) => (
              <button key={w} className={`seg-btn ${wh === w ? 'active' : ''}`} onClick={() => { setWh(w); setSelRack(RACKS[w][0]); }}>{w}</button>
            ))}
          </div>
        </div>
        <div className="rack-grid">
          {racks.map((r) => (
            <button
              key={r.rack}
              className="rack-cell"
              style={{ borderColor: r.fill > 85 ? 'var(--danger)' : r.fill > 60 ? 'var(--accent-amber)' : 'var(--line)' }}
              onClick={() => setSelRack(r)}
            >
              <div className="rack-fill" style={{ height: `${r.fill}%`, background: r.fill > 85 ? 'var(--danger)' : r.fill > 60 ? 'var(--accent-amber)' : 'var(--primary)' }} />
              <span className="rack-code">{r.rack}</span>
              <span className="rack-pct">{r.fill}%</span>
            </button>
          ))}
        </div>
        <div className="legend-row">
          <span><i className="dot" style={{ background: 'var(--primary)' }} /> Bình thường (&lt;60%)</span>
          <span><i className="dot" style={{ background: 'var(--accent-amber)' }} /> Gần đầy (60–85%)</span>
          <span><i className="dot" style={{ background: 'var(--danger)' }} /> Đầy tải (&gt;85%)</span>
        </div>
      </div>
      <div className="card intel-card">
        <div className="card-title">Chi tiết kệ {selRack.rack}</div>
        <div className="intel-list">
          <IntelRow label="Kho" value={wh} />
          <IntelRow label="Sức chứa đã dùng" value={`${selRack.fill}%`} tone={selRack.fill > 85 ? 'danger' : selRack.fill > 60 ? 'warn' : 'ok'} />
          <IntelRow label="Số pallet" value={selRack.pallets} />
          <IntelRow label="SKU đại diện" value={selRack.sku} />
          <IntelRow label="Cấu trúc" value="Kệ → 4 Tầng → 5 Ô" />
        </div>
        {selRack.fill > 85 && (
          <div className="ai-note">
            <AlertTriangle size={14} /> Đề xuất chuyển bớt hàng sang kệ trống gần nhất.
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   VIEW: ROBOT & PICKING
   ============================================================ */
const PIPELINE = [
  { label: 'Đơn hàng', count: 342, icon: Package },
  { label: 'Robot', count: 128, icon: Bot },
  { label: 'Nhân viên', count: 96, icon: Users },
  { label: 'Picking', count: 214, icon: ClipboardList },
  { label: 'Packing', count: 187, icon: Boxes },
  { label: 'Shipping', count: 156, icon: Truck },
];

function RobotView() {
  const { robots, transactions } = useWms();
  const [showDispatch, setShowDispatch] = useState(false);
  return (
    <>
      <div className="card">
        <div className="card-title-row">
          <div className="card-title">Luồng xử lý đơn hàng (Picking Pipeline)</div>
          <button className="btn-primary" onClick={() => setShowDispatch(true)}><Bot size={14} />Điều khiển Robot</button>
        </div>
        <div className="pipeline">
          {PIPELINE.map((p, i) => {
            const Icon = p.icon;
            return (
              <React.Fragment key={p.label}>
                <div className="pipeline-step">
                  <div className="pipeline-icon"><Icon size={16} /></div>
                  <div className="pipeline-count">{p.count}</div>
                  <div className="pipeline-label">{p.label}</div>
                </div>
                {i < PIPELINE.length - 1 && <ChevronRight className="pipeline-arrow" size={16} />}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      <div className="card-title standalone">Đội robot ({robots.length})</div>
      <div className="robot-grid">
        {robots.map((r) => (
          <div className="card robot-card" key={r.id}>
            <div className="robot-top">
              <span className="mono robot-id">{r.id}</span>
              <span className={`badge status-${statusClass(r.status)}`}>{r.status}</span>
            </div>
            <div className="battery-row">
              <Battery size={14} />
              <div className="battery-track"><div className="battery-fill" style={{ width: `${r.battery}%`, background: r.battery < 25 ? 'var(--danger)' : 'var(--success)' }} /></div>
              <span className="mono">{r.battery}%</span>
            </div>
            <div className="robot-meta"><span>Nhiệm vụ</span><span>{r.task}</span></div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card-title">Lịch sử nhập / xuất robot (mới nhất)</div>
        <div className="table-scroll">
          <table className="table">
            <thead><tr><th>Giờ</th><th>Robot</th><th>Thao tác</th><th>SKU</th><th>Vị trí</th><th>SL</th><th>Trạng thái</th></tr></thead>
            <tbody>
              {transactions.slice(0, 16).map((t) => (
                <tr key={t.id}>
                  <td className="mono">{t.time}</td>
                  <td className="mono">{t.robotCode}</td>
                  <td><span className={`badge ${t.type.startsWith('Xuất') ? 'badge-info' : 'badge-warn'}`}>{t.type}</span></td>
                  <td className="mono">{t.sku}</td>
                  <td className="mono">{t.location}</td>
                  <td className="mono">{t.qtyRequested}</td>
                  <td><span className={`badge ${t.status === 'Hoàn thành' ? 'badge-ok' : t.status === 'Đã hủy' ? 'badge-danger' : 'badge-warn'}`}>{t.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {showDispatch && <DispatchRobotModal onClose={() => setShowDispatch(false)} />}
    </>
  );
}

/* ============================================================
   VIEW: INVENTORY CHECK
   ============================================================ */
function InventoryView() {
  const [tab, setTab] = useState('Theo SKU');
  const filtered = INVENTORY_SESSIONS.filter((s) => s.type === tab);
  const rows = filtered.length ? filtered : INVENTORY_SESSIONS;
  return (
    <div className="card">
      <div className="card-title-row">
        <div className="card-title">Kiểm kê kho</div>
        <div className="seg">
          {['Theo SKU', 'Theo khu vực', 'Theo Robot', 'Theo Pallet'].map((t) => (
            <button key={t} className={`seg-btn ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>{t}</button>
          ))}
        </div>
      </div>
      <div className="table-scroll">
        <table className="table">
          <thead><tr><th>Phiên kiểm kê</th><th>Đối tượng</th><th>Ngày</th><th>Độ chính xác</th><th>Sai lệch</th><th>Nhân viên</th></tr></thead>
          <tbody>
            {rows.map((s) => (
              <tr key={s.id}>
                <td className="mono">#{String(s.id).padStart(4, '0')}</td>
                <td className="mono">{s.ref}</td>
                <td className="mono">{s.date}</td>
                <td><span className={`badge ${s.accuracy > 98 ? 'badge-ok' : 'badge-warn'}`}>{s.accuracy}%</span></td>
                <td className="mono">{s.discrepancy}</td>
                <td>{s.staff}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ============================================================
   VIEW: AI FORECAST (standalone page)
   ============================================================ */
function ForecastView() {
  const { skus } = useWms();
  const [selSkuId, setSelSkuId] = useState(skus[10]?.id);
  const selSku = skus.find((s) => s.id === selSkuId) || skus[0];
  const series = useMemo(() => buildDemandSeries(selSku), [selSku]);
  const suggestedQty = Math.max(50, Math.round(selSku.sold30 * 1.6));
  const catColors = (CATEGORIES.find((c) => c.name === selSku.category) || {}).colors || [selSku.color];
  const sizeDist = SIZES.map((sz, i) => ({ name: sz, value: SIZE_WEIGHTS[i] }));
  const colorDist = catColors.map((c) => ({ name: c, value: COLOR_WEIGHTS[c] || 20 }));
  const colorTotal = colorDist.reduce((a, c) => a + c.value, 0);

  return (
    <>
      <div className="card">
        <div className="card-title-row">
          <div className="card-title">Dự báo nhu cầu theo SKU</div>
          <select value={selSkuId} onChange={(e) => setSelSkuId(Number(e.target.value))}>
            {skus.slice(0, 60).map((s) => <option key={s.id} value={s.id}>{s.sku} — {s.category} {s.color} {s.size}</option>)}
          </select>
        </div>
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={series}>
            <CartesianGrid stroke="var(--line)" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--muted)' }} axisLine={{ stroke: 'var(--line)' }} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: 'var(--muted)' }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid var(--line)', fontSize: 12 }} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Line type="monotone" dataKey="actual" name="Thực tế" stroke="#1447E6" strokeWidth={2} connectNulls dot={{ r: 3 }} />
            <Line type="monotone" dataKey="forecast" name="Dự báo" stroke="#E8590C" strokeDasharray="5 4" strokeWidth={2} connectNulls dot={{ r: 3 }} />
          </LineChart>
        </ResponsiveContainer>
        <div className="suggest-banner">
          <Sparkles size={16} />
          <span>Đề xuất nhập thêm <strong>{suggestedQty}</strong> sản phẩm cho <span className="mono">{selSku.sku}</span> trong đợt nhập tới.</span>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-title">Size Forecast · {selSku.category}</div>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={sizeDist} dataKey="value" nameKey="name" innerRadius={44} outerRadius={70} paddingAngle={2}>
                {sizeDist.map((e, i) => <Cell key={i} fill={CHART_PALETTE[i % CHART_PALETTE.length]} />)}
              </Pie>
              <Tooltip formatter={(v) => `${v}%`} contentStyle={{ borderRadius: 8, border: '1px solid var(--line)', fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="mini-table">
            {sizeDist.map((s, i) => (
              <div className="mini-row" key={i}>
                <span>{s.name}</span>
                <span className="mono">{Math.round((suggestedQty * s.value) / 100)} sp</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <div className="card-title">Color Forecast · {selSku.category}</div>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={colorDist} dataKey="value" nameKey="name" innerRadius={44} outerRadius={70} paddingAngle={2}>
                {colorDist.map((e, i) => <Cell key={i} fill={COLOR_HEX[e.name] || '#999'} stroke={e.name === 'Trắng' ? 'var(--line)' : 'none'} />)}
              </Pie>
              <Tooltip formatter={(v) => `${((v / colorTotal) * 100).toFixed(0)}%`} contentStyle={{ borderRadius: 8, border: '1px solid var(--line)', fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="mini-table">
            {colorDist.map((c, i) => (
              <div className="mini-row" key={i}>
                <span><span className="swatch sm" style={{ background: COLOR_HEX[c.name] || '#999' }} />{c.name}</span>
                <span className="mono">{Math.round((suggestedQty * c.value) / colorTotal)} sp</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

/* ============================================================
   VIEW: ALERTS ("Cảnh báo")
   ============================================================ */
function AlertsView() {
  const { skus } = useWms();
  const low = [...skus].filter((s) => s.stock < 40).sort((a, b) => a.stock - b.stock).slice(0, 12);
  const over = [...skus].filter((s) => s.stock > 250).sort((a, b) => b.stock - a.stock).slice(0, 12);
  const dead = skus.filter((s) => s.moving === 'Dead').slice(0, 12);
  return (
    <>
      <div className="grid-3">
        <div className="card kpi-card"><XCircle size={18} className="kpi-icon" /><div className="kpi-value">{low.length}</div><div className="kpi-label">SKU sắp hết hàng</div></div>
        <div className="card kpi-card"><AlertTriangle size={18} className="kpi-icon" /><div className="kpi-value">{over.length}</div><div className="kpi-label">SKU vượt tồn tối đa</div></div>
        <div className="card kpi-card"><Snowflake size={18} className="kpi-icon" /><div className="kpi-value">{dead.length}</div><div className="kpi-label">SKU tồn kho &gt; 90 ngày</div></div>
      </div>
      <div className="grid-2">
        <div className="card">
          <div className="card-title">Sắp hết hàng</div>
          <div className="table-scroll"><table className="table"><thead><tr><th>SKU</th><th>Tồn</th><th>Bán 30 ngày</th></tr></thead>
            <tbody>{low.map((s) => (<tr key={s.id}><td className="mono">{s.sku}</td><td className="mono">{s.stock}</td><td className="mono">{s.sold30}</td></tr>))}</tbody>
          </table></div>
        </div>
        <div className="card">
          <div className="card-title">Vượt quá tồn tối đa</div>
          <div className="table-scroll"><table className="table"><thead><tr><th>SKU</th><th>Tồn</th><th>Bán 30 ngày</th></tr></thead>
            <tbody>{over.map((s) => (<tr key={s.id}><td className="mono">{s.sku}</td><td className="mono">{s.stock}</td><td className="mono">{s.sold30}</td></tr>))}</tbody>
          </table></div>
        </div>
      </div>
      <div className="card-title standalone">Đề xuất điều chuyển hàng hóa</div>
      <div className="ai-grid">
        {TRANSFER_SUGGESTIONS.map((t) => (
          <div className="card ai-card" key={t.id}>
            <ArrowRightLeft size={18} className="ai-icon" />
            <div className="ai-text">Chuyển <strong>{t.qty}</strong> sản phẩm từ <strong>{t.from}</strong> → <strong>{t.to}</strong></div>
            <div className="ai-reason">{t.reason}</div>
            <button className="btn-ghost">Áp dụng đề xuất</button>
          </div>
        ))}
      </div>
      <div className="card">
        <div className="card-title"><Flame size={14} /> Dead Stock tham khảo</div>
        <div className="table-scroll">
          <table className="table">
            <thead><tr><th>SKU</th><th>Không bán</th><th>Tồn</th><th>Đề xuất</th></tr></thead>
            <tbody>
              {DEAD_STOCK.map((s) => (
                <tr key={s.id}>
                  <td className="mono">{s.sku}</td>
                  <td className="mono">{s.daysNoSale} ngày</td>
                  <td className="mono">{s.stock}</td>
                  <td><span className="badge badge-danger">Sale {30 + (s.id % 3) * 5}%</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

/* ============================================================
   VIEW: REPORTS
   ============================================================ */
function ReportsView() {
  return (
    <>
      <div className="kpi-grid">
        <div className="card kpi-card"><CheckCircle2 size={18} className="kpi-icon" /><div className="kpi-value">96.8%</div><div className="kpi-label">Tỷ lệ hoàn thành đơn</div></div>
        <div className="card kpi-card"><AlertTriangle size={18} className="kpi-icon" /><div className="kpi-value">1.6%</div><div className="kpi-label">Tỷ lệ sai sót Picking</div></div>
        <div className="card kpi-card"><Clock size={18} className="kpi-icon" /><div className="kpi-value">4.2 phút</div><div className="kpi-label">TG xử lý Robot / đơn</div></div>
        <div className="card kpi-card"><Users size={18} className="kpi-icon" /><div className="kpi-value">{EMPLOYEES.length}</div><div className="kpi-label">Nhân viên hoạt động</div></div>
      </div>
      <div className="grid-3">
        <div className="card">
          <div className="card-title">Doanh thu theo danh mục (triệu đ)</div>
          <ResponsiveContainer width="100%" height={230}>
            <BarChart data={revenueByCategory}>
              <CartesianGrid stroke="var(--line)" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'var(--muted)' }} axisLine={{ stroke: 'var(--line)' }} tickLine={false} interval={0} angle={-20} textAnchor="end" height={50} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--muted)' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid var(--line)', fontSize: 12 }} />
              <Bar dataKey="doanhthu" fill="#1447E6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="card">
          <div className="card-title">Doanh thu theo màu (triệu đ)</div>
          <ResponsiveContainer width="100%" height={230}>
            <BarChart data={revenueByColor}>
              <CartesianGrid stroke="var(--line)" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'var(--muted)' }} axisLine={{ stroke: 'var(--line)' }} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--muted)' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid var(--line)', fontSize: 12 }} />
              <Bar dataKey="doanhthu" radius={[4, 4, 0, 0]}>
                {revenueByColor.map((e, i) => <Cell key={i} fill={COLOR_HEX[e.name] || '#999'} stroke={e.name === 'Trắng' ? 'var(--line)' : 'none'} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="card">
          <div className="card-title">Doanh thu theo size (triệu đ)</div>
          <ResponsiveContainer width="100%" height={230}>
            <BarChart data={revenueBySize}>
              <CartesianGrid stroke="var(--line)" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--muted)' }} axisLine={{ stroke: 'var(--line)' }} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--muted)' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid var(--line)', fontSize: 12 }} />
              <Bar dataKey="doanhthu" fill="#5B8DEF" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="card">
        <div className="card-title">Hiệu suất nhân viên</div>
        <div className="table-scroll">
          <table className="table">
            <thead><tr><th>Nhân viên</th><th>Đơn xử lý</th><th>Độ chính xác</th><th>TG trung bình</th></tr></thead>
            <tbody>
              {EMPLOYEES.map((e, i) => (
                <tr key={i}>
                  <td>{e.name}</td>
                  <td className="mono">{e.orders}</td>
                  <td><span className={`badge ${e.accuracy > 97 ? 'badge-ok' : 'badge-warn'}`}>{e.accuracy}%</span></td>
                  <td className="mono">{e.avgTime}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

/* ============================================================
   VIEW: KPIs (expanded)
   ============================================================ */
function KPIsView() {
  const { robots, orders } = useWms();
  const busy = robots.filter((r) => r.status === 'Đang hoạt động').length;
  const util = robots.length ? Math.round((busy / robots.length) * 100) : 0;

  const totalOrders = orders.length;
  const doneOrders = orders.filter((o) => o.status === 'Hoàn thành').length;
  const pendingOrders = orders.filter((o) => o.status === 'Chờ xử lý').length;
  const processingOrders = orders.filter((o) => o.status === 'Đang lấy hàng' || o.status === 'Đang giao').length;

  const byPlatform = PLATFORMS.map((p) => ({ name: p, value: orders.filter((o) => o.platform === p).length }));
  const byStatus = ORDER_STATUSES.map((s) => ({ name: s, value: orders.filter((o) => o.status === s).length })).filter((x) => x.value > 0);
  const statusColors = { 'Chờ xử lý': '#E8590C', 'Đang lấy hàng': '#1447E6', 'Đang giao': '#5B8DEF', 'Hoàn thành': '#12805C', 'Đã hủy': '#D92D20' };

  return (
    <>
      <div className="kpi-grid">
        <div className="card kpi-card"><CheckCircle2 size={18} className="kpi-icon" /><div className="kpi-value">96.8%</div><div className="kpi-label">Tỷ lệ hoàn thành đơn</div></div>
        <div className="card kpi-card"><AlertTriangle size={18} className="kpi-icon" /><div className="kpi-value">1.6%</div><div className="kpi-label">Tỷ lệ sai sót Picking</div></div>
        <div className="card kpi-card"><Clock size={18} className="kpi-icon" /><div className="kpi-value">4.2 phút</div><div className="kpi-label">TG xử lý Robot / đơn</div></div>
        <div className="card kpi-card"><Bot size={18} className="kpi-icon" /><div className="kpi-value">{util}%</div><div className="kpi-label">Hiệu suất sử dụng Robot</div></div>
      </div>
      <div className="kpi-grid">
        <div className="card kpi-card"><Package size={18} className="kpi-icon" /><div className="kpi-value">{totalOrders}</div><div className="kpi-label">Tổng đơn hàng</div></div>
        <div className="card kpi-card"><CheckCircle2 size={18} className="kpi-icon" /><div className="kpi-value">{doneOrders}</div><div className="kpi-label">Đơn đã hoàn thành</div></div>
        <div className="card kpi-card"><Clock size={18} className="kpi-icon" /><div className="kpi-value">{processingOrders}</div><div className="kpi-label">Đơn đang xử lý</div></div>
        <div className="card kpi-card"><AlertTriangle size={18} className="kpi-icon" /><div className="kpi-value">{pendingOrders}</div><div className="kpi-label">Đơn chờ xử lý</div></div>
      </div>
      <div className="grid-2">
        <div className="card">
          <div className="card-title">Đơn hàng theo sàn</div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={byPlatform}>
              <CartesianGrid stroke="var(--line)" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'var(--muted)' }} axisLine={{ stroke: 'var(--line)' }} tickLine={false} interval={0} angle={-15} textAnchor="end" height={50} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--muted)' }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid var(--line)', fontSize: 12 }} />
              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                {byPlatform.map((e, i) => <Cell key={i} fill={PLATFORM_COLOR[e.name]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="card">
          <div className="card-title">Trạng thái đơn hàng</div>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={byStatus} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={2}>
                {byStatus.map((e, i) => <Cell key={i} fill={statusColors[e.name]} />)}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid var(--line)', fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </>
  );
}

/* ============================================================
   VIEW: SETTINGS
   ============================================================ */
function SettingsView() {
  const [saved, setSaved] = useState(false);
  return (
    <div className="card" style={{ maxWidth: 520 }}>
      <div className="card-title">Cài đặt kho</div>
      <div className="field"><label>Tên kho chính</label><input defaultValue="Coolmate Warehouse - Bình Dương" /></div>
      <div className="field-row">
        <div className="field"><label>Ngưỡng tồn tối thiểu (SKU)</label><input type="number" defaultValue={40} /></div>
        <div className="field"><label>Ngưỡng tồn tối đa (SKU)</label><input type="number" defaultValue={250} /></div>
      </div>
      <div className="field"><label>Số robot tối đa hoạt động cùng lúc</label><input type="number" defaultValue={6} /></div>
      <button className="btn-primary" onClick={() => setSaved(true)}>Lưu cài đặt</button>
      {saved && <div className="modal-ok">Đã lưu cài đặt thành công.</div>}
    </div>
  );
}

/* ============================================================
   APP SHELL
   ============================================================ */
export default function App() {
  const [authed, setAuthed] = useState(false);
  const [currentUser, setCurrentUser] = useState('Admin');
  const [currentRole, setCurrentRole] = useState('Quản trị viên');
  const [view, setView] = useState('dashboard');
  const [skus, setSkus] = useState(SKUS_INITIAL);
  const [robots, setRobots] = useState(ROBOTS_INITIAL);
  const [transactions, setTransactions] = useState(TRANSACTIONS_INITIAL);
  const [orders, setOrders] = useState(ORDERS_INITIAL);
  const [search, setSearch] = useState('');

  function addProduct({ category, color, size, qty, location, warehouse, note, type }) {
    const cat = CATEGORIES.find((c) => c.name === category);
    const newId = (skus.length ? Math.max(...skus.map((s) => s.id)) : 0) + 1;
    const skuCode = `CM-${cat.code}-${color.slice(0, 2).toUpperCase()}-${size}-${String(newId).padStart(3, '0')}`;
    const newSku = {
      id: newId, sku: skuCode, category: cat.name, code: cat.code, color, size,
      material: cat.material || '', season: cat.season || 'Basic', gender: 'Nam', price: cat.price,
      stock: qty, sold30: 0, daysNoSale: 0, revenue: 0, abc: 'C', xyz: 'Z', moving: 'Slow',
      sellThrough: 0, turnover: 0, doi: 999, unit: cat.unit || 'Cái',
    };
    setSkus((prev) => [newSku, ...prev]);
    const time = nowStr();
    const today = new Date().toISOString().slice(0, 10);
    const txId = (transactions.length ? Math.max(...transactions.map((t) => t.id)) : 0) + 1;
    setTransactions((prev) => [{
      id: txId, time, date: today, robotCode: '—', palletCode: 'P' + randInt(1, 20), sku: skuCode,
      skuName: `${cat.name} ${color} - ${size}`, location, unit: cat.unit || 'Cái',
      qtyRequested: qty, qtyReceived: qty, category: cat.name, forecast30: 0, forecastReorder: 0,
      type: type || 'Nhập lẻ', status: 'Hoàn thành', cancelledAt: null, completedAt: time, warehouse,
    }, ...prev]);
    void note;
  }

  function dispatchRobot({ type, robotId, skuId, qty, location }) {
    const robot = robots.find((r) => r.id === robotId);
    const sku = skus.find((s) => s.id === skuId);
    if (!robot || !sku || qty <= 0) return;
    if (type.startsWith('Xuất') && qty > sku.stock) return;
    const palletCode = 'P' + randInt(1, 20);
    const time = nowStr();
    const today = new Date().toISOString().slice(0, 10);
    const txId = (transactions.length ? Math.max(...transactions.map((t) => t.id)) : 0) + 1;

    setRobots((prev) => prev.map((r) => (r.id === robotId ? { ...r, status: 'Đang hoạt động', task: `${type.startsWith('Nhập') ? 'Nhập hàng' : 'Lấy hàng'} ${location}` } : r)));
    setTransactions((prev) => [{
      id: txId, time, date: today, robotCode: robot.id, palletCode, sku: sku.sku, skuName: `${sku.category} ${sku.color} - ${sku.size}`,
      location, unit: sku.unit, qtyRequested: qty, qtyReceived: null, category: sku.category,
      forecast30: sku.sold30, forecastReorder: Math.max(50, Math.round(sku.sold30 * 1.5)),
      type, status: 'Đang xử lý', cancelledAt: null, completedAt: null,
      warehouse: location.startsWith('B') ? 'Kho B' : 'Kho A',
    }, ...prev]);

    setTimeout(() => {
      let stillActive = false;
      setTransactions((prev) => prev.map((t) => {
        if (t.id === txId && t.status === 'Đang xử lý') {
          stillActive = true;
          return { ...t, status: 'Hoàn thành', qtyReceived: qty, completedAt: nowStr() };
        }
        return t;
      }));
      setRobots((prev) => prev.map((r) => (r.id === robotId && r.status === 'Đang hoạt động') ? { ...r, status: 'Rảnh', task: '—', battery: Math.max(5, r.battery - randInt(1, 3)) } : r));
      setSkus((prev) => stillActive ? prev.map((s) => (s.id === skuId ? { ...s, stock: type.startsWith('Nhập') ? s.stock + qty : Math.max(0, s.stock - qty) } : s)) : prev);
    }, 4200);
  }

  function cancelTransaction(id) {
    const t = transactions.find((tx) => tx.id === id);
    if (!t || t.status !== 'Đang xử lý') return;
    setTransactions((prev) => prev.map((tx) => (tx.id === id ? { ...tx, status: 'Đã hủy', cancelledAt: nowStr() } : tx)));
    if (t.robotCode && t.robotCode !== '—') {
      setRobots((prev) => prev.map((r) => (r.id === t.robotCode ? { ...r, status: 'Rảnh', task: '—' } : r)));
    }
  }

  function createOrder({ platform, customer, phone, address, items, note }) {
    const orderId = (orders.length ? Math.max(...orders.map((o) => o.id)) : 0) + 1;
    const detailedItems = items.map((it) => {
      const s = skus.find((x) => x.id === it.skuId);
      return { sku: s ? s.sku : '', name: s ? `${s.category} ${s.color} - ${s.size}` : '', qty: it.qty };
    });
    const newOrder = {
      id: orderId, code: 'DH' + String(1000 + orderId), platform, customer, phone, address,
      items: detailedItems, totalQty: detailedItems.reduce((a, it) => a + it.qty, 0),
      status: 'Chờ xử lý', robotCode: '—', createdAt: nowStr(), note,
    };
    setOrders((prev) => [newOrder, ...prev]);
  }

  function assignRobotToOrder(orderId) {
    const order = orders.find((o) => o.id === orderId);
    const robot = robots.find((r) => r.status === 'Rảnh');
    if (!order || !robot) return;
    setRobots((prev) => prev.map((r) => (r.id === robot.id ? { ...r, status: 'Đang hoạt động', task: `Lấy đơn ${order.code}` } : r)));
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: 'Đang lấy hàng', robotCode: robot.id } : o)));

    setTimeout(() => {
      setOrders((prev) => prev.map((o) => (o.id === orderId && o.status === 'Đang lấy hàng') ? { ...o, status: 'Đang giao' } : o));
      setRobots((prev) => prev.map((r) => (r.id === robot.id && r.status === 'Đang hoạt động') ? { ...r, status: 'Rảnh', task: '—' } : r));

      setTimeout(() => {
        setOrders((prev) => prev.map((o) => (o.id === orderId && o.status === 'Đang giao') ? { ...o, status: 'Hoàn thành' } : o));
      }, 4000);
    }, 3500);
  }

  function cancelOrder(orderId) {
    const order = orders.find((o) => o.id === orderId);
    if (!order || !['Chờ xử lý', 'Đang lấy hàng'].includes(order.status)) return;
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: 'Đã hủy' } : o)));
    if (order.robotCode && order.robotCode !== '—') {
      setRobots((prev) => prev.map((r) => (r.id === order.robotCode ? { ...r, status: 'Rảnh', task: '—' } : r)));
    }
  }

  const ctxValue = {
    skus, setSkus, robots, setRobots, transactions, setTransactions, orders, setOrders,
    addProduct, dispatchRobot, cancelTransaction, createOrder, assignRobotToOrder, cancelOrder,
    search, currentUser, currentRole, logout: () => setAuthed(false),
  };

  return (
    <div className="app">
      <style>{CSS}</style>
      {!authed ? (
        <LoginScreen onLogin={(account) => { setAuthed(true); setCurrentUser(account.displayName); setCurrentRole(account.role); }} />
      ) : (
        <WmsContext.Provider value={ctxValue}>
          <aside className="sidebar">
            <div className="sidebar-brand">
              <div className="brand-mark">CM</div>
              <div className="brand-text">
                <span className="brand-name">COOL MATE</span>
                <span className="brand-sub">WMS</span>
              </div>
            </div>
            <nav className="nav">
              {NAV.map((item) => {
                const Icon = item.icon;
                return (
                  <button key={item.key} className={`nav-item ${view === item.key ? 'active' : ''}`} onClick={() => setView(item.key)}>
                    <Icon size={17} strokeWidth={1.8} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="sidebar-foot">
              <div className="foot-row"><span>Kho A</span><span className="dot dot-ok" /></div>
              <div className="foot-row"><span>Kho B</span><span className="dot dot-ok" /></div>
              <div className="foot-row"><span>Robot Fleet</span><span className="dot dot-warn" /></div>
            </div>
          </aside>
          <main className="main">
            <Topbar view={view} setView={setView} search={search} setSearch={setSearch} />
            <div className="content">
              {view === 'dashboard' && <DashboardView />}
              {view === 'orders' && <OrdersView />}
              {view === 'nhapkho' && <NhapKhoView />}
              {view === 'xuatkho' && <XuatKhoView />}
              {view === 'tonkho' && <ProductsView />}
              {view === 'products' && <ProductsView />}
              {view === 'categories' && <CategoriesView />}
              {view === 'forecast' && <ForecastView />}
              {view === 'reports' && <ReportsView />}
              {view === 'alerts' && <AlertsView />}
              {view === 'inventory' && <InventoryView />}
              {view === 'location' && <LocationView />}
              {view === 'robot' && <RobotView />}
              {view === 'kpis' && <KPIsView />}
              {view === 'settings' && <SettingsView />}
            </div>
          </main>
        </WmsContext.Provider>
      )}
    </div>
  );
}

/* 用户端原型交互逻辑：纯前端状态驱动，无服务端 */
(function () {
  'use strict';

  var DB = window.MOCK;
  var app = document.getElementById('app');
  var tabbar = document.getElementById('tabbar');
  var overlay = document.getElementById('overlay');

  function TAG(id) { var t = DB.tags.filter(function (x) { return x.id === id; })[0]; return t ? t.name : ''; }
  function AREA(id) { var a = DB.areas.filter(function (x) { return x.id === id; })[0]; return a ? a.name : '未归属'; }
  function CAT(id) { var c = DB.categories.filter(function (x) { return x.id === id; })[0]; return c ? c.name : '未分类'; }
  function DISH(id) { return DB.dishes.filter(function (x) { return x.id === id; })[0]; }
  function COOK(id) { return DB.cookDishes.filter(function (x) { return x.id === id; })[0]; }
  function TUT(id) { return DB.tutorials.filter(function (x) { return x.id === id; })[0]; }
  function SHOP(id) { return DB.shops.filter(function (x) { return x.id === id; })[0]; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function uid(p) { return p + Date.now().toString(36) + Math.floor(Math.random() * 1000); }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function today() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayShort() { var d = new Date(); return pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function hue(seed) { var h = 0; String(seed).split('').forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) % 360; }); return h; }
  function grad(seed) {
    var h = hue(seed);
    return 'background:linear-gradient(140deg,hsl(' + h + ',46%,27%),hsl(' + ((h + 30) % 360) + ',58%,13%))';
  }

  var state = {
    page: 'draw',
    params: {},
    stack: [],
    loggedIn: false,
    user: { nickname: '豆豆', avatar: '🐱', password: '' },
    loc: { mode: 'gps', areaId: 'a1', lastAreaId: 'a1' },
    drawMode: 'order',
    cond: 'any',
    customText: '',
    parsed: null,
    parsing: false,
    parseError: '',
    drawing: false,
    result: null,
    prefs: [],
    myPostIds: ['v12', 'v13', 'v14'],
    history: {
      shops: [{ id: 's1', at: '12-04' }, { id: 's10', at: '12-02' }],
      tutorials: [{ id: 'v5', at: '12-03' }, { id: 'v3', at: '12-01' }]
    },
    historyTab: 'shop',
    toast: '',
    toastTimer: null,
    sheet: null,
    modal: null,
    mallTab: 'shop',
    mallCat: 'all',
    search: '',
    searchTut: '',
    tutForm: { video: null, title: '', emoji: '🍳', dishName: '', tags: [] }
  };

  /* ---------------- 数据筛选 ---------------- */
  function shopsInRange() {
    return DB.shops.filter(function (s) {
      if (s.status !== 'active') return false;
      return state.loc.mode === 'gps' ? s.distanceKm <= 3 : s.areaId === state.loc.areaId;
    });
  }

  function orderCandidates() {
    var shops = shopsInRange();
    var ids = {};
    shops.forEach(function (s) { ids[s.id] = true; });
    var dishIds = {};
    DB.shopDishes.forEach(function (sd) {
      if (sd.status === 'active' && ids[sd.shopId]) dishIds[sd.dishId] = true;
    });
    return DB.dishes.filter(function (d) { return d.status === 'active' && dishIds[d.id]; });
  }

  function shopsWithDish(dishId) {
    var shops = shopsInRange();
    var out = [];
    DB.shopDishes.forEach(function (sd) {
      if (sd.dishId !== dishId || sd.status !== 'active') return;
      var shop = shops.filter(function (s) { return s.id === sd.shopId; })[0];
      if (shop) out.push({ shop: shop, link: sd.link });
    });
    return out.sort(function (a, b) { return a.shop.distanceKm - b.shop.distanceKm; });
  }

  function approvedTutorials(cookDishId) {
    return DB.tutorials.filter(function (t) { return t.cookDishId === cookDishId && t.status === 'approved'; });
  }

  function cookCandidates() {
    return DB.cookDishes.filter(function (d) {
      return d.status === 'active' && approvedTutorials(d.id).length > 0;
    });
  }

  function currentConditions() {
    if (state.cond === 'any') return { tagIds: [], excludes: [], label: '任意' };
    if (state.cond === 'pref') {
      var tags = [], ex = [];
      state.prefs.forEach(function (p) {
        p.tags.forEach(function (t) { if (tags.indexOf(t) < 0) tags.push(t); });
        p.excludes.forEach(function (x) { if (ex.indexOf(x) < 0) ex.push(x); });
      });
      return { tagIds: tags, excludes: ex, label: state.prefs.length ? '偏好：' + state.prefs.map(function (p) { return p.text; }).join('；') : '未设置偏好' };
    }
    if (!state.parsed) return { tagIds: [], excludes: [], label: '自定义' };
    return { tagIds: state.parsed.tags, excludes: state.parsed.excludes, label: '自定义：' + state.parsed.text };
  }

  function applyFilter(list, cond) {
    if (!cond.tagIds.length && !cond.excludes.length) return list;
    return list.filter(function (d) {
      var hitTag = cond.tagIds.length === 0 || cond.tagIds.some(function (t) { return d.tags.indexOf(t) >= 0; });
      var hitEx = cond.excludes.some(function (k) {
        if (d.name.indexOf(k) >= 0) return true;
        return d.tags.some(function (t) { return TAG(t).indexOf(k) >= 0; });
      });
      return hitTag && !hitEx;
    });
  }

  /* ---------------- 自定义描述解析（规则模拟 AI） ---------------- */
  var RULES = [
    { tags: ['t4'], words: ['拔牙', '牙疼', '牙痛', '只能吃软', '流食'], label: '拔牙后' },
    { tags: ['t1'], words: ['减脂', '减肥', '低卡', '热量', '瘦'], label: '减脂' },
    { tags: ['t2'], words: ['增肌', '健身', '蛋白', '练'], label: '增肌' },
    { tags: ['t3'], words: ['生病', '感冒', '发烧', '不舒服', '养胃', '清淡'], label: '生病' }
  ];
  var EXCLUDES = ['香菜', '辣', '油腻', '海鲜', '牛肉', '牛奶', '鸡蛋'];

  function parseText(text) {
    var tags = [], labels = [], matched = false;
    RULES.forEach(function (r) {
      if (r.words.some(function (w) { return text.indexOf(w) >= 0; })) {
        r.tags.forEach(function (t) { if (tags.indexOf(t) < 0) tags.push(t); });
        labels.push(r.label);
        matched = true;
      }
    });
    var excludes = [];
    EXCLUDES.forEach(function (w) {
      var hit = text.indexOf('不吃' + w) >= 0 || text.indexOf('不要' + w) >= 0 ||
        text.indexOf('不能吃' + w) >= 0 || text.indexOf('忌口' + w) >= 0 ||
        text.indexOf('别放' + w) >= 0;
      if (hit && excludes.indexOf(w) < 0) { excludes.push(w); matched = true; }
    });
    if (!matched) return null;
    return { text: text, tags: tags, excludes: excludes, labels: labels };
  }

  /* ---------------- 通用片段 ---------------- */
  function tagsHTML(ids) {
    if (!ids || !ids.length) return '<span class="tag gray">暂无状态标签</span>';
    return ids.map(function (id) { return '<span class="tag">' + TAG(id) + '</span>'; }).join(' ');
  }

  function posBar() {
    var isGps = state.loc.mode === 'gps';
    return '<div class="pos-bar" data-action="open-loc">' +
      '<span class="dot"></span>' +
      '<span class="pos-mode">' + (isGps ? '定位模式 · 3 公里内' : '区域模式 · ' + AREA(state.loc.areaId)) + '</span>' +
      '<span class="pos-area">' + (isGps ? '已获取当前位置' : '定位不可用，已自动降级') + '</span>' +
      '<span class="link">切换 ›</span>' +
      '</div>';
  }

  function header(title, sub, opts) {
    opts = opts || {};
    return '<div class="page-head">' +
      (opts.back ? '<button class="icon-btn" data-action="back">‹</button>' : '') +
      '<div style="flex:1;min-width:0">' +
      '<h1' + (opts.small ? ' class="small"' : '') + '>' + title + '</h1>' +
      (sub ? '<div class="sub">' + sub + '</div>' : '') +
      '</div>' +
      (opts.right || '') +
      '</div>';
  }

  function recordShop(id) {
    state.history.shops = [{ id: id, at: todayShort() }].concat(state.history.shops.filter(function (x) { return x.id !== id; })).slice(0, 20);
  }
  function recordTut(id) {
    state.history.tutorials = [{ id: id, at: todayShort() }].concat(state.history.tutorials.filter(function (x) { return x.id !== id; })).slice(0, 20);
  }

  /* ---------------- 抽取页 ---------------- */
  function renderDraw() {
    var condPanel = '';
    if (state.cond === 'pref') {
      condPanel = '<div class="panel">' +
        '<div class="p-title">已保存偏好 <span class="tiny">' + state.prefs.length + ' 条</span></div>' +
        (state.prefs.length
          ? '<div class="chips" style="padding:0">' + state.prefs.map(function (p) { return '<span class="chip active">' + esc(p.text) + '</span>'; }).join('') + '</div>'
          : '<div class="tiny-note">还没有偏好。点“管理偏好”添加一条，例如“不吃香菜”。</div>') +
        '<div class="btn-row" style="padding:0;margin-top:12px"><button class="btn-secondary" data-action="open-prefs">管理偏好</button></div>' +
        '</div>';
    } else if (state.cond === 'custom') {
      condPanel = '<div class="panel">' +
        '<div class="p-title">自定义描述 <span class="tiny">解析后长期保存为偏好</span></div>' +
        '<textarea id="customInput" class="input-area" placeholder="例如：刚拔牙，只能吃软的，不要辣">' + esc(state.customText) + '</textarea>' +
        '<div class="btn-row" style="padding:0;margin-top:10px">' +
        '<button class="btn-secondary" data-action="parse"' + (state.parsing ? ' disabled' : '') + '>' + (state.parsing ? '解析中…' : '解析条件') + '</button>' +
        '</div>' +
        (state.parseError ? '<div class="parse-error">' + state.parseError + '</div>' : '') +
        (state.parsed ? '<div class="parsed">' +
          '<div class="line">命中：' + (state.parsed.tags.length ? state.parsed.tags.map(function (t) { return '<span class="tag">' + TAG(t) + '</span>'; }).join(' ') : '无') + '</div>' +
          (state.parsed.excludes.length ? '<div class="line">排除：' + state.parsed.excludes.map(function (x) { return '<span class="tag teal">' + x + '</span>'; }).join(' ') + '</div>' : '') +
          '<div class="line dim">已保存为偏好，可在“我的偏好”中删除</div>' +
          '</div>' : '') +
        '</div>';
    } else {
      condPanel = '<div class="panel soft">' +
        '<div class="p-title">不附加条件</div>' +
        '<div class="tiny-note">从当前范围内的全部菜品中随机抽取，抽到什么就是什么。</div>' +
        '</div>';
    }

    var disableDraw = state.drawing || state.parsing || (state.cond === 'custom' && !state.parsed);

    return header('今天吃什么', '抽一个，别纠结', { right: '<button class="icon-btn" data-action="open-prefs" title="我的偏好">⚙</button>' }) +
      posBar() +
      '<div class="segment">' +
      '<button class="' + (state.drawMode === 'order' ? 'active' : '') + '" data-action="mode" data-value="order">🍚 点餐</button>' +
      '<button class="' + (state.drawMode === 'cook' ? 'active' : '') + '" data-action="mode" data-value="cook">🍳 做饭</button>' +
      '</div>' +
      '<div class="block-title"><span>当前状态</span><span class="hint">先筛选，再随机</span></div>' +
      '<div class="chips">' +
      '<button class="chip ' + (state.cond === 'any' ? 'active' : '') + '" data-action="cond" data-value="any">任意</button>' +
      '<button class="chip ' + (state.cond === 'pref' ? 'active' : '') + '" data-action="cond" data-value="pref">偏好' + (state.prefs.length ? '<span class="mini">' + state.prefs.length + '</span>' : '') + '</button>' +
      '<button class="chip ' + (state.cond === 'custom' ? 'active' : '') + '" data-action="cond" data-value="custom">自定义</button>' +
      '</div>' +
      condPanel +
      '<button class="btn-primary" data-action="draw"' + (disableDraw ? ' disabled' : '') + '>' +
      (state.drawing ? '<span class="spinner"></span> 正在抽取…' : '🎲 开始抽取') +
      '</button>' +
      '<div class="page-foot">重抽不限次数 · 不记录抽取历史</div>';
  }

  /* ---------------- 抽取结果页 ---------------- */
  function renderResult() {
    var r = state.result;
    var isOrder = r.mode === 'order';
    var head = header('抽取结果', (isOrder ? '点餐模式' : '做饭模式') + ' · ' + (r.cond.label || '任意'), {
      back: true,
      small: true,
      right: '<button class="icon-btn" data-action="open-prefs" title="我的偏好">⚙</button>'
    }) + (isOrder ? posBar() : '');

    if (!r.dish) {
      return head +
        '<div class="empty"><div class="big">🍽️</div>当前范围暂无可抽取的菜品<br>试试切换区域，或重新开启定位</div>' +
        '<div class="btn-row"><button class="btn-secondary" data-action="open-loc">切换区域</button>' +
        '<button class="btn-primary" style="width:auto;flex:1;margin:0" data-action="again">重新抽取</button></div>';
    }

    var body = '<div class="result-badge">✦ 本次结果</div>' +
      '<div class="dish-hero">' +
      '<div class="hero-cover" style="' + grad(r.dish.id) + '">' + r.dish.emoji + '</div>' +
      '<h2>' + esc(r.dish.name) + '</h2>' +
      '<div>' + tagsHTML(r.dish.tags) + '</div>' +
      '</div>';

    if (isOrder) {
      var shops = shopsWithDish(r.dish.id);
      body += '<div class="result-count">当前范围内有 ' + shops.length + ' 家店在卖这道菜</div><div class="list-wrap">';
      if (!shops.length) {
        body += '<div class="empty" style="margin:0">该菜品附近店铺已下架<br>再抽一次试试</div>';
      } else {
        shops.forEach(function (item) {
          body += '<div class="row-card">' +
            '<div class="cover" style="' + grad(item.shop.id) + '">' + item.shop.emoji + '</div>' +
            '<div class="info">' +
            '<div class="name">' + esc(item.shop.name) + '</div>' +
            '<div class="meta"><span>' + CAT(item.shop.categoryId) + '</span><span>' + AREA(item.shop.areaId) + '</span><span>' + item.shop.distanceKm.toFixed(1) + 'km</span></div>' +
            '<div class="meta" style="margin-top:6px">' + tagsHTML(r.dish.tags) + '</div>' +
            '</div>' +
            '<button class="go" data-action="jump" data-name="' + esc(item.shop.name) + '">去购买</button>' +
            '</div>';
        });
      }
      body += '</div>';
    } else {
      var tuts = approvedTutorials(r.dish.id);
      body += '<div class="result-count">共有 ' + tuts.length + ' 条教程</div><div class="list-wrap">';
      tuts.forEach(function (t) {
        body += '<div class="row-card" data-action="open-tut" data-id="' + t.id + '">' +
          '<div class="cover" style="' + grad(t.id) + '">' + t.emoji + '</div>' +
          '<div class="info">' +
          '<div class="name">' + esc(t.title) + '</div>' +
          '<div class="meta"><span>' + esc(t.author) + '</span><span>' + t.duration + '</span><span>' + t.publishAt + '</span></div>' +
          '</div>' +
          '<span class="go ghost">播放</span>' +
          '</div>';
      });
      body += '</div>';
    }

    body += '<div class="btn-row">' +
      '<button class="btn-secondary" data-action="back">改条件</button>' +
      '<button class="btn-primary" style="width:auto;flex:1;margin:0" data-action="again"' + (state.drawing ? ' disabled' : '') + '>' +
      (state.drawing ? '抽取中…' : '再抽一次') + '</button>' +
      '</div>' +
      '<div class="page-foot">结果不满意可以一直抽</div>';

    return head + body;
  }

  /* ---------------- 商城 ---------------- */
  function shopCard(s) {
    var dishCount = DB.shopDishes.filter(function (sd) { return sd.shopId === s.id && sd.status === 'active'; }).length;
    return '<div class="shop-card" data-action="open-shop" data-id="' + s.id + '">' +
      '<div class="cover" style="' + grad(s.id) + '">' + s.emoji + '</div>' +
      '<div class="info">' +
      '<div class="name">' + esc(s.name) + '</div>' +
      '<div class="meta"><span class="tag gray">' + CAT(s.categoryId) + '</span><span>' + AREA(s.areaId) + '</span><span>' + dishCount + ' 道菜</span></div>' +
      '</div>' +
      '<div class="dist">' + s.distanceKm.toFixed(1) + 'km</div>' +
      '</div>';
  }

  function dishCard(d) {
    var n = shopsWithDish(d.id).length;
    return '<div class="shop-card" data-action="open-dish" data-id="' + d.id + '">' +
      '<div class="cover" style="' + grad(d.id) + '">' + d.emoji + '</div>' +
      '<div class="info">' +
      '<div class="name">' + esc(d.name) + '</div>' +
      '<div class="meta">' + tagsHTML(d.tags) + '</div>' +
      '</div>' +
      '<div class="dist">' + n + '<br>家店</div>' +
      '</div>';
  }

  function renderMallBody() {
    var q = state.search;
    if (q) {
      var shops = shopsInRange().filter(function (s) { return s.name.indexOf(q) >= 0; });
      var dishes = orderCandidates().filter(function (d) { return d.name.indexOf(q) >= 0; });
      if (!shops.length && !dishes.length) {
        return '<div class="empty"><div class="big">🔍</div>没找到「' + esc(q) + '」相关结果<br>换个关键词，或切换区域再试</div>';
      }
      var html = '';
      if (shops.length) {
        html += '<div class="group-title">店铺 · ' + shops.length + '</div>';
        shops.sort(function (a, b) { return a.distanceKm - b.distanceKm; }).forEach(function (s) { html += shopCard(s); });
      }
      if (dishes.length) {
        html += '<div class="group-title">菜品 · ' + dishes.length + '</div>';
        dishes.forEach(function (d) { html += dishCard(d); });
      }
      return html;
    }

    var html2 = '<div class="segment" style="margin-top:0">' +
      '<button class="' + (state.mallTab === 'shop' ? 'active' : '') + '" data-action="mall-tab" data-value="shop">店铺</button>' +
      '<button class="' + (state.mallTab === 'dish' ? 'active' : '') + '" data-action="mall-tab" data-value="dish">菜品</button>' +
      '</div>';

    html2 += '<div class="filter-row">' +
      '<button class="chip" data-action="open-loc">📍 ' + (state.loc.mode === 'gps' ? '3 公里内' : AREA(state.loc.areaId)) + ' ▾</button>';
    if (state.mallTab === 'shop') {
      html2 += '<button class="chip ' + (state.mallCat === 'all' ? 'active' : '') + '" data-action="mall-cat" data-value="all">全部分类</button>';
      DB.categories.filter(function (c) { return c.status === 'active'; }).forEach(function (c) {
        html2 += '<button class="chip ' + (state.mallCat === c.id ? 'active' : '') + '" data-action="mall-cat" data-value="' + c.id + '">' + c.name + '</button>';
      });
    }
    html2 += '</div>';

    if (state.mallTab === 'shop') {
      var list = shopsInRange().filter(function (s) {
        return state.mallCat === 'all' || s.categoryId === state.mallCat;
      }).sort(function (a, b) { return a.distanceKm - b.distanceKm; });
      html2 += list.length ? list.map(shopCard).join('') : '<div class="empty">该分类下暂无店铺</div>';
    } else {
      var dl = orderCandidates().filter(function (d) { return shopsWithDish(d.id).length > 0; });
      dl.sort(function (a, b) {
        var da = shopsWithDish(a.id)[0].shop.distanceKm;
        var db2 = shopsWithDish(b.id)[0].shop.distanceKm;
        return da - db2;
      });
      html2 += dl.length ? dl.map(dishCard).join('') : '<div class="empty">当前范围暂无可选购的菜品</div>';
    }
    return html2;
  }

  function renderMall() {
    return header('商城', '附近已上架抖音团购', { right: '<button class="icon-btn" data-action="open-prefs" title="我的偏好">⚙</button>' }) +
      posBar() +
      '<div class="searchbar">🔍<input id="mallSearch" placeholder="搜店铺或菜品，如「粥」" value="' + esc(state.search) + '"></div>' +
      '<div id="mall-body">' + renderMallBody() + '</div>';
  }

  function renderShop() {
    var s = SHOP(state.params.id);
    if (!s) return header('店铺不存在', '', { back: true });
    var items = DB.shopDishes.filter(function (sd) { return sd.shopId === s.id && sd.status === 'active'; });
    var html = header(s.name, CAT(s.categoryId) + ' · ' + AREA(s.areaId) + ' · ' + s.distanceKm.toFixed(1) + 'km', { back: true, small: true }) +
      '<div class="panel" style="display:flex;gap:12px;align-items:center">' +
      '<div class="cover" style="width:64px;height:64px;font-size:30px;' + grad(s.id) + '">' + s.emoji + '</div>' +
      '<div><div style="font-size:15px;font-weight:600">' + esc(s.name) + '</div>' +
      '<div class="tiny-note" style="margin-top:5px">' + esc(s.address) + '</div></div>' +
      '</div>' +
      '<div class="block-title"><span>在售菜品</span><span class="hint">共 ' + items.length + ' 道</span></div>' +
      '<div class="list-wrap">';
    if (!items.length) html += '<div class="empty" style="margin:0">该店铺暂未上架菜品</div>';
    items.forEach(function (sd) {
      var d = DISH(sd.dishId);
      if (!d) return;
      html += '<div class="row-card">' +
        '<div class="cover" style="' + grad(d.id) + '">' + d.emoji + '</div>' +
        '<div class="info"><div class="name">' + esc(d.name) + '</div>' +
        '<div class="meta">' + tagsHTML(d.tags) + '</div></div>' +
        '<button class="go" data-action="jump" data-name="' + esc(s.name) + ' · ' + esc(d.name) + '">去购买</button>' +
        '</div>';
    });
    html += '</div>';
    return html;
  }

  function renderDish() {
    var d = DISH(state.params.id);
    if (!d) return header('菜品不存在', '', { back: true });
    var shops = shopsWithDish(d.id);
    var html = header('菜品详情', '', { back: true, small: true }) +
      '<div class="dish-hero"><div class="hero-cover" style="height:120px;font-size:52px;' + grad(d.id) + '">' + d.emoji + '</div>' +
      '<h2>' + esc(d.name) + '</h2><div>' + tagsHTML(d.tags) + '</div></div>' +
      '<div class="block-title"><span>附近有售店铺</span><span class="hint">按距离排序</span></div>' +
      '<div class="list-wrap">';
    if (!shops.length) html += '<div class="empty" style="margin:0">附近暂无店铺在售这道菜</div>';
    shops.forEach(function (item) {
      html += '<div class="row-card">' +
        '<div class="cover" style="' + grad(item.shop.id) + '">' + item.shop.emoji + '</div>' +
        '<div class="info"><div class="name">' + esc(item.shop.name) + '</div>' +
        '<div class="meta"><span>' + AREA(item.shop.areaId) + '</span><span>' + item.shop.distanceKm.toFixed(1) + 'km</span></div></div>' +
        '<button class="go" data-action="jump" data-name="' + esc(item.shop.name) + '">去购买</button>' +
        '</div>';
    });
    html += '</div>';
    return html;
  }

  /* ---------------- 教程（二期） ---------------- */
  function tutCard(t) {
    var cd = COOK(t.cookDishId);
    return '<div class="tut-card" data-action="open-tut" data-id="' + t.id + '">' +
      '<div class="tut-cover" style="' + grad(t.id) + '">' +
      '<span class="tut-emoji">' + t.emoji + '</span>' +
      '<span class="tut-dur">' + t.duration + '</span>' +
      '<span class="play-fab">▶</span>' +
      '</div>' +
      '<div class="tut-body">' +
      '<div class="tut-title">' + esc(t.title) + '</div>' +
      '<div class="tut-meta"><span>' + esc(t.author) + '</span><span>' + t.publishAt + '</span>' +
      (cd ? '<span class="tut-dish">' + cd.emoji + ' ' + esc(cd.name) + '</span>' : '') + '</div>' +
      '<div class="tut-tags">' + tagsHTML(cd ? cd.tags : []) + '</div>' +
      '</div></div>';
  }

  function tutListHTML() {
    var q = state.searchTut;
    var list = DB.tutorials.filter(function (t) {
      if (t.status !== 'approved') return false;
      if (!q) return true;
      var cd = COOK(t.cookDishId);
      return t.title.indexOf(q) >= 0 || (cd && cd.name.indexOf(q) >= 0);
    }).sort(function (a, b) { return a.publishAt < b.publishAt ? 1 : -1; });

    if (!list.length) {
      return '<div class="empty"><div class="big">🎬</div>没找到相关教程<br>换个关键词，或去发布一条</div>';
    }
    return list.map(tutCard).join('');
  }

  function renderTutorials() {
    return header('教程', '跟着做，比纠结更省时间', { right: '<button class="icon-btn" data-action="publish" title="发布教程">＋</button>' }) +
      '<div class="searchbar">🔍<input id="tutSearch" placeholder="搜教程或菜名，如「粥」" value="' + esc(state.searchTut) + '"></div>' +
      '<div class="tut-wrap" id="tut-list">' + tutListHTML() + '</div>';
  }

  function renderTutorial() {
    var t = TUT(state.params.id);
    if (!t) return header('教程不存在', '', { back: true, small: true });
    var cd = COOK(t.cookDishId);
    return header('教程详情', '抖音小程序 · 站内播放', { back: true, small: true }) +
      '<div class="video-stage" style="' + grad(t.id) + '">' +
      '<span class="vs-emoji">' + t.emoji + '</span>' +
      '<button class="vs-play" data-action="play-video">▶</button>' +
      '<span class="vs-dur">' + t.duration + '</span>' +
      '</div>' +
      '<div class="tut-detail">' +
      '<h2>' + esc(t.title) + '</h2>' +
      '<div class="tut-detail-meta"><span>' + esc(t.author) + '</span><span>' + t.publishAt + '</span><span>' + t.duration + '</span></div>' +
      '<div style="margin-top:10px">' + tagsHTML(cd ? cd.tags : []) + '</div>' +
      (cd ? '<div class="panel soft" style="margin:16px 0 0"><div class="p-title">关联菜品</div>' +
        '<div class="rel-dish"><div class="cover" style="' + grad(cd.id) + '">' + cd.emoji + '</div>' +
        '<div><div class="name">' + esc(cd.name) + '</div><div class="tiny-note">来自制作菜品池 · 与点餐池同名菜品互相独立</div></div></div></div>' : '') +
      '<div class="tut-detail-actions">' +
      '<button class="btn-secondary" data-action="open-tutorials">更多教程</button>' +
      '<button class="btn-primary" style="width:auto;flex:1;margin:0" data-action="play-video">播放教程</button>' +
      '</div>' +
      '</div>';
  }

  function renderPublish() {
    var f = state.tutForm;
    var emojis = ['🍳', '🍜', '🥗', '🍚', '🍲', '🥟', '🍅', '🍗'];
    var tags = DB.tags.filter(function (t) { return t.status === 'active'; });
    var match = null;
    if (f.dishName) match = DB.cookDishes.filter(function (d) { return d.name === f.dishName.trim(); })[0];

    return header('发布教程', '先审后发 · 通过后才会被看到', { back: true, small: true }) +
      '<div class="panel">' +
      '<div class="p-title">教程视频 <span class="tiny">不设业务时长与体积上限</span></div>' +
      '<div class="uploader" data-action="pub-video">' +
      (f.video
        ? '<div class="up-ok"><span class="up-ic">🎬</span><div><div class="up-name">' + esc(f.video) + '</div>' +
        '<div class="up-meta">已选择 · 待上传</div></div><span class="up-redo">重选</span></div>'
        : '<div class="up-empty"><div class="up-icon">⬆</div><div class="up-label">选择视频</div>' +
        '<div class="up-tip">仅受平台上传能力限制，原型为模拟选择</div></div>') +
      '</div>' +
      '</div>' +

      '<div class="panel">' +
      '<div class="p-title">标题 <span class="tiny">必填</span></div>' +
      '<input id="pubTitle" class="input-line" maxlength="30" placeholder="例如：番茄炒蛋·新手零失败" value="' + esc(f.title) + '">' +
      '</div>' +

      '<div class="panel">' +
      '<div class="p-title">菜名 <span class="tiny">同名归入已有菜品，不存在则新建</span></div>' +
      '<input id="pubDish" class="input-line" maxlength="20" placeholder="例如：番茄炒蛋" value="' + esc(f.dishName) + '">' +
      '<div id="dishHint" class="dish-hint">' +
      (f.dishName ? (match
        ? '将归入已有菜品「' + esc(match.name) + '」，标签会同时影响该菜品下其他教程'
        : '将新建菜品「' + esc(f.dishName.trim()) + '」，并进入后台可纠正范围') : '') +
      '</div>' +
      '<div class="p-title" style="margin-top:14px">封面图标</div>' +
      '<div class="emoji-row">' + emojis.map(function (e) {
        return '<button class="emoji-opt ' + (f.emoji === e ? 'on' : '') + '" data-action="pub-emoji" data-v="' + e + '">' + e + '</button>';
      }).join('') + '</div>' +
      '</div>' +

      '<div class="panel">' +
      '<div class="p-title">状态标签 <span class="tiny">至少选一项</span></div>' +
      '<div class="tag-picker">' + tags.map(function (t) {
        return '<button class="pick-pill ' + (f.tags.indexOf(t.id) >= 0 ? 'on' : '') + '" data-action="pub-tag" data-id="' + t.id + '">' + t.name + '</button>';
      }).join('') + '</div>' +
      '<div class="tiny-note" style="margin-top:8px">标签打在菜品上，作品通过后进入制作菜品池参与“做饭抽取”。</div>' +
      '</div>' +

      '<div id="pubErr" class="pub-err"></div>' +
      '<button class="btn-primary" data-action="pub-submit">提交审核</button>' +
      '<div class="page-foot">提交后进入待审核，可在“我的发布”查看进度</div>';
  }

  function renderMyPosts() {
    if (!state.loggedIn) {
      return header('我的发布', '', { back: true, small: true }) +
        '<div class="empty"><div class="big">🔒</div>登录后可查看发布记录</div>' +
        '<div class="btn-row"><button class="btn-primary" style="margin:0;width:100%" data-action="login">授权登录</button></div>';
    }
    var list = DB.tutorials.filter(function (t) { return state.myPostIds.indexOf(t.id) >= 0; });
    var html = header('我的发布', '共 ' + list.length + ' 条 · 通过后才进入公开教程', { back: true, small: true, right: '<button class="icon-btn" data-action="publish">＋</button>' });
    if (!list.length) {
      return html + '<div class="empty"><div class="big">🎬</div>还没有发布过教程<br>点右上角 ＋ 录制第一条</div>';
    }
    html += '<div class="list-wrap" style="margin-top:6px">';
    list.forEach(function (t) {
      var st = t.status;
      var label = st === 'pending' ? '待审核' : st === 'approved' ? '已通过' : st === 'rejected' ? '已驳回' : '已下架';
      html += '<div class="post-card">' +
        '<div class="post-head">' +
        '<div class="cover" style="width:52px;height:52px;font-size:23px;' + grad(t.id) + '">' + t.emoji + '</div>' +
        '<div class="info" style="flex:1;min-width:0"><div class="name">' + esc(t.title) + '</div>' +
        '<div class="meta">' + t.publishAt + ' · ' + t.duration + '</div></div>' +
        '<span class="st ' + st + '">' + label + '</span>' +
        '</div>' +
        (t.rejectReason ? '<div class="post-reason">原因：' + esc(t.rejectReason) + '</div>' : '') +
        '<div class="post-ops">' +
        (st === 'approved' ? '<button class="link-pill" data-action="open-tut" data-id="' + t.id + '">查看</button>' : '') +
        '<button class="link-pill danger" data-action="mypost-del" data-id="' + t.id + '">删除</button>' +
        '</div>' +
        '</div>';
    });
    html += '</div>';
    return html;
  }

  /* ---------------- 浏览历史 ---------------- */
  function renderHistory() {
    var tab = state.historyTab;
    var html = header('浏览历史', '仅保存在本机，最多各 20 条', { back: true, small: true }) +
      '<div class="segment" style="margin-top:0">' +
      '<button class="' + (tab === 'shop' ? 'active' : '') + '" data-action="history-tab" data-value="shop">店铺</button>' +
      '<button class="' + (tab === 'video' ? 'active' : '') + '" data-action="history-tab" data-value="video">视频</button>' +
      '</div>';
    html += '<div class="list-wrap" style="margin-top:4px">';

    if (tab === 'shop') {
      var shops = state.history.shops.map(function (h) { return { shop: SHOP(h.id), at: h.at }; }).filter(function (x) { return !!x.shop; });
      if (!shops.length) html += '<div class="empty"><div class="big">🏪</div>还没有浏览过店铺<br>去商城逛逛吧</div>';
      shops.forEach(function (x) {
        html += '<div class="row-card" data-action="open-shop" data-id="' + x.shop.id + '">' +
          '<div class="cover" style="' + grad(x.shop.id) + '">' + x.shop.emoji + '</div>' +
          '<div class="info"><div class="name">' + esc(x.shop.name) + '</div>' +
          '<div class="meta"><span>' + CAT(x.shop.categoryId) + '</span><span>' + AREA(x.shop.areaId) + '</span></div></div>' +
          '<div class="his-at">' + x.at + '</div>' +
          '</div>';
      });
    } else {
      var tuts = state.history.tutorials.map(function (h) { return { t: TUT(h.id), at: h.at }; }).filter(function (x) { return !!x.t; });
      if (!tuts.length) html += '<div class="empty"><div class="big">🎬</div>还没有看过教程<br>去教程页找一条跟着做</div>';
      tuts.forEach(function (x) {
        html += '<div class="row-card" data-action="open-tut" data-id="' + x.t.id + '">' +
          '<div class="cover" style="' + grad(x.t.id) + '">' + x.t.emoji + '</div>' +
          '<div class="info"><div class="name">' + esc(x.t.title) + '</div>' +
          '<div class="meta"><span>' + esc(x.t.author) + '</span><span>' + x.t.duration + '</span></div></div>' +
          '<div class="his-at">' + x.at + '</div>' +
          '</div>';
      });
    }
    html += '</div>';
    return html;
  }

  /* ---------------- 我的 / 设置 / 偏好 ---------------- */
  function renderMe() {
    var loginCard = '<div class="profile-card" data-action="login">' +
      '<div class="avatar">🙂</div>' +
      '<div class="p-info"><div class="nick">未登录</div><div class="sub">授权后可保存偏好、发布教程</div></div>' +
      '<span class="go">授权登录</span>' +
      '</div>';

    var loggedCard = '<div class="profile-card" data-action="open-settings">' +
      '<div class="avatar">' + state.user.avatar + '</div>' +
      '<div class="p-info"><div class="nick">' + esc(state.user.nickname) + '</div>' +
      '<div class="sub">抖音授权 · 偏好 ' + state.prefs.length + ' 条</div></div>' +
      '<span class="p-edit">账号管理 ›</span>' +
      '</div>';

    return header('我的', '', { right: '<button class="icon-btn" data-action="open-settings" title="设置">⚙</button>' }) +
      (state.loggedIn ? loggedCard : loginCard) +
      '<div class="stat-row">' +
      '<div class="stat"><b>' + state.prefs.length + '</b><span>偏好</span></div>' +
      '<div class="stat"><b>' + (state.loggedIn ? state.myPostIds.length : 0) + '</b><span>发布</span></div>' +
      '<div class="stat"><b>' + (state.history.shops.length + state.history.tutorials.length) + '</b><span>浏览</span></div>' +
      '</div>' +
      '<div class="menu-list">' +
      '<div class="menu-item" data-action="open-prefs"><span class="ic">🎯</span>我的偏好<span class="arrow">›</span></div>' +
      '<div class="menu-item" data-action="open-myposts"><span class="ic">🎬</span>我的发布' +
      (state.loggedIn && state.myPostIds.length ? '<span class="tip-num">' + state.myPostIds.length + '</span>' : '') + '<span class="arrow">›</span></div>' +
      '<div class="menu-item" data-action="open-history"><span class="ic">🕘</span>浏览历史<span class="arrow">›</span></div>' +
      '</div>' +
      '<div class="menu-list">' +
      '<div class="menu-item" data-action="open-settings"><span class="ic">⚙️</span>设置<span class="arrow">›</span></div>' +
      '</div>' +
      '<div class="page-foot">今天吃什么 · 首版 + 二期教程原型</div>';
  }

  function renderSettings() {
    if (!state.loggedIn) {
      return header('设置', '', { back: true, small: true }) +
        '<div class="panel" style="margin-top:8px">' +
        '<div class="p-title">账号</div>' +
        '<div class="tiny-note">当前未登录。授权后可保存偏好、发布教程并管理个人资料。</div>' +
        '<div class="btn-row" style="padding:0;margin-top:14px"><button class="btn-primary" style="margin:0;width:100%" data-action="login">授权登录</button></div>' +
        '</div>' +
        '<div class="menu-list"><div class="menu-item" data-action="about"><span class="ic">ℹ️</span>关于原型<span class="arrow">›</span></div></div>';
    }

    var avatars = ['🐱', '🦌', '🐻', '🐰', '🌱', '🍑', '🌙', '🍀', '🐼', '🦊', '🐧', '🍳'];
    return header('设置', '账号管理', { back: true, small: true }) +
      '<div class="profile-card" style="margin-top:6px">' +
      '<div class="avatar">' + state.user.avatar + '</div>' +
      '<div class="p-info"><div class="nick">' + esc(state.user.nickname) + '</div>' +
      '<div class="sub">抖音授权登录 · 已绑定</div></div>' +
      '</div>' +

      '<div class="block-title"><span>账号管理</span><span class="hint">头像 / 昵称 / 密码</span></div>' +

      '<div class="panel">' +
      '<div class="p-title">更换头像</div>' +
      '<div class="avatar-grid">' + avatars.map(function (a) {
        return '<button class="avatar-opt ' + (state.user.avatar === a ? 'on' : '') + '" data-action="pick-avatar" data-v="' + a + '">' + a + '</button>';
      }).join('') + '</div>' +
      '</div>' +

      '<div class="panel">' +
      '<div class="p-title">昵称</div>' +
      '<input id="setNick" class="input-line" maxlength="12" value="' + esc(state.user.nickname) + '">' +
      '<div class="btn-row" style="padding:0;margin-top:10px"><button class="btn-secondary" data-action="save-nick">保存昵称</button></div>' +
      '</div>' +

      '<div class="panel">' +
      '<div class="p-title">修改密码 <span class="tiny">账号安全验证</span></div>' +
      '<input id="pwdOld" class="input-line" type="password" placeholder="当前密码（首次设置可留空）">' +
      '<input id="pwdNew" class="input-line" type="password" placeholder="新密码，不少于 6 位" style="margin-top:9px">' +
      '<input id="pwdConf" class="input-line" type="password" placeholder="确认新密码" style="margin-top:9px">' +
      '<div id="pwdErr" class="parse-error"></div>' +
      '<div class="btn-row" style="padding:0;margin-top:10px"><button class="btn-secondary" data-action="save-pwd">更新密码</button></div>' +
      '</div>' +

      '<div class="menu-list">' +
      '<div class="menu-item" data-action="logout"><span class="ic">🚪</span>退出登录<span class="arrow">›</span></div>' +
      '<div class="menu-item danger" data-action="deactivate"><span class="ic">⚠️</span>注销账号<span class="arrow">›</span></div>' +
      '</div>' +
      '<div class="page-foot">密码仅用于原型演示，不接入真实账号体系</div>';
  }

  function renderPrefs() {
    var html = header('我的偏好', '长期生效，抽取时自动套用', { back: true, small: true }) +
      '<div class="panel"><div class="p-title">新增偏好 <span class="tiny">用一句话描述，例如“不吃香菜”</span></div>' +
      '<input id="prefInput" class="input-line" placeholder="例如：最近生病，想吃清淡的">' +
      '<div class="btn-row" style="padding:0;margin-top:10px"><button class="btn-secondary" data-action="pref-add">解析并保存</button></div>' +
      '</div>';

    html += '<div class="block-title"><span>已保存</span><span class="hint">' + state.prefs.length + ' 条</span></div>';
    if (!state.prefs.length) {
      html += '<div class="empty">还没有偏好<br>添加后抽取会自动避开或命中对应菜品</div>';
    } else {
      html += '<div class="list-wrap">';
      state.prefs.forEach(function (p) {
        html += '<div class="row-card" style="align-items:flex-start">' +
          '<div class="info"><div class="name">' + esc(p.text) + '</div>' +
          '<div class="meta" style="margin-top:8px">' +
          (p.tags.length ? p.tags.map(function (t) { return '<span class="tag">' + TAG(t) + '</span>'; }).join(' ') : '') +
          (p.excludes.length ? p.excludes.map(function (x) { return '<span class="tag teal">排除' + x + '</span>'; }).join(' ') : '') +
          '</div></div>' +
          '<button class="go ghost" data-action="pref-del" data-id="' + p.id + '">删除</button>' +
          '</div>';
      });
      html += '</div>';
      html += '<div class="btn-row"><button class="btn-secondary" data-action="pref-clear">清空全部偏好</button></div>';
    }
    return html;
  }

  /* ---------------- 浮层 ---------------- */
  function renderOverlay() {
    var html = '';
    if (state.sheet === 'loc') {
      html += '<div class="sheet-mask" data-action="close-sheet"></div><div class="sheet">' +
        '<div class="handle"></div><h3>选择位置范围</h3>' +
        '<div class="desc">定位不可用时会自动使用区域模式，不影响抽取与浏览。</div>' +
        '<div class="opt ' + (state.loc.mode === 'gps' ? 'active' : '') + '" data-action="set-gps">' +
        '<span class="radio"></span><span>使用当前位置（3 公里内）</span>' +
        (state.loc.mode === 'gps' ? '<span class="right-tip">当前</span>' : '') + '</div>' +
        DB.areas.map(function (a) {
          var active = state.loc.mode === 'area' && state.loc.areaId === a.id;
          return '<div class="opt ' + (active ? 'active' : '') + '" data-action="set-area" data-id="' + a.id + '">' +
            '<span class="radio"></span><span>' + a.name + '</span>' +
            (active ? '<span class="right-tip">当前</span>' : '') + '</div>';
        }).join('') +
        '</div>';
    }

    if (state.modal) {
      var m = state.modal;
      var title = '', text = '', okText = '确定';
      if (m.type === 'login') {
        title = '授权抖音登录';
        text = '原型模拟授权：授权后可保存偏好、发布教程并管理资料，不会获取真实账号信息。';
        okText = '授权登录';
      } else if (m.type === 'logout') {
        title = '退出登录？';
        text = '退出后需要重新授权才能保存偏好与发布，已保存的资料会保留在账号下。';
        okText = '退出';
      } else if (m.type === 'deactivate') {
        title = '注销账号？';
        text = '注销后将清除账号信息、偏好与浏览历史，已发布教程将同步下架，且不可恢复。';
        okText = '确认注销';
      } else if (m.type === 'delpost') {
        title = '删除这条教程？';
        text = '删除后立即从教程列表与抽取池移除，且不可恢复。';
        okText = '确认删除';
      }
      html += '<div class="sheet-mask" data-action="close-modal"></div>' +
        '<div class="modal"><h3>' + title + '</h3><p>' + text + '</p>' +
        '<div class="actions"><button class="cancel" data-action="close-modal">取消</button>' +
        '<button class="ok" data-action="modal-ok">' + okText + '</button></div>' +
        '</div>';
    }

    if (state.toast) html += '<div class="toast">' + state.toast + '</div>';
    overlay.innerHTML = html;
  }

  function renderTabbar() {
    var items = [
      { key: 'draw', label: '抽取', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="8.5" cy="8.5" r="1.2" fill="currentColor" stroke="none"/><circle cx="15.5" cy="15.5" r="1.2" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/></svg>' },
      { key: 'mall', label: '商城', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M5.5 8h13l-1.1 11.2a1.5 1.5 0 0 1-1.5 1.3H8.1a1.5 1.5 0 0 1-1.5-1.3L5.5 8Z"/><path d="M9 8V6.2a3 3 0 0 1 6 0V8"/></svg>' },
      { key: 'tutorials', label: '教程', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="3" y="4.5" width="18" height="15" rx="4"/><path d="M10.4 9.2l4.6 2.8-4.6 2.8V9.2Z" fill="currentColor" stroke="none"/></svg>' },
      { key: 'me', label: '我的', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="8.2" r="3.6"/><path d="M4.8 20c.6-3.5 3.5-5.6 7.2-5.6s6.6 2.1 7.2 5.6"/></svg>' }
    ];
    var parent = { draw: 'draw', result: 'draw', mall: 'mall', shop: 'mall', dish: 'mall', tutorials: 'tutorials', tutorial: 'tutorials', publish: 'tutorials', me: 'me', prefs: 'me', settings: 'me', history: 'me', myposts: 'me' };
    var active = parent[state.page] || 'draw';
    var show = state.page === 'draw' || state.page === 'mall' || state.page === 'tutorials' || state.page === 'me';
    tabbar.style.display = show ? 'grid' : 'none';
    tabbar.innerHTML = items.map(function (t) {
      return '<button class="' + (active === t.key ? 'active' : '') + '" data-action="tab" data-value="' + t.key + '">' +
        t.icon + '<span>' + t.label + '</span><span class="dot-ind"></span></button>';
    }).join('');
  }

  /* ---------------- 渲染入口 ---------------- */
  function render() {
    var html = '';
    if (state.page === 'draw') html = renderDraw();
    else if (state.page === 'result') html = renderResult();
    else if (state.page === 'mall') html = renderMall();
    else if (state.page === 'shop') html = renderShop();
    else if (state.page === 'dish') html = renderDish();
    else if (state.page === 'tutorials') html = renderTutorials();
    else if (state.page === 'tutorial') html = renderTutorial();
    else if (state.page === 'publish') html = renderPublish();
    else if (state.page === 'myposts') html = renderMyPosts();
    else if (state.page === 'history') html = renderHistory();
    else if (state.page === 'settings') html = renderSettings();
    else if (state.page === 'prefs') html = renderPrefs();
    else if (state.page === 'me') html = renderMe();
    app.innerHTML = html;
    renderTabbar();
    renderOverlay();
  }

  function go(page, params) {
    if (state.page !== page) state.stack.push({ page: state.page, params: state.params });
    state.page = page;
    state.params = params || {};
    app.scrollTop = 0;
    render();
  }

  function back() {
    var prev = state.stack.pop();
    if (!prev) { state.page = 'draw'; state.params = {}; }
    else { state.page = prev.page; state.params = prev.params; }
    app.scrollTop = 0;
    render();
  }

  function toast(msg) {
    state.toast = msg;
    renderOverlay();
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () { state.toast = ''; renderOverlay(); }, 2200);
  }

  /* ---------------- 业务动作 ---------------- */
  function addPref(parsed) {
    var exists = state.prefs.some(function (p) { return p.text === parsed.text; });
    if (exists) return;
    state.prefs.push({
      id: 'p' + Date.now(),
      text: parsed.text,
      tags: parsed.tags.slice(),
      excludes: parsed.excludes.slice()
    });
  }

  function startParse(text) {
    text = (text || '').trim();
    if (!text) { toast('先写一句描述，例如“刚拔牙，只能吃软的”'); return; }
    if (!state.loggedIn) {
      state.modal = { type: 'login', next: 'parse' };
      state.customText = text;
      render();
      return;
    }
    state.customText = text;
    state.parsing = true;
    state.parseError = '';
    state.parsed = null;
    render();
    setTimeout(function () {
      var r = parseText(text);
      state.parsing = false;
      if (!r) {
        state.parseError = '未能理解你的描述，换个说法再试一次，例如“减脂”“刚拔牙只能吃软的”。';
      } else {
        state.parsed = r;
        addPref(r);
      }
      render();
    }, 900);
  }

  function doDraw(stayOnResult) {
    if (state.drawing) return;
    if (state.cond === 'pref' && !state.prefs.length) {
      toast('还没有偏好，先添加一条吧');
      go('prefs');
      return;
    }
    if (state.cond === 'custom' && !state.parsed) {
      toast('请先解析自定义描述');
      return;
    }
    var cond = currentConditions();
    state.drawing = true;
    render();
    setTimeout(function () {
      var pool = state.drawMode === 'order'
        ? applyFilter(orderCandidates(), cond)
        : applyFilter(cookCandidates(), cond);
      state.drawing = false;
      if (!pool.length) {
        state.result = { mode: state.drawMode, dish: null, cond: cond };
      } else {
        state.result = { mode: state.drawMode, dish: pool[Math.floor(Math.random() * pool.length)], cond: cond };
      }
      if (!stayOnResult) {
        if (state.page !== 'result') state.stack.push({ page: state.page, params: state.params });
        state.page = 'result';
        state.params = {};
        app.scrollTop = 0;
      }
      render();
    }, 650);
  }

  function submitPublish() {
    var f = state.tutForm;
    var err = '';
    if (!f.video) err = '请先选择教程视频';
    else if (!f.title.trim()) err = '请填写教程标题';
    else if (!f.dishName.trim()) err = '请填写菜名';
    else if (!f.tags.length) err = '请至少选择一个状态标签';
    var box = document.getElementById('pubErr');
    if (err) { if (box) box.textContent = err; toast(err); return; }

    var name = f.dishName.trim();
    var cd = DB.cookDishes.filter(function (d) { return d.name === name; })[0];
    if (!cd) {
      cd = { id: uid('k'), name: name, emoji: f.emoji, tags: f.tags.slice(), status: 'active' };
      DB.cookDishes.push(cd);
    } else {
      cd.tags = f.tags.slice();
    }
    var t = {
      id: uid('v'),
      cookDishId: cd.id,
      title: f.title.trim(),
      author: state.user.nickname,
      duration: '—',
      status: 'pending',
      publishAt: today(),
      emoji: f.emoji
    };
    DB.tutorials.unshift(t);
    state.myPostIds.unshift(t.id);
    state.tutForm = { video: null, title: '', emoji: '🍳', dishName: '', tags: [] };
    go('myposts');
    toast('已提交审核，可在我的发布查看进度');
  }

  function deletePost(id) {
    DB.tutorials = DB.tutorials.filter(function (t) { return t.id !== id; });
    state.myPostIds = state.myPostIds.filter(function (x) { return x !== id; });
    state.history.tutorials = state.history.tutorials.filter(function (h) { return h.id !== id; });
    state.modal = null;
    render();
    toast('教程已删除，已移出抽取池');
  }

  /* ---------------- 事件 ---------------- */
  function handleAction(action, ds) {
    switch (action) {
      case 'tab':
        state.stack = [];
        state.page = ds.value;
        state.params = {};
        app.scrollTop = 0;
        render();
        break;
      case 'mode':
        state.drawMode = ds.value;
        render();
        break;
      case 'cond':
        state.cond = ds.value;
        render();
        break;
      case 'parse':
        startParse(state.customText);
        break;
      case 'draw':
        doDraw(false);
        break;
      case 'again':
        doDraw(true);
        break;
      case 'back':
        back();
        break;
      case 'open-prefs':
        go('prefs');
        break;
      case 'open-settings':
        go('settings');
        break;
      case 'open-history':
        go('history');
        break;
      case 'open-myposts':
        go('myposts');
        break;
      case 'open-tutorials':
        state.stack = [];
        state.page = 'tutorials';
        state.params = {};
        render();
        break;
      case 'open-loc':
        state.sheet = 'loc';
        renderOverlay();
        break;
      case 'close-sheet':
        state.sheet = null;
        renderOverlay();
        break;
      case 'set-gps':
        state.loc.mode = 'gps';
        state.sheet = null;
        render();
        toast('已切换为定位模式（3 公里内）');
        break;
      case 'set-area':
        state.loc.mode = 'area';
        state.loc.areaId = ds.id;
        state.loc.lastAreaId = ds.id;
        state.sheet = null;
        render();
        toast('已切换为区域模式：' + AREA(ds.id));
        break;
      case 'jump':
        toast('已跳转至抖音团购：' + ds.name + '（原型不打开外链）');
        break;
      case 'open-shop':
        recordShop(ds.id);
        go('shop', { id: ds.id });
        break;
      case 'open-dish':
        go('dish', { id: ds.id });
        break;
      case 'open-tut':
        recordTut(ds.id);
        go('tutorial', { id: ds.id });
        break;
      case 'play-video':
        toast('正在播放教程（原型模拟，不加载真实视频）');
        break;
      case 'mall-tab':
        state.mallTab = ds.value;
        render();
        break;
      case 'mall-cat':
        state.mallCat = ds.value;
        var body = document.getElementById('mall-body');
        if (body) body.innerHTML = renderMallBody();
        renderTabbar();
        break;
      case 'history-tab':
        state.historyTab = ds.value;
        render();
        break;
      case 'login':
        state.modal = { type: 'login', next: '' };
        render();
        break;
      case 'logout':
        state.modal = { type: 'logout' };
        render();
        break;
      case 'deactivate':
        state.modal = { type: 'deactivate' };
        render();
        break;
      case 'close-modal':
        state.modal = null;
        render();
        break;
      case 'modal-ok':
        var m = state.modal; state.modal = null;
        if (m && m.type === 'login') {
          state.loggedIn = true;
          toast('已授权登录（原型模拟）');
          if (m.next === 'parse') { startParse(state.customText); return; }
          if (m.next === 'pref-add') { doPrefAdd(state.pendingPrefText); return; }
          if (m.next === 'publish') { go('publish'); return; }
          render();
          return;
        }
        if (m && m.type === 'logout') {
          state.loggedIn = false;
          render();
          toast('已退出登录');
          return;
        }
        if (m && m.type === 'deactivate') {
          state.loggedIn = false;
          state.prefs = [];
          state.parsed = null;
          state.cond = 'any';
          state.history = { shops: [], tutorials: [] };
          state.myPostIds = [];
          render();
          toast('账号已注销，资料与历史已清除');
          return;
        }
        if (m && m.type === 'delpost') {
          deletePost(m.postId);
          return;
        }
        render();
        break;
      case 'pref-add':
        var input = document.getElementById('prefInput');
        doPrefAdd(input ? input.value : '');
        break;
      case 'pref-del':
        state.prefs = state.prefs.filter(function (p) { return p.id !== ds.id; });
        if (!state.prefs.length) state.parsed = null;
        render();
        toast('偏好已删除');
        break;
      case 'pref-clear':
        state.prefs = [];
        state.parsed = null;
        render();
        toast('已清空全部偏好');
        break;
      case 'publish':
        if (!state.loggedIn) {
          state.modal = { type: 'login', next: 'publish' };
          render();
          return;
        }
        go('publish');
        break;
      case 'pub-video':
        toast('正在选择视频…');
        setTimeout(function () {
          state.tutForm.video = '我的美食教程.mp4';
          render();
          toast('视频已选择');
        }, 500);
        break;
      case 'pub-emoji':
        state.tutForm.emoji = ds.v;
        render();
        break;
      case 'pub-tag':
        var i = state.tutForm.tags.indexOf(ds.id);
        if (i >= 0) state.tutForm.tags.splice(i, 1); else state.tutForm.tags.push(ds.id);
        render();
        break;
      case 'pub-submit':
        submitPublish();
        break;
      case 'mypost-del':
        state.modal = { type: 'delpost', postId: ds.id };
        render();
        break;
      case 'pick-avatar':
        state.user.avatar = ds.v;
        render();
        toast('头像已更新');
        break;
      case 'save-nick':
        var nickEl = document.getElementById('setNick');
        var nick = nickEl ? nickEl.value.trim() : '';
        if (!nick) { toast('昵称不能为空'); return; }
        if (nick.length > 12) { toast('昵称最多 12 个字符'); return; }
        state.user.nickname = nick;
        render();
        toast('昵称已保存');
        break;
      case 'save-pwd':
        var oldP = (document.getElementById('pwdOld') || {}).value || '';
        var newP = (document.getElementById('pwdNew') || {}).value || '';
        var confP = (document.getElementById('pwdConf') || {}).value || '';
        var pErr = document.getElementById('pwdErr');
        var msg = '';
        if (state.user.password && oldP !== state.user.password) msg = '当前密码不正确';
        else if (newP.length < 6) msg = '新密码不少于 6 位';
        else if (newP !== confP) msg = '两次输入的新密码不一致';
        if (msg) {
          if (pErr) pErr.textContent = msg;
          toast(msg);
          return;
        }
        state.user.password = newP;
        render();
        toast('密码已更新');
        break;
      case 'about':
        toast('交互原型 v1.1 · 需求规格文档 V1.0');
        break;
      default:
        break;
    }
  }

  function doPrefAdd(text) {
    text = (text || '').trim();
    if (!text) { toast('先输入一句偏好描述'); return; }
    if (!state.loggedIn) {
      state.pendingPrefText = text;
      state.modal = { type: 'login', next: 'pref-add' };
      render();
      return;
    }
    var r = parseText(text);
    if (!r) { toast('没能理解这条描述，换个说法试试'); return; }
    addPref(r);
    render();
    toast('偏好已保存');
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-action]');
    if (!t) return;
    handleAction(t.getAttribute('data-action'), t.dataset);
  });

  app.addEventListener('input', function (e) {
    var id = e.target.id;
    if (id === 'customInput') state.customText = e.target.value;
    if (id === 'mallSearch') {
      state.search = e.target.value.trim();
      var body = document.getElementById('mall-body');
      if (body) body.innerHTML = renderMallBody();
    }
    if (id === 'tutSearch') {
      state.searchTut = e.target.value.trim();
      var list = document.getElementById('tut-list');
      if (list) list.innerHTML = tutListHTML();
    }
    if (id === 'pubTitle') state.tutForm.title = e.target.value;
    if (id === 'pubDish') {
      state.tutForm.dishName = e.target.value;
      var hint = document.getElementById('dishHint');
      if (hint) {
        var name = e.target.value.trim();
        var match = name ? DB.cookDishes.filter(function (d) { return d.name === name; })[0] : null;
        hint.textContent = !name ? '' : (match
          ? '将归入已有菜品「' + match.name + '」，标签会同时影响该菜品下其他教程'
          : '将新建菜品「' + name + '」，并进入后台可纠正范围');
      }
    }
  });

  render();
})();
/* 管理端原型交互逻辑：纯前端状态驱动，无服务端 */
(function () {
  'use strict';

  var DB = JSON.parse(JSON.stringify(window.MOCK));
  var root = document.getElementById('root');
  var overlay = document.getElementById('overlay-admin');

  /* ---------------- 工具 ---------------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function CAT(id) { var c = DB.categories.filter(function (x) { return x.id === id; })[0]; return c ? c.name : '未分类'; }
  function AREA(id) { var a = DB.areas.filter(function (x) { return x.id === id; })[0]; return a ? a.name : '未归属'; }
  function TAG(id) { var t = DB.tags.filter(function (x) { return x.id === id; })[0]; return t ? t.name : ''; }
  function DISH(id) { return DB.dishes.filter(function (x) { return x.id === id; })[0]; }
  function COOK(id) { return DB.cookDishes.filter(function (x) { return x.id === id; })[0]; }
  function SHOP(id) { return DB.shops.filter(function (x) { return x.id === id; })[0]; }
  function uid(p) { return p + Date.now().toString(36) + Math.floor(Math.random() * 1000); }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function now() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  var PAGES = {
    shops: '店铺管理',
    shopDishes: '店铺菜品',
    dishes: '菜品库',
    categories: '分类管理',
    tags: '标签词条',
    review: '视频审核',
    users: '用户管理',
    logs: '操作日志',
    accounts: '后台账号'
  };

  var NAV = [
    { k: 'shops', label: '店铺管理', ic: '🏪' },
    { k: 'dishes', label: '菜品库', ic: '🍽' },
    { k: 'categories', label: '分类管理', ic: '🗂' },
    { k: 'tags', label: '标签词条', ic: '🏷' },
    { k: 'review', label: '视频审核', ic: '🎬', badge: '二期' },
    { k: 'users', label: '用户管理', ic: '👥', onlySuper: true },
    { k: 'logs', label: '操作日志', ic: '📋' },
    { k: 'accounts', label: '后台账号', ic: '🔑', onlySuper: true }
  ];

  var state = {
    logged: false,
    account: null,
    page: 'shops',
    params: {},
    toast: '',
    toastTimer: null,
    modal: null,
    f: {
      shop: { kw: '', cat: 'all', area: 'all', status: 'all' },
      dish: { kw: '', tag: 'all' },
      user: { kw: '', status: 'all' },
      log: { kw: '', type: 'all' },
      review: 'pending'
    },
    pager: { shops: 1, users: 1, logs: 1 },
    loginErr: ''
  };

  function addLog(type, target, result) {
    DB.logs.unshift({
      id: uid('l'),
      operator: state.account ? state.account.name : '系统',
      role: state.account ? state.account.role : '系统',
      time: now(),
      type: type,
      target: target,
      result: result || '成功'
    });
    if (DB.logs.length > 200) DB.logs.pop();
  }

  function toast(msg) {
    state.toast = msg;
    renderOverlay();
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () { state.toast = ''; renderOverlay(); }, 2200);
  }

  function setErr(msg) {
    var el = document.getElementById('formErr');
    if (el) el.textContent = msg || '';
    if (msg) toast(msg);
  }

  /* ---------------- 登录 ---------------- */
  function renderLogin() {
    root.innerHTML = '<div class="login-shell">' +
      '<div class="login-left">' +
      '<div class="logo-lg"><span>🍚</span>今天吃什么 · 运营后台</div>' +
      '<div>' +
      '<h1>把周边团购<br>和用户教程管好</h1>' +
      '<p>首版后台覆盖店铺与团购链接录入、菜品库与标签维护、用户处置与操作留痕；二期开放教程视频审核。</p>' +
      '<div class="points">' +
      '<div><i>●</i>地址自动解析归属区域，无需手工选区域</div>' +
      '<div><i>●</i>标签打在菜品层，内容自动继承</div>' +
      '<div><i>●</i>超管与运营分权，关键操作留痕</div>' +
      '</div>' +
      '</div>' +
      '<div style="font-size:11px;color:#6d778f">需求规格文档 V1.0 · 交互原型</div>' +
      '</div>' +
      '<div class="login-right"><div class="login-card">' +
      '<h2>登录管理端</h2>' +
      '<div class="desc">使用后台账号登录。原型提供两个演示账号，密码均为 123456。</div>' +
      '<div class="field"><label>账号</label><input class="input block" id="loginUser" value="admin"></div>' +
      '<div class="field"><label>密码</label><input class="input block" id="loginPass" type="password" value="123456"></div>' +
      '<button class="btn primary" data-act="login-submit">登录</button>' +
      '<div class="login-err">' + esc(state.loginErr) + '</div>' +
      '<div class="demo-accounts">' +
      '<button data-act="fill-account" data-u="admin"><b>超管 admin</b>全部权限，可封禁用户</button>' +
      '<button data-act="fill-account" data-u="ops"><b>运营 ops</b>商城维护与视频审核</button>' +
      '</div>' +
      '<div style="margin-top:18px;font-size:11px;color:#8a93a6"><a class="link-btn" href="../index.html">← 返回原型导航</a></div>' +
      '</div></div></div>';
  }

  function doLogin() {
    var u = (document.getElementById('loginUser') || {}).value || '';
    var p = (document.getElementById('loginPass') || {}).value || '';
    var acc = DB.adminAccounts.filter(function (a) { return a.username === u && a.password === p; })[0];
    if (!acc) { state.loginErr = '账号或密码不正确'; renderLogin(); return; }
    if ((acc.status || 'active') !== 'active') { state.loginErr = '该账号已停用，请联系超管'; renderLogin(); return; }
    state.logged = true;
    state.account = { username: acc.username, role: acc.role, name: acc.name };
    state.loginErr = '';
    state.page = 'shops';
    addLog('登录', '管理端', '成功');
    render();
  }

  /* ---------------- 布局 ---------------- */
  function render() {
    if (!state.logged) { renderLogin(); renderOverlay(); return; }
    var navHTML = NAV.filter(function (n) {
      return !n.onlySuper || state.account.role === '超管';
    }).map(function (n) {
      return '<div class="nav-item ' + (state.page === n.k || (state.page === 'shopDishes' && n.k === 'shops') ? 'active' : '') + '" data-act="nav" data-k="' + n.k + '">' +
        '<span class="ic">' + n.ic + '</span><span class="label">' + n.label + '</span>' +
        (n.badge ? '<span class="badge-mini">' + n.badge + '</span>' : '') +
        '</div>';
    }).join('');

    var content = '';
    if (state.page === 'shops') content = shopsPage();
    else if (state.page === 'shopDishes') content = shopDishesPage();
    else if (state.page === 'dishes') content = dishesPage();
    else if (state.page === 'categories') content = categoriesPage();
    else if (state.page === 'tags') content = tagsPage();
    else if (state.page === 'review') content = reviewPage();
    else if (state.page === 'users') content = usersPage();
    else if (state.page === 'logs') content = logsPage();
    else if (state.page === 'accounts') content = accountsPage();

    root.innerHTML = '<div class="layout">' +
      '<aside class="sidebar">' +
      '<div class="brand"><div class="logo">🍚</div><div class="name">今天吃什么<small>运营后台 · 单校区试点</small></div></div>' +
      '<div class="nav-group-label">内容与数据</div>' + navHTML +
      '<div class="foot">' +
      '<div class="who">' + esc(state.account.name) + '</div>' +
      '<div class="role">' + state.account.role + ' · ' + state.account.username + '</div>' +
      '<button data-act="logout">退出登录</button>' +
      '<div style="margin-top:10px;text-align:center"><a href="../index.html" style="font-size:11px;color:#6d778f">← 原型导航</a></div>' +
      '</div></aside>' +
      '<div class="main">' +
      '<div class="topbar"><div><h2>' + (PAGES[state.page] || '') + '</h2></div>' +
      '<div class="crumb">' + (state.page === 'shopDishes' ? '店铺管理 / 店铺菜品' : '运营后台') + '</div>' +
      '<div class="right"><span class="role-chip">' + state.account.role + '</span>' +
      '<div class="avatar-mini">' + esc(state.account.name.slice(0, 1)) + '</div></div></div>' +
      '<div class="content">' + content + '</div>' +
      '</div></div>';
    renderOverlay();
  }

  /* ---------------- 店铺管理 ---------------- */
  function filteredShops() {
    var f = state.f.shop;
    return DB.shops.filter(function (s) {
      if (f.kw && s.name.indexOf(f.kw) < 0) return false;
      if (f.cat !== 'all' && s.categoryId !== f.cat) return false;
      if (f.area !== 'all' && s.areaId !== f.area) return false;
      if (f.status !== 'all' && s.status !== f.status) return false;
      return true;
    });
  }

  function pagerHTML(key, total, size) {
    var pages = Math.max(1, Math.ceil(total / size));
    var cur = Math.min(state.pager[key] || 1, pages);
    state.pager[key] = cur;
    return '<div class="pager">共 ' + total + ' 条 · 第 ' + cur + ' / ' + pages + ' 页' +
      '<div class="right">' +
      '<button class="btn sm ghost" data-act="page" data-key="' + key + '" data-dir="-1"' + (cur <= 1 ? ' disabled' : '') + '>上一页</button>' +
      '<button class="btn sm ghost" data-act="page" data-key="' + key + '" data-dir="1"' + (cur >= pages ? ' disabled' : '') + '>下一页</button>' +
      '</div></div>';
  }

  function shopListHTML() {
    var list = filteredShops();
    var size = 6;
    var cur = state.pager.shops || 1;
    var totalPages = Math.max(1, Math.ceil(list.length / size));
    if (cur > totalPages) cur = totalPages;
    state.pager.shops = cur;
    var rows = list.slice((cur - 1) * size, cur * size).map(function (s) {
      var cat = DB.categories.filter(function (c) { return c.id === s.categoryId; })[0];
      var dishCount = DB.shopDishes.filter(function (sd) { return sd.shopId === s.id; }).length;
      return '<tr>' +
        '<td><div class="cell-main"><div class="thumb">' + s.emoji + '</div><div>' +
        '<div class="t1">' + esc(s.name) + '</div><div class="t2">' + esc(s.address) + '</div></div></div></td>' +
        '<td>' + (cat ? (cat.status === 'active' ? esc(cat.name) : esc(cat.name) + ' <span class="badge amber">分类待调整</span>') : '<span class="badge gray">未分类</span>') + '</td>' +
        '<td>' + AREA(s.areaId) + '</td>' +
        '<td>' + (s.distanceKm != null ? s.distanceKm.toFixed(1) + ' km' : '—') + '</td>' +
        '<td>' + dishCount + '</td>' +
        '<td>' + (s.status === 'active' ? '<span class="badge green">已上架</span>' : '<span class="badge gray">已下架</span>') + '</td>' +
        '<td><div class="row-actions">' +
        '<button class="link-btn" data-act="shop-edit" data-id="' + s.id + '">编辑</button>' +
        '<button class="link-btn" data-act="shop-dishes" data-id="' + s.id + '">菜品</button>' +
        '<button class="link-btn" data-act="shop-toggle" data-id="' + s.id + '">' + (s.status === 'active' ? '下架' : '上架') + '</button>' +
        '<button class="link-btn danger" data-act="shop-del" data-id="' + s.id + '">删除</button>' +
        '</div></td></tr>';
    }).join('');

    return '<div class="table-wrap"><table class="grid"><thead><tr>' +
      '<th>店铺</th><th>分类</th><th>区域</th><th>距离</th><th>菜品数</th><th>状态</th><th style="width:200px">操作</th>' +
      '</tr></thead><tbody>' + (rows || '<tr><td colspan="7"><div class="empty-state"><div class="big">🏪</div>没有符合条件的店铺</div></td></tr>') + '</tbody></table></div>' +
      pagerHTML('shops', list.length, size);
  }

  function shopsPage() {
    var catOpts = '<option value="all">全部分类</option>' + DB.categories.map(function (c) {
      return '<option value="' + c.id + '"' + (state.f.shop.cat === c.id ? ' selected' : '') + '>' + c.name + (c.status === 'active' ? '' : '（已停用）') + '</option>';
    }).join('');
    var areaOpts = '<option value="all">全部区域</option>' + DB.areas.map(function (a) {
      return '<option value="' + a.id + '"' + (state.f.shop.area === a.id ? ' selected' : '') + '>' + a.name + '</option>';
    }).join('');

    return '<div class="card">' +
      '<div class="toolbar">' +
      '<input class="input wide" id="shopKw" placeholder="搜索店铺名称" value="' + esc(state.f.shop.kw) + '">' +
      '<select class="select" id="shopCat">' + catOpts + '</select>' +
      '<select class="select" id="shopArea">' + areaOpts + '</select>' +
      '<select class="select" id="shopStatus">' +
      '<option value="all"' + (state.f.shop.status === 'all' ? ' selected' : '') + '>全部状态</option>' +
      '<option value="active"' + (state.f.shop.status === 'active' ? ' selected' : '') + '>已上架</option>' +
      '<option value="off"' + (state.f.shop.status === 'off' ? ' selected' : '') + '>已下架</option>' +
      '</select>' +
      '<div class="spacer"></div>' +
      '<button class="btn primary" data-act="shop-new">+ 新增店铺</button>' +
      '</div>' +
      '<div id="list-area">' + shopListHTML() + '</div>' +
      '</div>';
  }

  /* ---------------- 店铺菜品 ---------------- */
  function shopDishesPage() {
    var s = SHOP(state.params.shopId);
    if (!s) return '<div class="empty-state">店铺不存在</div>';
    var items = DB.shopDishes.filter(function (sd) { return sd.shopId === s.id; });
    var rows = items.map(function (sd) {
      var d = DISH(sd.dishId);
      if (!d) return '';
      return '<tr>' +
        '<td style="width:36px"><input type="checkbox" class="row-check" value="' + sd.id + '"></td>' +
        '<td><div class="cell-main"><div class="thumb">' + d.emoji + '</div><div><div class="t1">' + esc(d.name) + '</div>' +
        '<div class="t2">' + (d.tags.length ? d.tags.map(function (t) { return TAG(t); }).join(' / ') : '无状态标签') + '</div></div></div></td>' +
        '<td class="mono" title="' + esc(sd.link) + '">' + esc(sd.link.length > 42 ? sd.link.slice(0, 42) + '…' : sd.link) + '</td>' +
        '<td>' + (sd.status === 'active' ? '<span class="badge green">在售</span>' : '<span class="badge gray">已停售</span>') + '</td>' +
        '<td><div class="row-actions">' +
        '<button class="link-btn" data-act="sd-toggle" data-id="' + sd.id + '">' + (sd.status === 'active' ? '停售' : '上架') + '</button>' +
        '<button class="link-btn danger" data-act="sd-del" data-id="' + sd.id + '">删除</button>' +
        '</div></td></tr>';
    }).join('');

    return '<div style="margin-bottom:14px"><button class="btn ghost" data-act="back-shops">← 返回店铺管理</button></div>' +
      '<div class="card" style="margin-bottom:16px"><div class="card-pad" style="display:flex;align-items:center;gap:14px">' +
      '<div class="thumb" style="width:46px;height:46px;font-size:22px">' + s.emoji + '</div>' +
      '<div><div style="font-size:14px;font-weight:700">' + esc(s.name) + '</div>' +
      '<div style="font-size:11.5px;color:var(--a-sub);margin-top:4px">' + esc(s.address) + ' · ' + AREA(s.areaId) + ' · ' + CAT(s.categoryId) + '</div></div>' +
      '<div style="margin-left:auto">' + (s.status === 'active' ? '<span class="badge green">店铺已上架</span>' : '<span class="badge gray">店铺已下架</span>') + '</div>' +
      '</div></div>' +
      '<div class="card">' +
      '<div class="card-head"><h3>店铺菜品</h3><span class="sub">团购链接挂在“店铺菜品”层级，必填</span>' +
      '<div class="right">' +
      '<button class="btn ghost sm" data-act="sd-batch" data-v="off">批量停售</button>' +
      '<button class="btn ghost sm" data-act="sd-batch" data-v="active">批量上架</button>' +
      '<button class="btn primary sm" data-act="sd-new">+ 添加菜品</button>' +
      '</div></div>' +
      '<div class="table-wrap"><table class="grid"><thead><tr>' +
      '<th></th><th>菜品</th><th>团购链接</th><th>状态</th><th style="width:140px">操作</th>' +
      '</tr></thead><tbody>' + (rows || '<tr><td colspan="5"><div class="empty-state"><div class="big">🍽</div>该店铺还没有菜品，先添加一道</div></td></tr>') + '</tbody></table></div>' +
      '</div>';
  }

  /* ---------------- 菜品库 ---------------- */
  function filteredDishes() {
    var f = state.f.dish;
    return DB.dishes.filter(function (d) {
      if (f.kw && d.name.indexOf(f.kw) < 0) return false;
      if (f.tag !== 'all' && d.tags.indexOf(f.tag) < 0) return false;
      return true;
    });
  }

  function dishListHTML() {
    var list = filteredDishes();
    var rows = list.map(function (d) {
      var refs = DB.shopDishes.filter(function (sd) { return sd.dishId === d.id; }).length;
      return '<tr>' +
        '<td><div class="cell-main"><div class="thumb">' + d.emoji + '</div><div><div class="t1">' + esc(d.name) + '</div>' +
        '<div class="t2">点餐菜品池 · ' + refs + ' 家店关联</div></div></div></td>' +
        '<td>' + (d.tags.length ? d.tags.map(function (t) { return '<span class="tag-mini">' + TAG(t) + '</span>'; }).join('') : '<span class="badge gray">无标签</span>') + '</td>' +
        '<td>' + refs + '</td>' +
        '<td>' + (d.status === 'active' ? '<span class="badge green">已上架</span>' : '<span class="badge gray">已下架</span>') + '</td>' +
        '<td><div class="row-actions">' +
        '<button class="link-btn" data-act="dish-edit" data-id="' + d.id + '">编辑</button>' +
        '<button class="link-btn" data-act="dish-refs" data-id="' + d.id + '">关联店铺</button>' +
        '<button class="link-btn" data-act="dish-toggle" data-id="' + d.id + '">' + (d.status === 'active' ? '下架' : '上架') + '</button>' +
        '<button class="link-btn danger" data-act="dish-del" data-id="' + d.id + '">删除</button>' +
        '</div></td></tr>';
    }).join('');
    return '<div class="table-wrap"><table class="grid"><thead><tr>' +
      '<th>菜品</th><th>标签词条</th><th>关联店铺</th><th>状态</th><th style="width:220px">操作</th>' +
      '</tr></thead><tbody>' + (rows || '<tr><td colspan="5"><div class="empty-state"><div class="big">🍽</div>没有符合条件的菜品</div></td></tr>') + '</tbody></table></div>';
  }

  function dishesPage() {
    var tagOpts = '<option value="all">全部标签</option>' + DB.tags.map(function (t) {
      return '<option value="' + t.id + '"' + (state.f.dish.tag === t.id ? ' selected' : '') + '>' + t.name + '</option>';
    }).join('');
    return '<div class="card">' +
      '<div class="toolbar">' +
      '<input class="input wide" id="dishKw" placeholder="搜索菜品名称" value="' + esc(state.f.dish.kw) + '">' +
      '<select class="select" id="dishTag">' + tagOpts + '</select>' +
      '<div class="spacer"></div>' +
      '<button class="btn primary" data-act="dish-new">+ 新增菜品</button>' +
      '</div>' +
      '<div id="list-area">' + dishListHTML() + '</div>' +
      '</div>';
  }

  /* ---------------- 分类管理 ---------------- */
  function categoriesPage() {
    var rows = DB.categories.slice().sort(function (a, b) { return a.sort - b.sort; }).map(function (c, idx, arr) {
      var shopCount = DB.shops.filter(function (s) { return s.categoryId === c.id; }).length;
      return '<tr>' +
        '<td><div class="t1" style="font-weight:600">' + esc(c.name) + '</div></td>' +
        '<td>' + c.sort + '</td>' +
        '<td>' + shopCount + ' 家</td>' +
        '<td>' + (c.status === 'active' ? '<span class="badge green">启用</span>' : '<span class="badge gray">已停用</span>') + '</td>' +
        '<td><div class="row-actions">' +
        '<button class="link-btn" data-act="cat-edit" data-id="' + c.id + '">编辑</button>' +
        '<button class="link-btn" data-act="cat-move" data-id="' + c.id + '" data-dir="-1"' + (idx === 0 ? ' disabled style="opacity:.35"' : '') + '>上移</button>' +
        '<button class="link-btn" data-act="cat-move" data-id="' + c.id + '" data-dir="1"' + (idx === arr.length - 1 ? ' disabled style="opacity:.35"' : '') + '>下移</button>' +
        '<button class="link-btn" data-act="cat-toggle" data-id="' + c.id + '">' + (c.status === 'active' ? '停用' : '启用') + '</button>' +
        '</div></td></tr>';
    }).join('');

    return '<div class="card">' +
      '<div class="toolbar"><div class="sub" style="color:var(--a-sub);font-size:12px">分类仅用于商城店铺筛选；停用后不再出现在筛选项与录入选项中，存量店铺保留并标记待调整。</div>' +
      '<div class="spacer"></div><button class="btn primary" data-act="cat-new">+ 新增分类</button></div>' +
      '<div class="table-wrap"><table class="grid"><thead><tr>' +
      '<th>分类名称</th><th>排序</th><th>店铺数</th><th>状态</th><th style="width:230px">操作</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '</div>';
  }

  /* ---------------- 标签词条 ---------------- */
  function tagsPage() {
    var rows = DB.tags.slice().sort(function (a, b) { return a.sort - b.sort; }).map(function (t) {
      var refs = DB.dishes.filter(function (d) { return d.tags.indexOf(t.id) >= 0; }).length;
      return '<tr>' +
        '<td><div class="t1" style="font-weight:600">' + esc(t.name) + '</div>' +
        '<div class="t2" style="font-size:11px;color:var(--a-sub);margin-top:3px">用户自定义描述会被解析到该词条</div></td>' +
        '<td>' + t.sort + '</td>' +
        '<td>' + refs + ' 个菜品</td>' +
        '<td>' + (t.status === 'active' ? '<span class="badge green">启用</span>' : '<span class="badge gray">已停用</span>') + '</td>' +
        '<td><div class="row-actions">' +
        '<button class="link-btn" data-act="tag-edit" data-id="' + t.id + '">编辑</button>' +
        '<button class="link-btn" data-act="tag-toggle" data-id="' + t.id + '">' + (t.status === 'active' ? '停用' : '启用') + '</button>' +
        '</div></td></tr>';
    }).join('');

    return '<div class="card">' +
      '<div class="toolbar"><div style="color:var(--a-sub);font-size:12px">词条打在菜品上，店铺菜品与教程继承；停用词条不再出现在打标选项与新解析结果中。</div>' +
      '<div class="spacer"></div><button class="btn primary" data-act="tag-new">+ 新增词条</button></div>' +
      '<div class="table-wrap"><table class="grid"><thead><tr>' +
      '<th>词条</th><th>排序</th><th>引用菜品</th><th>状态</th><th style="width:150px">操作</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '</div>';
  }

  /* ---------------- 视频审核 ---------------- */
  function reviewListHTML() {
    var st = state.f.review;
    var list = DB.tutorials.filter(function (t) { return t.status === st; });
    var rows = list.map(function (t) {
      var cd = COOK(t.cookDishId);
      var ops = '<button class="link-btn" data-act="review-view" data-id="' + t.id + '">预览</button>';
      if (st === 'pending') {
        ops += '<button class="link-btn" data-act="review-approve" data-id="' + t.id + '">通过</button>' +
          '<button class="link-btn danger" data-act="review-reject" data-id="' + t.id + '">驳回</button>';
      }
      if (st === 'approved') {
        ops += '<button class="link-btn danger" data-act="review-offline" data-id="' + t.id + '">下架</button>';
      }
      var stBadge = st === 'approved' ? '<span class="badge green">已通过</span>' :
        st === 'pending' ? '<span class="badge amber">待审核</span>' :
          st === 'rejected' ? '<span class="badge red">已驳回</span>' : '<span class="badge gray">已下架</span>';
      return '<tr>' +
        '<td><div class="cell-main"><div class="thumb">' + t.emoji + '</div><div><div class="t1">' + esc(t.title) + '</div>' +
        '<div class="t2">' + t.duration + ' · ' + t.publishAt + '</div></div></div></td>' +
        '<td>' + (cd ? esc(cd.name) : '—') + '</td>' +
        '<td>' + esc(t.author) + '</td>' +
        '<td>' + stBadge + '</td>' +
        '<td><div class="row-actions">' + ops + '</div></td></tr>';
    }).join('');

    return '<div class="table-wrap"><table class="grid"><thead><tr>' +
      '<th>教程</th><th>关联菜品</th><th>作者</th><th>状态</th><th style="width:200px">操作</th>' +
      '</tr></thead><tbody>' + (rows || '<tr><td colspan="5"><div class="empty-state"><div class="big">🎬</div>该状态下暂无内容</div></td></tr>') + '</tbody></table></div>';
  }

  function reviewPage() {
    var tabs = [
      { k: 'pending', label: '待审核' },
      { k: 'approved', label: '已通过' },
      { k: 'rejected', label: '已驳回' },
      { k: 'offline', label: '已下架' }
    ];
    var tabHTML = tabs.map(function (t) {
      var n = DB.tutorials.filter(function (x) { return x.status === t.k; }).length;
      return '<button class="btn ' + (state.f.review === t.k ? 'primary' : 'ghost') + ' sm" data-act="review-tab" data-k="' + t.k + '">' +
        t.label + ' ' + n + '</button>';
    }).join(' ');

    return '<div class="card">' +
      '<div class="toolbar">' + tabHTML +
      '<div class="spacer"></div><span style="font-size:11.5px;color:var(--a-sub)">二期能力 · 先审后发，通过后才进入浏览、搜索与抽取池</span></div>' +
      '<div id="list-area">' + reviewListHTML() + '</div>' +
      '</div>';
  }

  /* ---------------- 用户管理 ---------------- */
  function filteredUsers() {
    var f = state.f.user;
    return DB.users.filter(function (u) {
      if (f.kw && u.nickname.indexOf(f.kw) < 0) return false;
      if (f.status !== 'all' && u.status !== f.status) return false;
      return true;
    });
  }

  function userListHTML() {
    var list = filteredUsers();
    var size = 8;
    var cur = state.pager.users || 1;
    var totalPages = Math.max(1, Math.ceil(list.length / size));
    if (cur > totalPages) cur = totalPages;
    state.pager.users = cur;
    var rows = list.slice((cur - 1) * size, cur * size).map(function (u) {
      return '<tr>' +
        '<td><div class="cell-main"><div class="thumb">' + u.avatar + '</div><div><div class="t1">' + esc(u.nickname) + '</div>' +
        '<div class="t2">ID ' + u.id + '</div></div></div></td>' +
        '<td>' + u.createdAt + '</td>' +
        '<td>' + u.posts + '</td>' +
        '<td>' + (u.status === 'normal' ? '<span class="badge green">正常</span>' : '<span class="badge red">已封禁</span>') + '</td>' +
        '<td><div class="row-actions">' +
        '<button class="link-btn" data-act="user-view" data-id="' + u.id + '">查看</button>' +
        (u.status === 'normal'
          ? '<button class="link-btn danger" data-act="user-ban" data-id="' + u.id + '">封禁</button>'
          : '<button class="link-btn" data-act="user-unban" data-id="' + u.id + '">解封</button>') +
        '</div></td></tr>';
    }).join('');

    return '<div class="table-wrap"><table class="grid"><thead><tr>' +
      '<th>用户</th><th>注册时间</th><th>发布数</th><th>状态</th><th style="width:150px">操作</th>' +
      '</tr></thead><tbody>' + (rows || '<tr><td colspan="5"><div class="empty-state"><div class="big">👥</div>没有符合条件的用户</div></td></tr>') + '</tbody></table></div>' +
      pagerHTML('users', list.length, size);
  }

  function usersPage() {
    return '<div class="card">' +
      '<div class="toolbar">' +
      '<input class="input wide" id="userKw" placeholder="搜索用户昵称" value="' + esc(state.f.user.kw) + '">' +
      '<select class="select" id="userStatus">' +
      '<option value="all"' + (state.f.user.status === 'all' ? ' selected' : '') + '>全部状态</option>' +
      '<option value="normal"' + (state.f.user.status === 'normal' ? ' selected' : '') + '>正常</option>' +
      '<option value="banned"' + (state.f.user.status === 'banned' ? ' selected' : '') + '>已封禁</option>' +
      '</select>' +
      '<div class="spacer"></div><span style="font-size:11.5px;color:var(--a-sub)">用户端仅抖音授权登录，不涉及密码</span>' +
      '</div>' +
      '<div id="list-area">' + userListHTML() + '</div>' +
      '</div>';
  }

  /* ---------------- 操作日志 ---------------- */
  function filteredLogs() {
    var f = state.f.log;
    return DB.logs.filter(function (l) {
      if (f.type !== 'all' && l.type !== f.type) return false;
      if (f.kw) {
        var s = l.operator + l.target + l.type + l.result;
        if (s.indexOf(f.kw) < 0) return false;
      }
      return true;
    });
  }

  function logListHTML() {
    var list = filteredLogs();
    var size = 10;
    var cur = state.pager.logs || 1;
    var totalPages = Math.max(1, Math.ceil(list.length / size));
    if (cur > totalPages) cur = totalPages;
    state.pager.logs = cur;
    var rows = list.slice((cur - 1) * size, cur * size).map(function (l) {
      return '<tr>' +
        '<td class="mono">' + l.time + '</td>' +
        '<td>' + esc(l.operator) + '</td>' +
        '<td><span class="badge blue">' + esc(l.role) + '</span></td>' +
        '<td>' + esc(l.type) + '</td>' +
        '<td>' + esc(l.target) + '</td>' +
        '<td>' + (l.result === '成功' ? '<span class="badge green">成功</span>' : '<span class="badge red">' + esc(l.result) + '</span>') + '</td>' +
        '</tr>';
    }).join('');

    return '<div class="table-wrap"><table class="grid"><thead><tr>' +
      '<th>时间</th><th>操作人</th><th>角色</th><th>操作类型</th><th>操作对象</th><th>结果</th>' +
      '</tr></thead><tbody>' + (rows || '<tr><td colspan="6"><div class="empty-state">暂无日志</div></td></tr>') + '</tbody></table></div>' +
      pagerHTML('logs', list.length, size);
  }

  function logsPage() {
    var types = ['登录', '新增', '修改', '删除', '上下架', '封禁', '解封', '审核通过', '驳回', '下架', '重置密码', '账号管理'];
    return '<div class="card">' +
      '<div class="toolbar">' +
      '<input class="input wide" id="logKw" placeholder="搜索操作人或对象" value="' + esc(state.f.log.kw) + '">' +
      '<select class="select" id="logType">' +
      '<option value="all">全部类型</option>' +
      types.map(function (t) { return '<option value="' + t + '"' + (state.f.log.type === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') +
      '</select>' +
      '<div class="spacer"></div><span style="font-size:11.5px;color:var(--a-sub)">日志只读，不提供修改与删除</span>' +
      '</div>' +
      '<div id="list-area">' + logListHTML() + '</div>' +
      '</div>';
  }

  /* ---------------- 后台账号 ---------------- */
  function accountsPage() {
    var rows = DB.adminAccounts.map(function (a) {
      var active = (a.status || 'active') === 'active';
      return '<tr>' +
        '<td><div class="t1" style="font-weight:600">' + esc(a.username) + '</div><div class="t2" style="font-size:11px;color:var(--a-sub)">' + esc(a.name) + '</div></td>' +
        '<td><span class="badge ' + (a.role === '超管' ? 'blue' : 'gray') + '">' + a.role + '</span></td>' +
        '<td>' + (active ? '<span class="badge green">启用</span>' : '<span class="badge gray">已停用</span>') + '</td>' +
        '<td><div class="row-actions">' +
        '<button class="link-btn" data-act="account-reset" data-u="' + esc(a.username) + '">重置密码</button>' +
        (a.role === '运营'
          ? '<button class="link-btn" data-act="account-toggle" data-u="' + esc(a.username) + '">' + (active ? '停用' : '启用') + '</button>'
          : '') +
        '</div></td></tr>';
    }).join('');

    return '<div class="card">' +
      '<div class="toolbar"><div style="font-size:11.5px;color:var(--a-sub)">超管可新增、停用运营账号并重置密码；运营不具备该菜单。</div>' +
      '<div class="spacer"></div><button class="btn primary" data-act="account-new">+ 新增运营账号</button></div>' +
      '<div class="table-wrap"><table class="grid"><thead><tr>' +
      '<th>账号</th><th>角色</th><th>状态</th><th style="width:200px">操作</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '</div>';
  }

  /* ---------------- 弹窗 ---------------- */
  function options(list, value, allLabel) {
    var html = allLabel ? '<option value="">' + allLabel + '</option>' : '';
    return html + list.map(function (o) {
      return '<option value="' + o.id + '"' + (value === o.id ? ' selected' : '') + '>' + esc(o.name) + '</option>';
    }).join('');
  }

  function shopFormModal() {
    var m = state.modal;
    var isEdit = !!(m.data && m.data.id);
    var s = m.data || { name: '', emoji: '🏪', categoryId: '', address: '', groupPage: '', status: 'active' };
    var activeCats = DB.categories.filter(function (c) { return c.status === 'active' || c.id === s.categoryId; });
    var geoText = m.geo
      ? '<div class="parse-box ok">解析成功：归属「' + AREA(m.geo.areaId) + '」 · 坐标 ' + m.geo.lat.toFixed(4) + ', ' + m.geo.lng.toFixed(4) + '</div>'
      : '<div class="parse-box">地址保存时由地理服务解析坐标并归属区域；未解析成功不可保存。</div>';

    return {
      title: isEdit ? '编辑店铺' : '新增店铺',
      sub: '店铺字段：名称、封面、分类、地址、团购店铺页链接（可选）、状态',
      body: '<div class="field-grid">' +
        '<div class="field"><label>店铺名称 *</label><input class="input block" id="f-name" value="' + esc(s.name) + '" placeholder="如：川味小厨"></div>' +
        '<div class="field"><label>封面图标</label><input class="input block" id="f-emoji" value="' + esc(s.emoji) + '" placeholder="一个 emoji"></div>' +
        '</div>' +
        '<div class="field-grid">' +
        '<div class="field"><label>店铺分类 *</label><select class="select block" id="f-cat">' + options(activeCats, s.categoryId, '请选择分类') + '</select></div>' +
        '<div class="field"><label>状态</label><select class="select block" id="f-status">' +
        '<option value="active"' + (s.status === 'active' ? ' selected' : '') + '>已上架</option>' +
        '<option value="off"' + (s.status === 'off' ? ' selected' : '') + '>已下架</option>' +
        '</select></div>' +
        '</div>' +
        '<div class="field"><label>店铺地址 *</label>' +
        '<div style="display:flex;gap:8px"><input class="input" id="f-address" style="flex:1" value="' + esc(s.address) + '" placeholder="如：校本部东区学府路 12 号">' +
        '<button class="btn ghost" data-act="parse-addr">解析地址</button></div>' +
        '<div id="addrBox">' + geoText + '</div>' +
        '</div>' +
        '<div class="field"><label>抖音团购店铺页链接</label><input class="input block" id="f-link" value="' + esc(s.groupPage || '') + '" placeholder="可选，店铺主页链接"></div>' +
        '<div id="formErr" class="field err"></div>',
      footer: '<button class="btn ghost" data-act="modal-close">取消</button>' +
        '<button class="btn primary" data-act="modal-ok">' + (isEdit ? '保存修改' : '确认新增') + '</button>'
    };
  }

  function shopDelModal() {
    var s = state.modal.data;
    return {
      title: '删除店铺',
      sub: '删除后该店铺及其全部店铺菜品将不再出现在商城与抽取池，操作不可撤销。',
      body: '<div class="parse-box fail">将删除：' + esc(s.name) + '（含 ' + DB.shopDishes.filter(function (x) { return x.shopId === s.id; }).length + ' 条店铺菜品）</div>',
      footer: '<button class="btn ghost" data-act="modal-close">取消</button><button class="btn danger" data-act="modal-ok">确认删除</button>'
    };
  }

  function shopDishFormModal() {
    var shopId = state.modal.shopId;
    var used = DB.shopDishes.filter(function (sd) { return sd.shopId === shopId; }).map(function (sd) { return sd.dishId; });
    var avail = DB.dishes.filter(function (d) { return d.status === 'active' && used.indexOf(d.id) < 0; });
    return {
      title: '添加店铺菜品',
      sub: '同店同菜品不可重复添加；团购链接必填，跳转按“店铺菜品”粒度生效。',
      body: '<div class="field"><label>选择菜品 *</label><select class="select block" id="f-dish">' +
        (avail.length ? options(avail, '', '请选择菜品') : '<option value="">暂无可添加的菜品</option>') + '</select>' +
        '<div class="help">仅显示已上架且本店尚未添加的菜品；如需新菜品请先到「菜品库」新增。</div></div>' +
        '<div class="field"><label>抖音团购链接 *</label><input class="input block" id="f-dishlink" placeholder="https://haohuo.jinritemai.com/group/...">' +
        '<div class="help">该链接只对当前店铺的这道菜生效。</div></div>' +
        '<div id="formErr" class="field err"></div>',
      footer: '<button class="btn ghost" data-act="modal-close">取消</button><button class="btn primary" data-act="modal-ok">添加</button>'
    };
  }

  function dishFormModal() {
    var m = state.modal;
    var isEdit = !!(m.data && m.data.id);
    var d = m.data || { name: '', emoji: '🍽', tags: [], status: 'active' };
    var tagHTML = DB.tags.filter(function (t) { return t.status === 'active' || m.tags.indexOf(t.id) >= 0; }).map(function (t) {
      return '<button class="pick ' + (m.tags.indexOf(t.id) >= 0 ? 'on' : '') + '" data-act="pick-tag" data-id="' + t.id + '">' + t.name + '</button>';
    }).join('');
    return {
      title: isEdit ? '编辑菜品' : '新增菜品',
      sub: '菜品属于点餐菜品池；标签打在菜品上，店铺菜品继承。',
      body: '<div class="field-grid">' +
        '<div class="field"><label>菜品名称 *</label><input class="input block" id="f-name" value="' + esc(d.name) + '" placeholder="如：鸡胸肉沙拉"></div>' +
        '<div class="field"><label>封面图标</label><input class="input block" id="f-emoji" value="' + esc(d.emoji) + '"></div>' +
        '</div>' +
        '<div class="field"><label>标签词条（可多选）</label><div class="tag-picker" id="tagPicker">' + tagHTML + '</div>' +
        '<div class="help">筛选时命中任一标签即通过；停用词条不可再打标，存量关联保留。</div></div>' +
        '<div class="field"><label>状态</label><select class="select block" id="f-status">' +
        '<option value="active"' + (d.status === 'active' ? ' selected' : '') + '>已上架</option>' +
        '<option value="off"' + (d.status === 'off' ? ' selected' : '') + '>已下架</option>' +
        '</select></div>' +
        '<div id="formErr" class="field err"></div>',
      footer: '<button class="btn ghost" data-act="modal-close">取消</button><button class="btn primary" data-act="modal-ok">' + (isEdit ? '保存修改' : '确认新增') + '</button>'
    };
  }

  function catFormModal() {
    var m = state.modal;
    var isEdit = !!(m.data && m.data.id);
    var c = m.data || { name: '', sort: DB.categories.length + 1 };
    return {
      title: isEdit ? '编辑分类' : '新增分类',
      sub: '分类名称不可重复；排序值越小越靠前。',
      body: '<div class="field"><label>分类名称 *</label><input class="input block" id="f-name" value="' + esc(c.name) + '" placeholder="如：快餐简餐"></div>' +
        '<div class="field"><label>排序</label><input class="input block" id="f-sort" type="number" value="' + c.sort + '"></div>' +
        '<div id="formErr" class="field err"></div>',
      footer: '<button class="btn ghost" data-act="modal-close">取消</button><button class="btn primary" data-act="modal-ok">保存</button>'
    };
  }

  function tagFormModal() {
    var m = state.modal;
    var isEdit = !!(m.data && m.data.id);
    var t = m.data || { name: '', sort: DB.tags.length + 1 };
    return {
      title: isEdit ? '编辑词条' : '新增词条',
      sub: '词条用于菜品打标与自定义描述的解析结果；名称不可重复。',
      body: '<div class="field"><label>词条名称 *</label><input class="input block" id="f-name" value="' + esc(t.name) + '" placeholder="如：拔牙后"></div>' +
        '<div class="field"><label>排序</label><input class="input block" id="f-sort" type="number" value="' + t.sort + '"></div>' +
        '<div id="formErr" class="field err"></div>',
      footer: '<button class="btn ghost" data-act="modal-close">取消</button><button class="btn primary" data-act="modal-ok">保存</button>'
    };
  }

  function userBanModal() {
    var u = state.modal.data;
    return {
      title: '封禁用户',
      sub: '封禁后该用户无法使用抽取与发布能力，操作写入日志。',
      body: '<div class="parse-box">用户：' + esc(u.nickname) + '（注册于 ' + u.createdAt + '）</div>' +
        '<div class="field" style="margin-top:12px"><label>封禁原因 *</label><textarea class="input block" id="reasonInput" placeholder="如：发布违规内容"></textarea></div>' +
        '<div id="formErr" class="field err"></div>',
      footer: '<button class="btn ghost" data-act="modal-close">取消</button><button class="btn danger" data-act="modal-ok">确认封禁</button>'
    };
  }

  function userViewModal() {
    var u = state.modal.data;
    return {
      title: '用户资料',
      sub: '用户端仅抖音授权登录，后台不掌握密码。',
      body: '<div class="parse-box">昵称：' + esc(u.nickname) + '<br>用户 ID：' + u.id + '<br>注册时间：' + u.createdAt +
        '<br>发布数量：' + u.posts + '<br>状态：' + (u.status === 'normal' ? '正常' : '已封禁' + (u.banReason ? '（' + esc(u.banReason) + '）' : '')) + '</div>',
      footer: '<button class="btn ghost" data-act="modal-close">关闭</button>'
    };
  }

  function reviewViewModal() {
    var t = state.modal.data;
    var cd = COOK(t.cookDishId);
    var footer = '<button class="btn ghost" data-act="modal-close">关闭</button>';
    if (t.status === 'pending') {
      footer += '<button class="btn danger" data-act="review-reject" data-id="' + t.id + '">驳回</button>' +
        '<button class="btn primary" data-act="review-approve" data-id="' + t.id + '">审核通过</button>';
    } else if (t.status === 'approved') {
      footer += '<button class="btn danger" data-act="review-offline" data-id="' + t.id + '">下架</button>';
    }
    return {
      title: t.title,
      sub: '作者 ' + t.author + ' · ' + t.duration + ' · 提交于 ' + t.publishAt + ' · 关联菜品 ' + (cd ? cd.name : '—'),
      body: '<div class="video-ph"><div class="play">▶</div><div class="t">视频预览（原型模拟 · 不设业务时长上限）</div></div>' +
        (t.rejectReason ? '<div class="parse-box fail">驳回/下架原因：' + esc(t.rejectReason) + '</div>' : '') +
        '<div class="parse-box" style="margin-top:10px">发布者选择的标签：' + (cd && cd.tags.length ? cd.tags.map(function (x) { return TAG(x); }).join(' / ') : '无') +
        '<br>标签打在菜品上，通过后进入制作菜品池并参与“做饭抽取”。</div>',
      footer: footer,
      wide: true
    };
  }

  function reasonModal(kind) {
    var t = state.modal.data;
    var isReject = kind === 'review-reject';
    return {
      title: isReject ? '驳回教程' : '下架教程',
      sub: isReject ? '驳回原因会展示给作者，作者可查看后删除但不可自行重新提交上线。' : '下架后立即从浏览、搜索与抽取池移除，原因会展示给作者。',
      body: '<div class="parse-box">教程：' + esc(t.title) + ' · 作者 ' + esc(t.author) + '</div>' +
        '<div class="field" style="margin-top:12px"><label>原因 *</label><textarea class="input block" id="reasonInput" placeholder="请填写具体原因"></textarea></div>' +
        '<div id="formErr" class="field err"></div>',
      footer: '<button class="btn ghost" data-act="modal-close">取消</button>' +
        '<button class="btn ' + (isReject ? 'danger' : 'danger') + '" data-act="modal-ok">确认' + (isReject ? '驳回' : '下架') + '</button>'
    };
  }

  function accountFormModal() {
    return {
      title: '新增运营账号',
      sub: '运营可维护商城数据、执行视频审核与查看日志，不具备用户封禁与账号管理权限。',
      body: '<div class="field"><label>登录账号 *</label><input class="input block" id="f-user" placeholder="英文或数字"></div>' +
        '<div class="field"><label>初始密码 *</label><input class="input block" id="f-pass" placeholder="不少于 6 位"></div>' +
        '<div id="formErr" class="field err"></div>',
      footer: '<button class="btn ghost" data-act="modal-close">取消</button><button class="btn primary" data-act="modal-ok">创建账号</button>'
    };
  }

  function confirmModal(o) {
    return {
      title: o.title,
      sub: o.sub || '',
      body: '<div class="parse-box' + (o.danger ? ' fail' : '') + '">' + o.text + '</div>',
      footer: '<button class="btn ghost" data-act="modal-close">取消</button>' +
        '<button class="btn ' + (o.danger ? 'danger' : 'primary') + '" data-act="modal-ok">' + o.okText + '</button>'
    };
  }

  function dishRefsModal() {
    var d = state.modal.data;
    var shops = DB.shopDishes.filter(function (sd) { return sd.dishId === d.id; }).map(function (sd) {
      var s = SHOP(sd.shopId);
      return s ? '<tr><td>' + esc(s.name) + '</td><td>' + AREA(s.areaId) + '</td><td>' + (sd.status === 'active' ? '<span class="badge green">在售</span>' : '<span class="badge gray">停售</span>') + '</td></tr>' : '';
    }).join('');
    return {
      title: '关联店铺 · ' + d.name,
      sub: '菜品下架后，以下店铺菜品会同步失效；可据此判断影响范围。',
      body: '<div class="table-wrap"><table class="grid"><thead><tr><th>店铺</th><th>区域</th><th>状态</th></tr></thead><tbody>' +
        (shops || '<tr><td colspan="3"><div class="empty-state">暂未关联店铺</div></td></tr>') + '</tbody></table></div>',
      footer: '<button class="btn ghost" data-act="modal-close">关闭</button>',
      wide: true
    };
  }

  function modalHTML() {
    var m = state.modal;
    if (!m) return '';
    var v;
    switch (m.type) {
      case 'shop-form': v = shopFormModal(); break;
      case 'shop-del': v = shopDelModal(); break;
      case 'shopdish-form': v = shopDishFormModal(); break;
      case 'dish-form': v = dishFormModal(); break;
      case 'cat-form': v = catFormModal(); break;
      case 'tag-form': v = tagFormModal(); break;
      case 'user-ban': v = userBanModal(); break;
      case 'user-view': v = userViewModal(); break;
      case 'review-view': v = reviewViewModal(); break;
      case 'review-reject': v = reasonModal('review-reject'); break;
      case 'review-offline': v = reasonModal('review-offline'); break;
      case 'account-form': v = accountFormModal(); break;
      case 'confirm': v = confirmModal(m.data); break;
      case 'dish-refs': v = dishRefsModal(); break;
      default: v = { title: '', body: '', footer: '' };
    }
    return '<div class="mask" data-act="modal-close"><div class="modal-box ' + (v.wide ? 'wide' : '') + '" data-stop="1">' +
      '<div class="modal-head"><h3>' + v.title + '</h3>' + (v.sub ? '<p>' + v.sub + '</p>' : '') + '</div>' +
      '<div class="modal-body">' + v.body + '</div>' +
      '<div class="modal-foot">' + v.footer + '</div>' +
      '</div></div>';
  }

  function renderOverlay() {
    var html = modalHTML();
    if (state.toast) html += '<div class="toast-a">' + esc(state.toast) + '</div>';
    overlay.innerHTML = html;
  }

  function closeModal() { state.modal = null; renderOverlay(); }

  /* ---------------- 弹窗提交 ---------------- */
  function val(id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; }

  function saveShop() {
    var name = val('f-name'), emoji = val('f-emoji') || '🏪', cat = val('f-cat'), addr = val('f-address'), link = val('f-link'), status = val('f-status');
    if (!name) { setErr('请填写店铺名称'); return; }
    if (!cat) { setErr('请选择店铺分类'); return; }
    if (!addr) { setErr('请填写店铺地址'); return; }
    if (!state.modal.geo) { setErr('地址尚未解析成功，请先点“解析地址”'); return; }
    var isEdit = !!(state.modal.data && state.modal.data.id);
    var geo = state.modal.geo;
    if (isEdit) {
      var s = SHOP(state.modal.data.id);
      s.name = name; s.emoji = emoji; s.categoryId = cat; s.address = addr; s.groupPage = link;
      s.status = status; s.areaId = geo.areaId; s.lat = geo.lat; s.lng = geo.lng;
      addLog('修改', '店铺「' + name + '」');
      closeModal(); render(); toast('店铺已保存');
    } else {
      DB.shops.push({
        id: uid('s'), name: name, emoji: emoji, categoryId: cat, areaId: geo.areaId,
        address: addr, lat: geo.lat, lng: geo.lng, distanceKm: null,
        groupPage: link, status: status
      });
      addLog('新增', '店铺「' + name + '」');
      closeModal(); render(); toast('店铺已新增');
    }
  }

  function saveShopDish() {
    var dishId = val('f-dish'), link = val('f-dishlink');
    if (!dishId) { setErr('请选择菜品'); return; }
    if (!link) { setErr('团购链接为必填项'); return; }
    if (link.indexOf('http') !== 0) { setErr('团购链接需以 http 开头'); return; }
    var shopId = state.modal.shopId;
    var dup = DB.shopDishes.some(function (sd) { return sd.shopId === shopId && sd.dishId === dishId; });
    if (dup) { setErr('该菜品已在本店，不能重复添加'); return; }
    DB.shopDishes.push({ id: uid('sd'), shopId: shopId, dishId: dishId, link: link, status: 'active' });
    var d = DISH(dishId);
    addLog('新增', '店铺菜品「' + (d ? d.name : dishId) + '」');
    closeModal(); render(); toast('菜品已添加到店铺');
  }

  function saveDish() {
    var name = val('f-name'), emoji = val('f-emoji') || '🍽', status = val('f-status');
    if (!name) { setErr('请填写菜品名称'); return; }
    var isEdit = !!(state.modal.data && state.modal.data.id);
    var dup = DB.dishes.some(function (d) { return d.name === name && (!isEdit || d.id !== state.modal.data.id); });
    if (dup) { setErr('点餐菜品池已存在同名菜品，请直接关联已有菜品'); return; }
    var tags = state.modal.tags.slice();
    if (isEdit) {
      var d = DISH(state.modal.data.id);
      d.name = name; d.emoji = emoji; d.tags = tags; d.status = status;
      addLog('修改', '菜品「' + name + '」');
    } else {
      DB.dishes.push({ id: uid('d'), name: name, emoji: emoji, tags: tags, status: status });
      addLog('新增', '菜品「' + name + '」');
    }
    closeModal(); render(); toast('菜品已保存');
  }

  function saveCat() {
    var name = val('f-name'), sort = parseInt(val('f-sort'), 10) || 0;
    if (!name) { setErr('请填写分类名称'); return; }
    var isEdit = !!(state.modal.data && state.modal.data.id);
    var dup = DB.categories.some(function (c) { return c.name === name && (!isEdit || c.id !== state.modal.data.id); });
    if (dup) { setErr('分类名称不可重复'); return; }
    if (isEdit) {
      var c = DB.categories.filter(function (x) { return x.id === state.modal.data.id; })[0];
      c.name = name; c.sort = sort;
      addLog('修改', '分类「' + name + '」');
    } else {
      DB.categories.push({ id: uid('c'), name: name, sort: sort, status: 'active' });
      addLog('新增', '分类「' + name + '」');
    }
    closeModal(); render(); toast('分类已保存');
  }

  function saveTag() {
    var name = val('f-name'), sort = parseInt(val('f-sort'), 10) || 0;
    if (!name) { setErr('请填写词条名称'); return; }
    var isEdit = !!(state.modal.data && state.modal.data.id);
    var dup = DB.tags.some(function (t) { return t.name === name && (!isEdit || t.id !== state.modal.data.id); });
    if (dup) { setErr('词条名称不可重复'); return; }
    if (isEdit) {
      var t = DB.tags.filter(function (x) { return x.id === state.modal.data.id; })[0];
      t.name = name; t.sort = sort;
      addLog('修改', '标签词条「' + name + '」');
    } else {
      DB.tags.push({ id: uid('t'), name: name, sort: sort, status: 'active' });
      addLog('新增', '标签词条「' + name + '」');
    }
    closeModal(); render(); toast('词条已保存');
  }

  function saveUserBan() {
    var reason = val('reasonInput');
    if (!reason) { setErr('请填写封禁原因'); return; }
    var u = state.modal.data;
    u.status = 'banned';
    u.banReason = reason;
    addLog('封禁', '用户「' + u.nickname + '」');
    closeModal(); render(); toast('已封禁该用户');
  }

  function saveReason(kind) {
    var reason = val('reasonInput');
    if (!reason) { setErr('请填写原因'); return; }
    var t = DB.tutorials.filter(function (x) { return x.id === state.modal.data.id; })[0];
    t.rejectReason = reason;
    if (kind === 'review-reject') {
      t.status = 'rejected';
      addLog('驳回', '教程「' + t.title + '」');
      toast('已驳回，原因将展示给作者');
    } else {
      t.status = 'offline';
      addLog('下架', '教程「' + t.title + '」');
      toast('已下架，教程已移出抽取池');
    }
    closeModal(); render();
  }

  function saveAccount() {
    var u = val('f-user'), p = val('f-pass');
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(u)) { setErr('账号需为 3-20 位字母、数字或下划线'); return; }
    if (p.length < 6) { setErr('密码不少于 6 位'); return; }
    if (DB.adminAccounts.some(function (a) { return a.username === u; })) { setErr('该账号已存在'); return; }
    DB.adminAccounts.push({ username: u, password: p, role: '运营', name: '运营账号 ' + u, status: 'active' });
    addLog('账号管理', '新增运营账号「' + u + '」');
    closeModal(); render(); toast('运营账号已创建');
  }

  /* ---------------- 动作分发 ---------------- */
  function geoLookup(addr) {
    if (addr.indexOf('大学城') >= 0) return { areaId: 'a3', lat: 30.2641, lng: 120.1420 };
    if (addr.indexOf('人民路') >= 0 || addr.indexOf('老城') >= 0) return { areaId: 'a4', lat: 30.2580, lng: 120.1320 };
    if (addr.indexOf('东') >= 0) return { areaId: 'a1', lat: 30.2712, lng: 120.1502 };
    if (addr.indexOf('西') >= 0) return { areaId: 'a2', lat: 30.2688, lng: 120.1466 };
    return null;
  }

  function reviewTutorial(id) {
    var t = DB.tutorials.filter(function (x) { return x.id === id; })[0];
    return t;
  }

  function doAction(act, ds, el) {
    switch (act) {
      case 'login-submit': doLogin(); return;
      case 'fill-account':
        document.getElementById('loginUser').value = ds.u;
        document.getElementById('loginPass').value = '123456';
        return;
      case 'logout':
        state.logged = false; state.account = null; state.modal = null;
        render(); return;
      case 'nav':
        state.page = ds.k; state.params = {}; state.modal = null; render(); return;
      case 'page':
        state.pager[ds.key] = (state.pager[ds.key] || 1) + parseInt(ds.dir, 10);
        refreshList(); return;
      case 'back-shops':
        state.page = 'shops'; render(); return;

      /* 店铺 */
      case 'shop-new':
        state.modal = { type: 'shop-form', data: null, geo: null };
        renderOverlay(); return;
      case 'shop-edit':
        var s = SHOP(ds.id);
        state.modal = { type: 'shop-form', data: s, geo: { areaId: s.areaId, lat: s.lat, lng: s.lng } };
        renderOverlay(); return;
      case 'shop-del':
        state.modal = { type: 'shop-del', data: SHOP(ds.id) };
        renderOverlay(); return;
      case 'shop-toggle':
        var st = SHOP(ds.id);
        st.status = st.status === 'active' ? 'off' : 'active';
        addLog('上下架', '店铺「' + st.name + '」→ ' + (st.status === 'active' ? '上架' : '下架'));
        render(); toast('店铺已' + (st.status === 'active' ? '上架' : '下架')); return;
      case 'shop-dishes':
        state.page = 'shopDishes'; state.params = { shopId: ds.id }; render(); return;

      /* 店铺菜品 */
      case 'sd-new':
        state.modal = { type: 'shopdish-form', shopId: state.params.shopId };
        renderOverlay(); return;
      case 'sd-toggle':
        var sd = DB.shopDishes.filter(function (x) { return x.id === ds.id; })[0];
        sd.status = sd.status === 'active' ? 'off' : 'active';
        addLog('上下架', '店铺菜品「' + (DISH(sd.dishId) || {}).name + '」');
        render(); toast('已更新'); return;
      case 'sd-del':
        var sd2 = DB.shopDishes.filter(function (x) { return x.id === ds.id; })[0];
        DB.shopDishes = DB.shopDishes.filter(function (x) { return x.id !== ds.id; });
        addLog('删除', '店铺菜品「' + (DISH(sd2.dishId) || {}).name + '」');
        render(); toast('已删除该店铺菜品'); return;
      case 'sd-batch':
        var checks = Array.prototype.slice.call(document.querySelectorAll('.row-check:checked')).map(function (c) { return c.value; });
        if (!checks.length) { toast('先勾选要操作的菜品'); return; }
        DB.shopDishes.forEach(function (x) { if (checks.indexOf(x.id) >= 0) x.status = ds.v; });
        addLog('上下架', '批量' + (ds.v === 'active' ? '上架' : '停售') + ' ' + checks.length + ' 条店铺菜品');
        render(); toast('已处理 ' + checks.length + ' 条'); return;
      case 'parse-addr':
        var addr = val('f-address');
        var box = document.getElementById('addrBox');
        if (!addr) { box.innerHTML = '<div class="parse-box fail">请先填写店铺地址</div>'; return; }
        box.innerHTML = '<div class="parse-box">正在解析地址…</div>';
        setTimeout(function () {
          var geo = geoLookup(addr);
          var b = document.getElementById('addrBox');
          if (!b) return;
          if (!geo) {
            state.modal.geo = null;
            b.innerHTML = '<div class="parse-box fail">无法解析该地址，请补充门牌号或区域信息（如“校本部东区…”）</div>';
          } else {
            state.modal.geo = geo;
            b.innerHTML = '<div class="parse-box ok">解析成功：归属「' + AREA(geo.areaId) + '」 · 坐标 ' + geo.lat.toFixed(4) + ', ' + geo.lng.toFixed(4) + '</div>';
          }
        }, 500);
        return;

      /* 菜品库 */
      case 'dish-new':
        state.modal = { type: 'dish-form', data: null, tags: [] };
        renderOverlay(); return;
      case 'dish-edit':
        var d = DISH(ds.id);
        state.modal = { type: 'dish-form', data: d, tags: d.tags.slice() };
        renderOverlay(); return;
      case 'dish-refs':
        state.modal = { type: 'dish-refs', data: DISH(ds.id) };
        renderOverlay(); return;
      case 'dish-toggle':
        var d2 = DISH(ds.id);
        d2.status = d2.status === 'active' ? 'off' : 'active';
        addLog('上下架', '菜品「' + d2.name + '」→ ' + (d2.status === 'active' ? '上架' : '下架'));
        render(); toast('菜品已' + (d2.status === 'active' ? '上架' : '下架')); return;
      case 'dish-del':
        var d3 = DISH(ds.id);
        state.modal = {
          type: 'confirm',
          data: {
            title: '删除菜品',
            sub: '删除后关联的店铺菜品将同步失效，操作不可撤销。',
            text: '将删除菜品「' + d3.name + '」，当前关联 ' + DB.shopDishes.filter(function (x) { return x.dishId === d3.id; }).length + ' 家店铺。',
            okText: '确认删除',
            danger: true,
            onOk: 'dish-del-confirm',
            dishId: d3.id
          }
        };
        renderOverlay(); return;
      case 'pick-tag':
        var tid = ds.id;
        var idx = state.modal.tags.indexOf(tid);
        if (idx >= 0) state.modal.tags.splice(idx, 1); else state.modal.tags.push(tid);
        el.classList.toggle('on');
        return;

      /* 分类 */
      case 'cat-new':
        state.modal = { type: 'cat-form', data: null }; renderOverlay(); return;
      case 'cat-edit':
        state.modal = { type: 'cat-form', data: DB.categories.filter(function (x) { return x.id === ds.id; })[0] };
        renderOverlay(); return;
      case 'cat-toggle':
        var ct = DB.categories.filter(function (x) { return x.id === ds.id; })[0];
        ct.status = ct.status === 'active' ? 'off' : 'active';
        addLog('修改', '分类「' + ct.name + '」→ ' + (ct.status === 'active' ? '启用' : '停用'));
        render(); toast('分类已' + (ct.status === 'active' ? '启用' : '停用')); return;
      case 'cat-move':
        var sorted = DB.categories.slice().sort(function (a, b) { return a.sort - b.sort; });
        var i = sorted.findIndex(function (x) { return x.id === ds.id; });
        var j = i + parseInt(ds.dir, 10);
        if (j < 0 || j >= sorted.length) return;
        var tmp = sorted[i].sort; sorted[i].sort = sorted[j].sort; sorted[j].sort = tmp;
        addLog('修改', '分类排序调整');
        render(); return;

      /* 词条 */
      case 'tag-new':
        state.modal = { type: 'tag-form', data: null }; renderOverlay(); return;
      case 'tag-edit':
        state.modal = { type: 'tag-form', data: DB.tags.filter(function (x) { return x.id === ds.id; })[0] };
        renderOverlay(); return;
      case 'tag-toggle':
        var tg = DB.tags.filter(function (x) { return x.id === ds.id; })[0];
        tg.status = tg.status === 'active' ? 'off' : 'active';
        addLog('修改', '标签词条「' + tg.name + '」→ ' + (tg.status === 'active' ? '启用' : '停用'));
        render(); toast('词条已' + (tg.status === 'active' ? '启用' : '停用')); return;

      /* 审核 */
      case 'review-tab':
        state.f.review = ds.k; render(); return;
      case 'review-view':
        state.modal = { type: 'review-view', data: reviewTutorial(ds.id) }; renderOverlay(); return;
      case 'review-approve':
        var ta = reviewTutorial(ds.id);
        ta.status = 'approved';
        ta.rejectReason = '';
        addLog('审核通过', '教程「' + ta.title + '」');
        state.modal = null; render(); toast('已通过，教程已进入抽取池'); return;
      case 'review-reject':
        state.modal = { type: 'review-reject', data: reviewTutorial(ds.id) }; renderOverlay(); return;
      case 'review-offline':
        state.modal = { type: 'review-offline', data: reviewTutorial(ds.id) }; renderOverlay(); return;

      /* 用户 */
      case 'user-view':
        state.modal = { type: 'user-view', data: DB.users.filter(function (x) { return x.id === ds.id; })[0] };
        renderOverlay(); return;
      case 'user-ban':
        if (state.account.role !== '超管') { toast('当前角色无用户封禁权限'); return; }
        state.modal = { type: 'user-ban', data: DB.users.filter(function (x) { return x.id === ds.id; })[0] };
        renderOverlay(); return;
      case 'user-unban':
        if (state.account.role !== '超管') { toast('当前角色无用户封禁权限'); return; }
        var un = DB.users.filter(function (x) { return x.id === ds.id; })[0];
        un.status = 'normal';
        un.banReason = '';
        addLog('解封', '用户「' + un.nickname + '」');
        render(); toast('已解封该用户'); return;

      /* 账号 */
      case 'account-new':
        state.modal = { type: 'account-form' }; renderOverlay(); return;
      case 'account-reset':
        state.modal = {
          type: 'confirm',
          data: {
            title: '重置密码',
            sub: '重置后密码恢复为初始值 123456，请通知该账号尽快修改。',
            text: '账号：' + ds.u,
            okText: '确认重置',
            onOk: 'account-reset-confirm',
            username: ds.u
          }
        };
        renderOverlay(); return;
      case 'account-toggle':
        var acc = DB.adminAccounts.filter(function (a) { return a.username === ds.u; })[0];
        acc.status = (acc.status || 'active') === 'active' ? 'off' : 'active';
        addLog('账号管理', (acc.status === 'active' ? '启用' : '停用') + '运营账号「' + acc.username + '」');
        render(); toast('账号已' + (acc.status === 'active' ? '启用' : '停用')); return;

      /* 弹窗通用 */
      case 'modal-close':
        closeModal(); return;
      case 'modal-ok':
        submitModal(); return;
      default:
        return;
    }
  }

  function submitModal() {
    var m = state.modal;
    if (!m) return;
    switch (m.type) {
      case 'shop-form': saveShop(); return;
      case 'shop-del':
        var s = m.data;
        DB.shopDishes = DB.shopDishes.filter(function (x) { return x.shopId !== s.id; });
        DB.shops = DB.shops.filter(function (x) { return x.id !== s.id; });
        addLog('删除', '店铺「' + s.name + '」及其店铺菜品');
        closeModal(); render(); toast('店铺已删除'); return;
      case 'shopdish-form': saveShopDish(); return;
      case 'dish-form': saveDish(); return;
      case 'cat-form': saveCat(); return;
      case 'tag-form': saveTag(); return;
      case 'user-ban': saveUserBan(); return;
      case 'review-reject': saveReason('review-reject'); return;
      case 'review-offline': saveReason('review-offline'); return;
      case 'account-form': saveAccount(); return;
      case 'confirm':
        var d = m.data;
        if (d.onOk === 'dish-del-confirm') {
          var dish = DISH(d.dishId);
          DB.shopDishes = DB.shopDishes.filter(function (x) { return x.dishId !== d.dishId; });
          DB.dishes = DB.dishes.filter(function (x) { return x.id !== d.dishId; });
          addLog('删除', '菜品「' + dish.name + '」及其店铺菜品');
          closeModal(); render(); toast('菜品已删除');
        } else if (d.onOk === 'account-reset-confirm') {
          var acc = DB.adminAccounts.filter(function (a) { return a.username === d.username; })[0];
          acc.password = '123456';
          addLog('重置密码', '账号「' + d.username + '」');
          closeModal(); render(); toast('密码已重置为 123456');
        }
        return;
      default: closeModal();
    }
  }

  function refreshList() {
    var area = document.getElementById('list-area');
    if (!area) { render(); return; }
    if (state.page === 'shops') area.innerHTML = shopListHTML();
    else if (state.page === 'dishes') area.innerHTML = dishListHTML();
    else if (state.page === 'users') area.innerHTML = userListHTML();
    else if (state.page === 'logs') area.innerHTML = logListHTML();
    else if (state.page === 'review') area.innerHTML = reviewListHTML();
    else render();
  }

  /* ---------------- 事件 ---------------- */
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el) return;
    if (e.target.closest('.modal-box') && el.getAttribute('data-act') === 'modal-close') return;
    doAction(el.getAttribute('data-act'), el.dataset, el);
  });

  document.addEventListener('input', function (e) {
    var id = e.target.id;
    if (id === 'shopKw') { state.f.shop.kw = e.target.value.trim(); state.pager.shops = 1; refreshList(); }
    else if (id === 'dishKw') { state.f.dish.kw = e.target.value.trim(); refreshList(); }
    else if (id === 'userKw') { state.f.user.kw = e.target.value.trim(); state.pager.users = 1; refreshList(); }
    else if (id === 'logKw') { state.f.log.kw = e.target.value.trim(); state.pager.logs = 1; refreshList(); }
  });

  document.addEventListener('change', function (e) {
    var id = e.target.id;
    if (id === 'shopCat') { state.f.shop.cat = e.target.value; state.pager.shops = 1; refreshList(); }
    else if (id === 'shopArea') { state.f.shop.area = e.target.value; state.pager.shops = 1; refreshList(); }
    else if (id === 'shopStatus') { state.f.shop.status = e.target.value; state.pager.shops = 1; refreshList(); }
    else if (id === 'dishTag') { state.f.dish.tag = e.target.value; refreshList(); }
    else if (id === 'userStatus') { state.f.user.status = e.target.value; state.pager.users = 1; refreshList(); }
    else if (id === 'logType') { state.f.log.type = e.target.value; state.pager.logs = 1; refreshList(); }
  });

  render();
})();
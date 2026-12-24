/* 原型模拟数据：用户端与管理端共用同一份初始数据 */
window.MOCK = {
  areas: [
    { id: 'a1', name: '校本部·东区' },
    { id: 'a2', name: '校本部·西区' },
    { id: 'a3', name: '大学城·中心' },
    { id: 'a4', name: '老城区·人民路' }
  ],

  categories: [
    { id: 'c1', name: '快餐简餐', sort: 1, status: 'active' },
    { id: 'c2', name: '面食粉面', sort: 2, status: 'active' },
    { id: 'c3', name: '饮品甜点', sort: 3, status: 'active' },
    { id: 'c4', name: '烧烤夜宵', sort: 4, status: 'active' },
    { id: 'c5', name: '家常小炒', sort: 5, status: 'active' }
  ],

  tags: [
    { id: 't1', name: '减脂', sort: 1, status: 'active' },
    { id: 't2', name: '增肌', sort: 2, status: 'active' },
    { id: 't3', name: '生病', sort: 3, status: 'active' },
    { id: 't4', name: '拔牙后', sort: 4, status: 'active' },
    { id: 't5', name: '忌口·香菜', sort: 5, status: 'active' }
  ],

  /* 点餐菜品池 */
  dishes: [
    { id: 'd1', name: '鸡胸肉沙拉', emoji: '🥗', tags: ['t1'], status: 'active' },
    { id: 'd2', name: '番茄牛肉面', emoji: '🍜', tags: ['t2'], status: 'active' },
    { id: 'd3', name: '白粥配小菜', emoji: '🍚', tags: ['t3', 't4'], status: 'active' },
    { id: 'd4', name: '鸡蛋羹', emoji: '🥚', tags: ['t3', 't4'], status: 'active' },
    { id: 'd5', name: '麻辣香锅', emoji: '🌶️', tags: ['t2', 't5'], status: 'active' },
    { id: 'd6', name: '三鲜水饺', emoji: '🥟', tags: ['t2'], status: 'active' },
    { id: 'd7', name: '黄焖鸡米饭', emoji: '🍗', tags: ['t2'], status: 'active' },
    { id: 'd8', name: '燕麦牛奶碗', emoji: '🥣', tags: ['t1'], status: 'active' },
    { id: 'd9', name: '手打柠檬茶', emoji: '🍋', tags: [], status: 'active' },
    { id: 'd10', name: '红烧肉盖饭', emoji: '🍖', tags: [], status: 'active' },
    { id: 'd11', name: '清蒸鲈鱼', emoji: '🐟', tags: ['t1', 't3'], status: 'active' },
    { id: 'd12', name: '牛肉米粉', emoji: '🍲', tags: ['t2', 't5'], status: 'active' }
  ],

  shops: [
    { id: 's1', name: '川味小厨', emoji: '🍲', categoryId: 'c5', areaId: 'a1', address: '校本部东区学府路 12 号', lat: 30.2712, lng: 120.1502, distanceKm: 0.4, groupPage: 'https://haohuo.jinritemai.com/shop/s1', status: 'active' },
    { id: 's2', name: '轻食主义', emoji: '🥗', categoryId: 'c1', areaId: 'a1', address: '校本部东区学府路 88 号', lat: 30.2705, lng: 120.1511, distanceKm: 0.8, groupPage: 'https://haohuo.jinritemai.com/shop/s2', status: 'active' },
    { id: 's3', name: '老王面馆', emoji: '🍜', categoryId: 'c2', areaId: 'a2', address: '校本部西区文汇路 3 号', lat: 30.2688, lng: 120.1466, distanceKm: 1.2, groupPage: 'https://haohuo.jinritemai.com/shop/s3', status: 'active' },
    { id: 's4', name: '暖粥小铺', emoji: '🍚', categoryId: 'c1', areaId: 'a2', address: '校本部西区文汇路 27 号', lat: 30.2679, lng: 120.1451, distanceKm: 1.5, groupPage: 'https://haohuo.jinritemai.com/shop/s4', status: 'active' },
    { id: 's5', name: '烧烤江湖', emoji: '🍢', categoryId: 'c4', areaId: 'a3', address: '大学城中心夜市 6 号摊', lat: 30.2641, lng: 120.1420, distanceKm: 2.4, groupPage: 'https://haohuo.jinritemai.com/shop/s5', status: 'active' },
    { id: 's6', name: '茶饮研究所', emoji: '🧋', categoryId: 'c3', areaId: 'a3', address: '大学城中心商业街 19 号', lat: 30.2635, lng: 120.1408, distanceKm: 2.9, groupPage: 'https://haohuo.jinritemai.com/shop/s6', status: 'active' },
    { id: 's7', name: '湘味人家', emoji: '🌶️', categoryId: 'c5', areaId: 'a4', address: '老城区人民路 108 号', lat: 30.2590, lng: 120.1330, distanceKm: 3.6, groupPage: 'https://haohuo.jinritemai.com/shop/s7', status: 'active' },
    { id: 's8', name: '黄焖鸡米饭', emoji: '🍗', categoryId: 'c1', areaId: 'a4', address: '老城区人民路 26 号', lat: 30.2578, lng: 120.1312, distanceKm: 4.2, groupPage: 'https://haohuo.jinritemai.com/shop/s8', status: 'active' },
    { id: 's9', name: '东北饺子馆', emoji: '🥟', categoryId: 'c2', areaId: 'a1', address: '校本部东区学府路 45 号', lat: 30.2720, lng: 120.1489, distanceKm: 1.9, groupPage: 'https://haohuo.jinritemai.com/shop/s9', status: 'active' },
    { id: 's10', name: '轻食工坊', emoji: '🥙', categoryId: 'c1', areaId: 'a2', address: '校本部西区文汇路 66 号', lat: 30.2683, lng: 120.1440, distanceKm: 2.1, groupPage: 'https://haohuo.jinritemai.com/shop/s10', status: 'active' }
  ],

  /* 店铺菜品：一条对应一个团购链接 */
  shopDishes: [
    { id: 'sd1', shopId: 's1', dishId: 'd5', link: 'https://haohuo.jinritemai.com/group/s1-d5', status: 'active' },
    { id: 'sd2', shopId: 's1', dishId: 'd10', link: 'https://haohuo.jinritemai.com/group/s1-d10', status: 'active' },
    { id: 'sd3', shopId: 's1', dishId: 'd12', link: 'https://haohuo.jinritemai.com/group/s1-d12', status: 'active' },
    { id: 'sd4', shopId: 's2', dishId: 'd1', link: 'https://haohuo.jinritemai.com/group/s2-d1', status: 'active' },
    { id: 'sd5', shopId: 's2', dishId: 'd8', link: 'https://haohuo.jinritemai.com/group/s2-d8', status: 'active' },
    { id: 'sd6', shopId: 's3', dishId: 'd2', link: 'https://haohuo.jinritemai.com/group/s3-d2', status: 'active' },
    { id: 'sd7', shopId: 's3', dishId: 'd12', link: 'https://haohuo.jinritemai.com/group/s3-d12', status: 'active' },
    { id: 'sd8', shopId: 's4', dishId: 'd3', link: 'https://haohuo.jinritemai.com/group/s4-d3', status: 'active' },
    { id: 'sd9', shopId: 's4', dishId: 'd4', link: 'https://haohuo.jinritemai.com/group/s4-d4', status: 'active' },
    { id: 'sd10', shopId: 's4', dishId: 'd11', link: 'https://haohuo.jinritemai.com/group/s4-d11', status: 'active' },
    { id: 'sd11', shopId: 's5', dishId: 'd5', link: 'https://haohuo.jinritemai.com/group/s5-d5', status: 'active' },
    { id: 'sd12', shopId: 's5', dishId: 'd6', link: 'https://haohuo.jinritemai.com/group/s5-d6', status: 'active' },
    { id: 'sd13', shopId: 's6', dishId: 'd9', link: 'https://haohuo.jinritemai.com/group/s6-d9', status: 'active' },
    { id: 'sd14', shopId: 's7', dishId: 'd5', link: 'https://haohuo.jinritemai.com/group/s7-d5', status: 'active' },
    { id: 'sd15', shopId: 's7', dishId: 'd10', link: 'https://haohuo.jinritemai.com/group/s7-d10', status: 'active' },
    { id: 'sd16', shopId: 's8', dishId: 'd7', link: 'https://haohuo.jinritemai.com/group/s8-d7', status: 'active' },
    { id: 'sd17', shopId: 's9', dishId: 'd6', link: 'https://haohuo.jinritemai.com/group/s9-d6', status: 'active' },
    { id: 'sd18', shopId: 's9', dishId: 'd2', link: 'https://haohuo.jinritemai.com/group/s9-d2', status: 'active' },
    { id: 'sd19', shopId: 's10', dishId: 'd1', link: 'https://haohuo.jinritemai.com/group/s10-d1', status: 'active' },
    { id: 'sd20', shopId: 's10', dishId: 'd8', link: 'https://haohuo.jinritemai.com/group/s10-d8', status: 'active' },
    { id: 'sd21', shopId: 's10', dishId: 'd11', link: 'https://haohuo.jinritemai.com/group/s10-d11', status: 'active' }
  ],

  /* 制作菜品池（与点餐池独立，同名菜品分别存储） */
  cookDishes: [
    { id: 'k1', name: '番茄炒蛋', emoji: '🍅', tags: [], status: 'active' },
    { id: 'k2', name: '可乐鸡翅', emoji: '🍗', tags: [], status: 'active' },
    { id: 'k3', name: '减脂鸡胸沙拉', emoji: '🥗', tags: ['t1'], status: 'active' },
    { id: 'k4', name: '小米南瓜粥', emoji: '🥣', tags: ['t3', 't4'], status: 'active' },
    { id: 'k5', name: '葱油拌面', emoji: '🍝', tags: [], status: 'active' },
    { id: 'k6', name: '香煎三文鱼', emoji: '🐟', tags: ['t2'], status: 'active' },
    { id: 'k7', name: '蒜蓉西兰花', emoji: '🥦', tags: ['t1'], status: 'active' },
    { id: 'k8', name: '红糖糍粑', emoji: '🍡', tags: [], status: 'active' },
    { id: 'k9', name: '番茄鸡蛋面', emoji: '🍜', tags: [], status: 'active' },
    { id: 'k10', name: '烤红薯', emoji: '🍠', tags: [], status: 'active' },
    { id: 'k11', name: '电饭煲排骨焖饭', emoji: '🍚', tags: ['t2'], status: 'active' }
  ],

  tutorials: [
    { id: 'v1', cookDishId: 'k1', title: '番茄炒蛋·新手零失败', author: '小鹿', duration: '03:20', status: 'approved', publishAt: '2026-11-28', emoji: '🍅' },
    { id: 'v2', cookDishId: 'k1', title: '番茄炒蛋（少油版）', author: '阿哲', duration: '04:05', status: 'approved', publishAt: '2026-11-30', emoji: '🍅' },
    { id: 'v3', cookDishId: 'k2', title: '可乐鸡翅·宿舍电煮锅版', author: '豆芽', duration: '05:12', status: 'approved', publishAt: '2026-12-01', emoji: '🍗' },
    { id: 'v4', cookDishId: 'k4', title: '小米南瓜粥·养胃做法', author: '阿May', duration: '02:48', status: 'approved', publishAt: '2026-12-02', emoji: '🥣' },
    { id: 'v5', cookDishId: 'k3', title: '减脂鸡胸沙拉·一周备餐', author: '小鹿', duration: '06:30', status: 'approved', publishAt: '2026-12-03', emoji: '🥗' },
    { id: 'v6', cookDishId: 'k5', title: '葱油拌面·十分钟出锅', author: '老陈', duration: '03:40', status: 'pending', publishAt: '2026-12-04', emoji: '🍝' },
    { id: 'v7', cookDishId: 'k6', title: '香煎三文鱼·高蛋白', author: '阿哲', duration: '04:50', status: 'approved', publishAt: '2026-12-04', emoji: '🐟' },
    { id: 'v8', cookDishId: 'k7', title: '蒜蓉西兰花·少油快手', author: '阿May', duration: '02:20', status: 'approved', publishAt: '2026-12-05', emoji: '🥦' },
    { id: 'v9', cookDishId: 'k8', title: '红糖糍粑', author: '豆芽', duration: '05:00', status: 'rejected', rejectReason: '画面模糊，且未展示完整制作步骤', publishAt: '2026-12-04', emoji: '🍡' },
    { id: 'v10', cookDishId: 'k4', title: '小米南瓜粥（电饭煲版）', author: '老陈', duration: '03:10', status: 'approved', publishAt: '2026-12-05', emoji: '🥣' },
    { id: 'v11', cookDishId: 'k2', title: '可乐鸡翅（少糖版）', author: '小鹿', duration: '04:20', status: 'pending', publishAt: '2026-12-05', emoji: '🍗' },
    { id: 'v12', cookDishId: 'k9', title: '番茄鸡蛋面·宿舍小锅版', author: '豆豆', duration: '04:12', status: 'approved', publishAt: '2026-12-02', emoji: '🍜' },
    { id: 'v13', cookDishId: 'k10', title: '微波炉烤红薯', author: '豆豆', duration: '02:05', status: 'rejected', rejectReason: '画面过暗，且未展示完整制作步骤', publishAt: '2026-12-03', emoji: '🍠' },
    { id: 'v14', cookDishId: 'k11', title: '电饭煲排骨焖饭', author: '豆豆', duration: '05:30', status: 'pending', publishAt: '2026-12-04', emoji: '🍚' }
  ],

  users: [
    { id: 'u1', nickname: '豆豆', avatar: '🐱', createdAt: '2026-01-12', status: 'normal', posts: 3 },
    { id: 'u2', nickname: '小鹿', avatar: '🦌', createdAt: '2026-02-03', status: 'normal', posts: 5 },
    { id: 'u3', nickname: '阿哲', avatar: '🐻', createdAt: '2026-02-18', status: 'normal', posts: 2 },
    { id: 'u4', nickname: '阿May', avatar: '🐰', createdAt: '2026-03-02', status: 'normal', posts: 4 },
    { id: 'u5', nickname: '老陈', avatar: '👨', createdAt: '2026-03-15', status: 'banned', posts: 1, banReason: '发布违规内容' },
    { id: 'u6', nickname: '豆芽', avatar: '🌱', createdAt: '2026-03-28', status: 'normal', posts: 2 },
    { id: 'u7', nickname: '咖喱', avatar: '🍛', createdAt: '2026-04-10', status: 'normal', posts: 0 },
    { id: 'u8', nickname: '小满', avatar: '🌙', createdAt: '2026-04-22', status: 'normal', posts: 1 },
    { id: 'u9', nickname: '肉肉', avatar: '🍖', createdAt: '2026-05-06', status: 'normal', posts: 0 },
    { id: 'u10', nickname: '阿凉', avatar: '🧊', createdAt: '2026-05-19', status: 'normal', posts: 0 },
    { id: 'u11', nickname: '桃子', avatar: '🍑', createdAt: '2026-06-01', status: 'normal', posts: 1 },
    { id: 'u12', nickname: '七七', avatar: '🍀', createdAt: '2026-06-18', status: 'normal', posts: 0 }
  ],

  adminAccounts: [
    { username: 'admin', password: '123456', role: '超管', name: '平台超管' },
    { username: 'ops', password: '123456', role: '运营', name: '内容运营' }
  ],

  logs: [
    { id: 'l1', operator: '平台超管', role: '超管', time: '2026-12-05 09:12', type: '登录', target: '管理端', result: '成功' },
    { id: 'l2', operator: '内容运营', role: '运营', time: '2026-12-05 09:20', type: '新增', target: '店铺「暖粥小铺」', result: '成功' },
    { id: 'l3', operator: '内容运营', role: '运营', time: '2026-12-05 09:34', type: '审核通过', target: '教程「小米南瓜粥（电饭煲版）」', result: '成功' },
    { id: 'l4', operator: '平台超管', role: '超管', time: '2026-12-05 10:02', type: '封禁', target: '用户「老陈」', result: '成功' }
  ]
};
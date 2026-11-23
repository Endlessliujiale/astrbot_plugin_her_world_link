import * as THREE from "three";

/* 家具交互表。
   room 为房间 id；outside 表示在室外，anchor 用世界坐标。
   hotspot 是房间里那块透明的可点击范围；室外直接用现有模型的 label。 */

export const FURNITURE = {
  apartment_bed: {
    room: "apartment",
    label: "床",
    anchor: { x: -1.9, z: -0.7, yaw: 0, platform: 0.62 },
    hotspot: { x: -1.9, y: 0.45, z: -0.7, w: 2.3, h: 0.9, d: 3.0 },
    actions: {
      lie: { label: "躺下", pose: "lie", doing: "躺到床上休息", platform: 0.62 },
      sleep: { label: "睡觉", pose: "lie", doing: "钻进被窝睡着了", platform: 0.62, sleeping: true },
    },
  },
  apartment_sofa: {
    room: "apartment",
    label: "沙发",
    anchor: { x: 2.2, z: 2.25, yaw: Math.PI, platform: 0.42 },
    hotspot: { x: 2.2, y: 0.5, z: 2.55, w: 1.9, h: 1.0, d: 0.9 },
    actions: {
      sit: { label: "坐下", pose: "sit", doing: "窝在沙发里", platform: 0.42 },
    },
  },
  apartment_chair: {
    room: "apartment",
    label: "椅子",
    anchor: { x: 1.6, z: 1.0, yaw: Math.PI, platform: 0.5 },
    hotspot: { x: 1.6, y: 0.55, z: 1.0, w: 0.65, h: 1.0, d: 0.65 },
    actions: {
      sit: { label: "坐下", pose: "sit", doing: "坐在椅子上", platform: 0.5 },
    },
  },
  apartment_catbed: {
    room: "apartment",
    label: "猫窝",
    anchor: { x: -0.7, z: 1.7, yaw: 0, platform: 0.25 },
    hotspot: { x: -0.7, y: 0.25, z: 1.7, w: 0.95, h: 0.45, d: 0.95 },
    actions: {
      sit: { label: "窝进去", pose: "sit", doing: "缩进猫窝里", platform: 0.25 },
    },
  },
  apartment_rug: {
    room: "apartment",
    label: "小地毯",
    anchor: { x: 0.6, z: 0.9, yaw: 0, platform: 0.05 },
    hotspot: { x: 0.6, y: 0.12, z: 0.9, w: 2.0, h: 0.25, d: 2.0 },
    actions: {
      sit: { label: "坐下", pose: "sit", doing: "坐在地毯上", platform: 0.05 },
    },
  },
  apartment_mirror: {
    room: "apartment",
    label: "穿衣镜",
    anchor: { x: 2.8, z: 0.25, yaw: Math.PI / 2 },
    hotspot: { x: 3.25, y: 1.0, z: 0.25, w: 0.35, h: 1.8, d: 0.9 },
    actions: {
      use: { label: "照镜子", pose: "stand", doing: "对着镜子整理头发" },
    },
  },
  apartment_bookshelf: {
    room: "apartment",
    label: "书架",
    anchor: { x: 2.65, z: 1.4, yaw: Math.PI / 2 },
    hotspot: { x: 3.1, y: 1.0, z: 1.4, w: 0.6, h: 2.0, d: 1.8 },
    actions: {
      use: { label: "看看书", pose: "stand", doing: "在书架前翻书" },
    },
  },
  apartment_desk: {
    room: "apartment",
    label: "书桌",
    anchor: { x: 1.6, z: -1.2, yaw: Math.PI },
    hotspot: { x: 1.6, y: 0.55, z: -2.1, w: 2.0, h: 1.0, d: 0.8 },
    actions: {
      use: { label: "用书桌", pose: "stand", doing: "在书桌前敲键盘" },
    },
  },

  konbini_register: {
    room: "konbini",
    label: "收银台",
    anchor: { x: -3.9, z: 3.0, yaw: Math.PI },
    hotspot: { x: -3.9, y: 0.8, z: 2.0, w: 2.6, h: 1.4, d: 0.8 },
    actions: {
      use: { label: "结账", pose: "stand", doing: "在收银台前结账" },
    },
  },
  konbini_hotcase: {
    room: "konbini",
    label: "热食柜",
    anchor: { x: 2.4, z: 3.6, yaw: Math.PI },
    hotspot: { x: 2.4, y: 0.6, z: 2.9, w: 1.7, h: 1.2, d: 0.9 },
    actions: {
      use: { label: "看热食", pose: "stand", doing: "在热食柜前挑炸鸡" },
    },
  },
  konbini_icecream: {
    room: "konbini",
    label: "冰淇淋柜",
    anchor: { x: -3.0, z: 3.8, yaw: Math.PI },
    hotspot: { x: -3.0, y: 0.6, z: 3.2, w: 2.2, h: 1.2, d: 0.9 },
    actions: {
      use: { label: "看冰淇淋", pose: "stand", doing: "在冰淇淋柜前挑口味" },
    },
  },
  konbini_stool: {
    room: "konbini",
    label: "堂食吧台",
    anchor: { x: 4.15, z: -1.15, yaw: Math.PI / 2, platform: 0.62 },
    hotspot: { x: 4.15, y: 0.5, z: -1.15, w: 0.65, h: 0.9, d: 0.65 },
    actions: {
      sit: { label: "坐下", pose: "sit", doing: "坐在便利店吧台", platform: 0.62 },
    },
  },
  konbini_atm: {
    room: "konbini",
    label: "ATM",
    anchor: { x: 4.0, z: 1.9, yaw: Math.PI / 2 },
    hotspot: { x: 4.7, y: 1.0, z: 1.9, w: 0.9, h: 1.9, d: 0.65 },
    actions: {
      use: { label: "用ATM", pose: "stand", doing: "在ATM前操作" },
    },
  },

  cafe_window: {
    room: "cafe",
    label: "窗边座位",
    anchor: { x: -2.5, z: -0.8, yaw: -Math.PI / 2, platform: 0.5 },
    hotspot: { x: -2.5, y: 0.55, z: -0.8, w: 0.7, h: 1.0, d: 0.7 },
    actions: {
      sit: { label: "坐下", pose: "sit", doing: "坐在咖啡店窗边看河", platform: 0.5 },
    },
  },
  cafe_table: {
    room: "cafe",
    label: "咖啡桌",
    anchor: { x: 0.98, z: 0.2, yaw: Math.PI / 2, platform: 0.5 },
    hotspot: { x: 1.6, y: 0.5, z: 0.2, w: 1.0, h: 0.9, d: 1.0 },
    actions: {
      sit: { label: "坐下", pose: "sit", doing: "在咖啡桌旁坐下", platform: 0.5 },
    },
  },
  cafe_counter: {
    room: "cafe",
    label: "吧台",
    anchor: { x: -0.4, z: -1.15, yaw: Math.PI },
    hotspot: { x: 0, y: 0.65, z: -1.9, w: 4.6, h: 1.2, d: 0.8 },
    actions: {
      use: { label: "点单", pose: "stand", doing: "在吧台前点单" },
    },
  },
  cafe_cake: {
    room: "cafe",
    label: "蛋糕柜",
    anchor: { x: -2.1, z: 2.0, yaw: Math.PI },
    hotspot: { x: -2.1, y: 0.6, z: 1.3, w: 1.7, h: 1.1, d: 0.85 },
    actions: {
      use: { label: "看蛋糕", pose: "stand", doing: "在蛋糕柜前挑蛋糕" },
    },
  },

  bookstore_table: {
    room: "bookstore",
    label: "阅读桌",
    anchor: { x: -1.8, z: 2.15, yaw: Math.PI, platform: 0.5 },
    hotspot: { x: -1.8, y: 0.5, z: 1.4, w: 1.5, h: 0.9, d: 0.85 },
    actions: {
      sit: { label: "坐下", pose: "sit", doing: "在阅读桌旁看书", platform: 0.5 },
    },
  },
  bookstore_chair: {
    room: "bookstore",
    label: "阅读椅",
    anchor: { x: -2.7, z: 1.9, yaw: Math.PI / 2, platform: 0.5 },
    hotspot: { x: -2.7, y: 0.55, z: 1.9, w: 0.65, h: 1.0, d: 0.65 },
    actions: {
      sit: { label: "坐下", pose: "sit", doing: "坐在阅读椅上看书", platform: 0.5 },
    },
  },
  bookstore_shelf: {
    room: "bookstore",
    label: "书架",
    anchor: { x: 0, z: -1.8, yaw: Math.PI },
    hotspot: { x: 0, y: 1.2, z: -2.55, w: 4.6, h: 2.2, d: 0.6 },
    actions: {
      use: { label: "找书", pose: "stand", doing: "在书架前找书" },
    },
  },
  bookstore_counter: {
    room: "bookstore",
    label: "收银台",
    anchor: { x: 2.4, z: 3.0, yaw: Math.PI },
    hotspot: { x: 2.4, y: 0.8, z: 2.3, w: 1.4, h: 1.2, d: 0.65 },
    actions: {
      use: { label: "结账", pose: "stand", doing: "在收银台前结账" },
    },
  },

  bakery_counter: {
    room: "bakery",
    label: "面包柜台",
    anchor: { x: 1.7, z: 2.7, yaw: Math.PI },
    hotspot: { x: 1.7, y: 0.8, z: 1.9, w: 2.0, h: 1.2, d: 0.75 },
    actions: {
      use: { label: "挑面包", pose: "stand", doing: "在面包柜前挑面包" },
    },
  },
  bakery_display: {
    room: "bakery",
    label: "展示柜",
    anchor: { x: -0.2, z: 0.9, yaw: Math.PI },
    hotspot: { x: -0.2, y: 0.65, z: -0.4, w: 3.4, h: 1.2, d: 0.9 },
    actions: {
      use: { label: "看面包", pose: "stand", doing: "在展示柜前看刚出炉的面包" },
    },
  },
  bakery_oven: {
    room: "bakery",
    label: "烤箱",
    anchor: { x: 2.4, z: -1.2, yaw: Math.PI },
    hotspot: { x: 2.4, y: 1.0, z: -2.3, w: 1.5, h: 1.8, d: 0.9 },
    actions: {
      use: { label: "看烤箱", pose: "stand", doing: "在看烤箱里的面包" },
    },
  },

  flower_counter: {
    room: "flower",
    label: "花店柜台",
    anchor: { x: 1.3, z: 2.8, yaw: Math.PI },
    hotspot: { x: 1.3, y: 0.8, z: 2.1, w: 1.0, h: 1.2, d: 0.65 },
    actions: {
      use: { label: "看花", pose: "stand", doing: "在花店柜台前看花" },
    },
  },
  flower_buckets: {
    room: "flower",
    label: "花桶",
    anchor: { x: 0, z: 0.9, yaw: 0 },
    hotspot: { x: 0, y: 0.7, z: 0.35, w: 6.0, h: 1.4, d: 2.6 },
    actions: {
      use: { label: "闻花", pose: "stand", doing: "低头闻花" },
    },
  },
  flower_cooler: {
    room: "flower",
    label: "花束冷藏柜",
    anchor: { x: -2.5, z: 1.7, yaw: 0 },
    hotspot: { x: -2.5, y: 1.0, z: 2.5, w: 1.3, h: 2.0, d: 0.75 },
    actions: {
      use: { label: "挑花束", pose: "stand", doing: "在冷藏柜前挑花束" },
    },
  },

  pharmacy_counter: {
    room: "pharmacy",
    label: "药局柜台",
    anchor: { x: -1.7, z: 2.8, yaw: Math.PI },
    hotspot: { x: -1.7, y: 0.8, z: 1.9, w: 2.4, h: 1.2, d: 0.75 },
    actions: {
      use: { label: "等药", pose: "stand", doing: "在药局柜台前等药" },
    },
  },
  pharmacy_chair: {
    room: "pharmacy",
    label: "候诊椅",
    anchor: { x: 1.4, z: 2.6, yaw: Math.PI, platform: 0.5 },
    hotspot: { x: 1.4, y: 0.55, z: 2.6, w: 0.65, h: 1.0, d: 0.65 },
    actions: {
      sit: { label: "坐下", pose: "sit", doing: "坐在候诊椅上", platform: 0.5 },
    },
  },
  pharmacy_scale: {
    room: "pharmacy",
    label: "体重计",
    anchor: { x: 2.1, z: 2.5, yaw: Math.PI },
    hotspot: { x: 2.1, y: 0.4, z: 1.8, w: 0.75, h: 0.8, d: 0.75 },
    actions: {
      use: { label: "称体重", pose: "stand", doing: "站上体重计" },
    },
  },

  ramen_stool: {
    room: "ramen",
    label: "拉面吧台",
    anchor: { x: 0.5, z: 1.45, yaw: Math.PI, platform: 0.62 },
    hotspot: { x: 0.5, y: 0.55, z: 1.45, w: 0.65, h: 0.9, d: 0.65 },
    actions: {
      sit: { label: "坐下", pose: "sit", doing: "坐在拉面吧台", platform: 0.62 },
    },
  },
  ramen_ticket: {
    room: "ramen",
    label: "食券机",
    anchor: { x: -2.4, z: 2.6, yaw: Math.PI },
    hotspot: { x: -2.75, y: 0.8, z: 2.05, w: 0.7, h: 1.4, d: 0.6 },
    actions: {
      use: { label: "买食券", pose: "stand", doing: "在食券机前买券" },
    },
  },
  ramen_fridge: {
    room: "ramen",
    label: "啤酒柜",
    anchor: { x: 2.4, z: 2.6, yaw: Math.PI },
    hotspot: { x: 2.9, y: 1.0, z: 1.9, w: 0.95, h: 1.9, d: 0.75 },
    actions: {
      use: { label: "看饮料", pose: "stand", doing: "在啤酒柜前挑饮料" },
    },
  },

  post_counter: {
    room: "post",
    label: "邮局柜台",
    anchor: { x: 0, z: 1.2, yaw: Math.PI },
    hotspot: { x: 0, y: 0.8, z: 0.1, w: 5.0, h: 1.3, d: 0.85 },
    actions: {
      use: { label: "寄信", pose: "stand", doing: "在邮局柜台前寄信" },
    },
  },
  post_chair: {
    room: "post",
    label: "等候椅",
    anchor: { x: -2.2, z: 2.4, yaw: Math.PI, platform: 0.5 },
    hotspot: { x: -2.2, y: 0.55, z: 2.4, w: 0.65, h: 1.0, d: 0.65 },
    actions: {
      sit: { label: "坐下", pose: "sit", doing: "坐在邮局等候椅", platform: 0.5 },
    },
  },

  clinic_counter: {
    room: "clinic",
    label: "诊所柜台",
    anchor: { x: 1.3, z: 1.5, yaw: Math.PI },
    hotspot: { x: 1.3, y: 0.8, z: 0.6, w: 2.2, h: 1.2, d: 0.75 },
    actions: {
      use: { label: "挂号", pose: "stand", doing: "在诊所柜台前挂号" },
    },
  },
  clinic_chair: {
    room: "clinic",
    label: "候诊椅",
    anchor: { x: -2.4, z: 1.8, yaw: Math.PI, platform: 0.5 },
    hotspot: { x: -2.4, y: 0.55, z: 1.8, w: 0.65, h: 1.0, d: 0.65 },
    actions: {
      sit: { label: "坐下", pose: "sit", doing: "坐在候诊椅上", platform: 0.5 },
    },
  },
  clinic_bed: {
    room: "clinic",
    label: "诊查床",
    anchor: { x: -2.5, z: -0.2, yaw: 0, platform: 0.65 },
    hotspot: { x: -2.5, y: 0.5, z: -0.2, w: 0.95, h: 0.9, d: 2.0 },
    actions: {
      lie: { label: "躺下", pose: "lie", doing: "躺在诊查床上休息", platform: 0.65 },
    },
  },

  school_desk: {
    room: "school",
    label: "课桌",
    anchor: { x: 1.0, z: 1.35, yaw: Math.PI, platform: 0.5 },
    hotspot: { x: 1.0, y: 0.5, z: 1.35, w: 0.7, h: 0.9, d: 0.7 },
    actions: {
      sit: { label: "坐下", pose: "sit", doing: "在课桌前坐下", platform: 0.5 },
    },
  },
  school_teacher: {
    room: "school",
    label: "讲台",
    anchor: { x: -3.2, z: -2.25, yaw: 0 },
    hotspot: { x: -3.2, y: 0.55, z: -2.9, w: 1.8, h: 1.0, d: 0.75 },
    actions: {
      use: { label: "站上讲台", pose: "stand", doing: "站在讲台前" },
    },
  },

  station_bench: {
    room: "station",
    label: "候车长椅",
    anchor: { x: 0.6, z: 0.4, yaw: 0, platform: 0.5 },
    hotspot: { x: 0.6, y: 0.5, z: 0.4, w: 1.9, h: 0.9, d: 0.55 },
    actions: {
      sit: { label: "坐下", pose: "sit", doing: "坐在车站长椅上等车", platform: 0.5 },
    },
  },
  station_ticket: {
    room: "station",
    label: "售票机",
    anchor: { x: -2.2, z: -0.4, yaw: Math.PI / 2 },
    hotspot: { x: -3.1, y: 1.0, z: -0.4, w: 1.0, h: 1.8, d: 0.65 },
    actions: {
      use: { label: "买票", pose: "stand", doing: "在售票机前买票" },
    },
  },
  station_locker: {
    room: "station",
    label: "储物柜",
    anchor: { x: 3.0, z: -0.5, yaw: Math.PI / 2 },
    hotspot: { x: 3.55, y: 0.9, z: -0.5, w: 0.5, h: 1.8, d: 1.7 },
    actions: {
      use: { label: "用储物柜", pose: "stand", doing: "在储物柜前放东西" },
    },
  },

  library_table: {
    room: "library",
    label: "阅读桌",
    anchor: { x: -1.25, z: 2.75, yaw: Math.PI, platform: 0.5 },
    hotspot: { x: -1.8, y: 0.55, z: 1.9, w: 2.2, h: 0.95, d: 0.95 },
    actions: {
      sit: { label: "坐下", pose: "sit", doing: "在图书馆阅读桌旁看书", platform: 0.5 },
    },
  },
  library_shelf: {
    room: "library",
    label: "书架",
    anchor: { x: 0, z: -2.2, yaw: Math.PI },
    hotspot: { x: 0, y: 1.2, z: -3.0, w: 5.4, h: 2.4, d: 0.6 },
    actions: {
      use: { label: "找书", pose: "stand", doing: "在书架前找书" },
    },
  },

  park_swing: {
    outside: true,
    label: "秋千",
    anchor: { x: -24.18, z: 25.6, yaw: 0, platform: 0.9 },
    actions: {
      swing: { label: "荡秋千", pose: "sit", doing: "在秋千上慢慢荡着", platform: 0.9, swing: true },
    },
  },
  park_bench_1: {
    outside: true,
    label: "长椅",
    anchor: { x: -23.0, z: 23.0, yaw: 0.2, platform: 0.5 },
    actions: {
      sit: { label: "坐下", pose: "sit", doing: "坐在公园长椅上", platform: 0.5 },
    },
  },
  park_bench_2: {
    outside: true,
    label: "长椅",
    anchor: { x: -15.6, z: 23.0, yaw: -0.1, platform: 0.5 },
    actions: {
      sit: { label: "坐下", pose: "sit", doing: "坐在公园长椅上", platform: 0.5 },
    },
  },
  park_sandbox: {
    outside: true,
    label: "沙坑",
    anchor: { x: -20.6, z: 26.4, yaw: 0, platform: 0.2 },
    actions: {
      sit: { label: "坐下", pose: "sit", doing: "坐在沙坑边玩沙子", platform: 0.2 },
    },
  },
  park_slide: {
    outside: true,
    label: "滑梯",
    anchor: { x: -16.6, z: 26.8, yaw: 0 },
    actions: {
      use: { label: "看看滑梯", pose: "stand", doing: "在心里估量滑梯的高度" },
    },
  },
  street_vending_1: {
    outside: true,
    label: "自动贩卖机",
    anchor: { x: -12.4, z: 3.7, yaw: 0 },
    actions: {
      use: { label: "买饮料", pose: "stand", doing: "在自动贩卖机前买饮料" },
    },
  },
  street_vending_2: {
    outside: true,
    label: "自动贩卖机",
    anchor: { x: 12.6, z: -1.6, yaw: Math.PI },
    actions: {
      use: { label: "买饮料", pose: "stand", doing: "在自动贩卖机前买饮料" },
    },
  },
  street_bus: {
    outside: true,
    label: "巴士站",
    anchor: { x: 7.7, z: -1.65, yaw: 0, platform: 0.5 },
    actions: {
      sit: { label: "坐下等车", pose: "sit", doing: "坐在巴士站等车", platform: 0.5 },
    },
  },
  street_phone: {
    outside: true,
    label: "电话亭",
    anchor: { x: 1.0, z: 5.7, yaw: Math.PI },
    actions: {
      use: { label: "打电话", pose: "stand", doing: "在电话亭里打电话" },
    },
  },
  street_mailbox: {
    outside: true,
    label: "邮筒",
    anchor: { x: -16.2, z: 4.3, yaw: 0 },
    actions: {
      use: { label: "寄信", pose: "stand", doing: "往邮筒里投信" },
    },
  },
};

export function furnitureActionLabel(id, pose, sleeping) {
  const def = FURNITURE[id];
  if (!def) return "";
  if (id === "apartment_bed") {
    if (sleeping) return "叫醒";
    if (pose === "lie") return "睡觉";
  }
  const first = def.actions[Object.keys(def.actions)[0]];
  return first ? first.label : "使用";
}

export function addRoomFurniture(group, roomId) {
  for (const [id, def] of Object.entries(FURNITURE)) {
    if (def.room !== roomId || !def.hotspot) continue;
    const spot = def.hotspot;
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(spot.w, spot.h, spot.d),
      new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    mesh.position.set(spot.x, spot.y, spot.z);
    mesh.userData.label = def.label;
    mesh.userData.kind = "furniture";
    mesh.userData.furnitureId = id;
    mesh.userData.actionLabel = Object.values(def.actions)
      .map((action) => action.label)
      .join("/");
    group.add(mesh);
  }
}

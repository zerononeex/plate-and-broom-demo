/* Slice 0 touch test. In-memory fake plan only. No network, no storage. */
(function () {
  "use strict";

  var HOLD_MS = 750;
  var SLOP = 10;
  var DRAG_SIDE = 16;
  var TAP_SLOP = 12;
  var TRAY_MIN = 160;
  var TODAY = "2026-12-09";
  var LONG_MEAL = "Mushroom barley soup with crusty bread a green salad and a wedge of sharp cheddar";

  var DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var DOW_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var MON_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var SNACK_AFTER = ["before-breakfast", "after-breakfast", "after-lunch", "after-dinner"];
  var SNACK_AFTER_LAB = {
    "before-breakfast": "Before breakfast",
    "after-breakfast": "After breakfast",
    "after-lunch": "After lunch",
    "after-dinner": "After dinner"
  };
  var SLOT_LAB = { breakfast: "Breakfast", lunch: "Lunch", dinner: "Dinner" };
  var SLOT_MARK = { breakfast: "B", lunch: "L", dinner: "D" };

  var ICON = {
    grip: '<svg class="ico" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="9" cy="6" r="1.1"/><circle cx="15" cy="6" r="1.1"/><circle cx="9" cy="12" r="1.1"/><circle cx="15" cy="12" r="1.1"/><circle cx="9" cy="18" r="1.1"/><circle cx="15" cy="18" r="1.1"/></svg>',
    chevron: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 6.5 15 12l-5.5 5.5"/></svg>',
    broom: '<svg class="ico" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.5v8.5"/><rect x="8.8" y="11" width="6.4" height="2.5" rx="1.25"/><path d="M9.2 13.5C8.4 15.4 7.6 17 7.2 18.4 6.7 20.1 7.6 21 9.6 21h4.8c2 0 2.9-.9 2.4-2.6-.4-1.4-1.2-3-2-4.9z"/></svg>',
    plus: '<svg class="ico" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    close: '<svg class="ico" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    undo: '<svg class="ico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>'
  };

  var MEAL_NAMES = [
    "Egg fried rice", "Congee", "Pasta bake", LONG_MEAL, "Oatmeal and fruit",
    "Pancakes", "Lentil soup", "Veggie tacos", "Salmon rice bowls", "Turkey wraps"
  ];
  var CHORE_NAMES = [
    "Laundry", "Vacuum", "Water plants", "Mop kitchen", "Sweep the porch",
    "Wipe counters", "Take the bins out", "Fold towels", "Water herbs",     "Empty the dishwasher"
  ];
  var MEALS = MEAL_NAMES;
  var CHORES = CHORE_NAMES;

  var plan = {};
  var state = {
    view: "month",
    tray: "meal",
    pointerId: null,
    originX: 0,
    originY: 0,
    moved: 0,
    pressDate: null,
    item: null,
    dragging: false,
    holdKey: null,
    holdRect: null,
    holdTimer: 0,
    popupMode: null,
    popupDate: null,
    just: null,
    highlightTimer: 0,
    snacks: [
      { id: "snack1", enabled: false, name: "Snack", after: "after-breakfast" },
      { id: "snack2", enabled: false, name: "Snack 2", after: "after-lunch" }
    ],
    toggles: { multi: false, repeat: false, profiles: false, checks: false, times: false, followWeek: true },
    slotTimes: { breakfast: "08:00", lunch: "12:00", dinner: "18:00", snack1: "10:00", snack2: "15:00" },
    profiles: [
      { id: "alex", name: "Alex" },
      { id: "sam", name: "Sam" }
    ],
    storeMap: {},
    groceryDone: {},
    storeOpen: {
      "Costco": true,
      "Real Canadian Superstore": true,
      "T&T Supermarket": true,
      "Unassigned": true
    },
    weekAnchor: TODAY,
    swallowClick: false,
    undoFromPointer: 0,
    closeFromPointer: 0,
    listScroll: 0,
    selected: null,
    pending: null,
    history: [],
    histCursor: 0,
    trayPx: 180,
    resizing: false,
    originTray: 220,
    trayLock: false,
    pressSlot: null,
    panel: "plan",
    shownWeek: null,
    groceryCursor: null,
    azSort: false,
    query: "",
    libQuery: "",
    searchOpen: false,
    monthTitle: null,
    armedDelete: null,
    openSwipe: null,
    screen: "general",
    showUndo: false,
    theme: "oat",
    detailId: null,
    rangeStart: null,
    rangeEnd: null,
    purchase: {},
    groceryEdit: {}
  };

  var app = document.getElementById("app");
  var titleEl = document.getElementById("title");
  var monthView = document.getElementById("month-view");
  var weekView = document.getElementById("week-view");
  var monthGrid = document.getElementById("month-grid");
  var weekList = document.getElementById("week-list");
  var strip = document.getElementById("strip");
  var trayCards = document.getElementById("tray-cards");
  var hint = document.getElementById("hint");
  var overlay = document.getElementById("overlay");
  var popTitle = document.getElementById("pop-title");
  var popSub = document.getElementById("pop-sub");
  var popBody = document.getElementById("pop-body");
  var popClose = document.getElementById("pop-close");
  var undoBtn = document.getElementById("undo-btn");
  var ghost = document.getElementById("ghost");
  var calendar = new window.FakeCalendarAdapter();
  var idSeq = 1;
  var STORES = ["Costco", "Real Canadian Superstore", "T&T Supermarket"];
  var THEME_KEYS = { oat: 1, sage: 1, harbour: 1, blueberry: 1, raspberry: 1, cedar: 1 };
  var touchBlocked = false;
  var library = { meals: [], chores: [] };
  window.plateBroom = {
    calendar: calendar,
    library: library,
    repeatDates: repeatDates,
    mergeGrocery: mergeGrocery,
    groceryModel: groceryModel,
    purchaseLines: purchaseLines,
    linkCheck: linkCheck,
    showScreen: showScreen,
    sundayOf: sundayOf
  };
  var hovercard = document.getElementById("hovercard");
  var viewMonthBtn = document.getElementById("view-month");
  var viewWeekBtn = document.getElementById("view-week");
  var trayMealsBtn = document.getElementById("tray-meals");
  var trayChoresBtn = document.getElementById("tray-chores");

  function emptyDay() {
    return { breakfast: null, lunch: null, dinner: null, snack1: null, snack2: null, chores: [] };
  }

  function snackById(id) {
    for (var i = 0; i < state.snacks.length; i++) {
      if (state.snacks[i].id === id) return state.snacks[i];
    }
    return null;
  }

  function snackName(sn) {
    var text = String(sn.name || "").replace(/^\s+|\s+$/g, "");
    if (text) return text;
    return sn.id === "snack1" ? "Snack" : "Snack 2";
  }

  function slotLabel(id) {
    if (SLOT_LAB[id]) return SLOT_LAB[id];
    var sn = snackById(id);
    return sn ? snackName(sn) : id;
  }

  function orderedSlots(enabledOnly) {
    var buckets = {
      "before-breakfast": [],
      "breakfast": ["breakfast"],
      "after-breakfast": [],
      "lunch": ["lunch"],
      "after-lunch": [],
      "dinner": ["dinner"],
      "after-dinner": []
    };
    state.snacks.forEach(function (sn) {
      if (enabledOnly && !sn.enabled) return;
      var key = buckets[sn.after] ? sn.after : "after-lunch";
      buckets[key].push(sn.id);
    });
    return buckets["before-breakfast"]
      .concat(buckets.breakfast)
      .concat(buckets["after-breakfast"])
      .concat(buckets.lunch)
      .concat(buckets["after-lunch"])
      .concat(buckets.dinner)
      .concat(buckets["after-dinner"]);
  }

  function enabledSlots() {
    return orderedSlots(true);
  }

  function slotMarks() {
    var marks = {};
    var seen = {};
    enabledSlots().forEach(function (id) {
      var base = SLOT_MARK[id];
      if (!base) {
        var sn = snackById(id);
        base = (sn ? snackName(sn) : "S").slice(0, 1).toUpperCase() || "S";
      }
      var mark = base;
      if (seen[mark]) {
        var n = 2;
        while (seen[base + n]) n += 1;
        mark = base + n;
      }
      seen[mark] = true;
      marks[id] = mark;
    });
    return marks;
  }

  function nextId(prefix) {
    idSeq += 1;
    return prefix + idSeq;
  }

  function ing(name, qty, unit, store) {
    return { name: name, qty: qty, unit: unit, store: store };
  }

  function buildLibrary() {
    var meals = [
      ["m-rice", "Egg fried rice", [ing("rice", 200, "g", "T&T Supermarket"), ing("egg", 2, "", "Real Canadian Superstore")]],
      ["m-congee", "Congee", [ing("rice", 150, "g", "T&T Supermarket"), ing("ginger", 10, "g", "T&T Supermarket")]],
      ["m-pasta", "Pasta bake", [ing("pasta", 300, "g", "Real Canadian Superstore"), ing("cheese", 100, "g", "Costco")]],
      ["m-long", LONG_MEAL, [ing("barley", 150, "g", "Real Canadian Superstore"), ing("mushroom", 100, "g", "T&T Supermarket")]],
      ["m-oat", "Oatmeal and fruit", [ing("oats", 60, "g", "Costco"), ing("apple", 1, "", "T&T Supermarket")]],
      ["m-pan", "Pancakes", [ing("flour", 80, "g", "Costco"), ing("egg", 2, "", "Real Canadian Superstore")]],
      ["m-lentil", "Lentil soup", [ing("lentils", 200, "g", "Real Canadian Superstore"), ing("onion", 1, "", "Real Canadian Superstore")]],
      ["m-taco", "Veggie tacos", [ing("tortilla", 6, "", "Real Canadian Superstore"), ing("pepper", 1, "", "T&T Supermarket")]],
      ["m-salmon", "Salmon rice bowls", [ing("salmon", 300, "g", "Costco"), ing("rice", 180, "g", "T&T Supermarket")]],
      ["m-wrap", "Turkey wraps", [ing("turkey", 200, "g", "Costco"), ing("tortilla", 4, "", "Real Canadian Superstore")]],
      ["m-beef", "Beef & broccoli", [ing("beef", 300, "g", "Costco"), ing("broccoli", 200, "g", "T&T Supermarket")]],
      ["m-chicken", "Sheet-pan chicken", [ing("chicken", 500, "g", "Costco"), ing("potato", 2, "", "Real Canadian Superstore")]],
      ["m-oat2", "Oatmeal & fruit", [ing("oats", 60, "g", "Costco"), ing("apple", 1, "", "T&T Supermarket")]]
    ];
    var descriptions = {
      "m-rice": "Rice fried with egg, for a quick dinner.",
      "m-congee": "Rice porridge with a little ginger.",
      "m-lentil": "A pot of lentils and onion."
    };
    library.meals = meals.map(function (row, index) {
      return {
        id: row[0],
        name: row[1],
        ingredients: row[2],
        defaultProfile: null,
        tray: index < 10,
        description: descriptions[row[0]] || "",
        link: "",
        favorite: false
      };
    });
    library.chores = CHORE_NAMES.concat(["Clean bathrooms", "Recycling out", "Change sheets"]).map(function (name, i) {
      return {
        id: "ch-" + i,
        name: name,
        defaultProfile: null,
        description: i === 0 ? "Wash, dry, and fold the household laundry." : "",
        favorite: false
      };
    });
  }

  function libraryMealByName(name) {
    for (var i = 0; i < library.meals.length; i++) {
      if (library.meals[i].name === name) return library.meals[i];
    }
    return null;
  }

  function libraryChoreByName(name) {
    for (var i = 0; i < library.chores.length; i++) {
      if (library.chores[i].name === name) return library.chores[i];
    }
    return null;
  }

  function copyMeal(m) {
    if (typeof m === "string") {
      var lib = libraryMealByName(m);
      return { name: m, mealId: lib ? lib.id : null, profileId: null };
    }
    return { name: m.name, mealId: m.mealId || null, profileId: m.profileId || null };
  }

  function mealArray(value) {
    if (!value) return null;
    var list = typeof value === "string" ? [value] : value;
    if (!list.length) return null;
    return list.map(copyMeal);
  }

  function slotIsOn(slot) {
    if (SLOT_LAB[slot]) return true;
    var sn = snackById(slot);
    return !!(sn && sn.enabled);
  }

  function visibleMeals(day, slot) {
    if (!slotIsOn(slot)) return [];
    var list = day && day[slot] ? day[slot] : [];
    if (!state.toggles.multi) return list.slice(0, 1);
    return list.slice();
  }

  function profileById(id) {
    for (var i = 0; i < state.profiles.length; i++) {
      if (state.profiles[i].id === id) return state.profiles[i];
    }
    return null;
  }

  function initials(profileId) {
    if (!state.toggles.profiles || !profileId) return "";
    var profile = profileById(profileId);
    if (!profile || !profile.name) return "";
    var parts = String(profile.name).replace(/^\s+|\s+$/g, "").split(/\s+/);
    var out = "";
    for (var i = 0; i < parts.length; i++) {
      if (parts[i]) out += parts[i].slice(0, 1).toUpperCase();
    }
    return out;
  }

  function mealLabel(day, slot) {
    return visibleMeals(day, slot).map(function (meal) {
      var mark = initials(meal.profileId);
      var time = state.toggles.times ? " · " + slotTime(slot) : "";
      return meal.name + (mark ? " " + mark : "") + time;
    }).join(", ");
  }

  function slotTime(slot) {
    if (state.slotTimes[slot]) return state.slotTimes[slot];
    if (slot === "breakfast") return "08:00";
    if (slot === "lunch") return "12:00";
    if (slot === "dinner") return "18:00";
    if (slot === "snack1") return "10:00";
    return "15:00";
  }

  function copyChore(c, iso) {
    if (typeof c === "string") {
      return { id: nextId("c"), name: c, repeat: null, profileId: null, done: false, origin: iso || null };
    }
    return {
      id: c.id,
      name: c.name,
      repeat: c.repeat || null,
      profileId: c.profileId || null,
      done: !!c.done,
      doneByDate: c.doneByDate ? Object.assign({}, c.doneByDate) : {},
      origin: c.origin || iso || null
    };
  }

  function repeatDates(rule, originISO, startISO, endISO) {
    var out = [];
    if (!originISO) return out;
    var origin = parseISO(originISO);
    var start = parseISO(startISO);
    var end = parseISO(endISO);
    if (origin > end || end < start) return out;
    if (!rule) {
      if (origin >= start && origin <= end) out.push(originISO);
      return out;
    }
    if (rule === "daily") {
      for (var day = new Date(origin.getTime()); day <= end; day = addDays(day, 1)) {
        if (day >= start) out.push(isoOf(day));
      }
      return out;
    }
    if (rule === "weekly") {
      var weekday = origin.getDay();
      for (var cursor = new Date(start.getTime()); cursor <= end; cursor = addDays(cursor, 1)) {
        if (cursor.getDay() === weekday && cursor >= origin) out.push(isoOf(cursor));
      }
      return out;
    }
    if (rule === "monthly") {
      var dom = origin.getDate();
      var y = origin.getFullYear();
      var m = origin.getMonth();
      while (new Date(y, m, 1) <= end) {
        var dim = new Date(y, m + 1, 0).getDate();
        if (dom <= dim) {
          var when = new Date(y, m, dom);
          if (when >= origin && when >= start && when <= end) out.push(isoOf(when));
        }
        m += 1;
        if (m > 11) { m = 0; y += 1; }
      }
    }
    return out;
  }

  function choresOn(iso) {
    var direct = (getDay(iso).chores || []).slice();
    if (!state.toggles.repeat) return direct;
    var extra = [];
    Object.keys(plan).forEach(function (originISO) {
      if (originISO === iso) return;
      (plan[originISO].chores || []).forEach(function (chore) {
        if (!chore || !chore.repeat || chore.origin !== originISO) return;
        if (repeatDates(chore.repeat, chore.origin, iso, iso).length) {
          extra.push({
            id: chore.id,
            name: chore.name,
            repeat: chore.repeat,
            profileId: chore.profileId,
            done: !!(chore.doneByDate && chore.doneByDate[iso]),
            doneByDate: chore.doneByDate || {},
            origin: chore.origin,
            generated: true
          });
        }
      });
    });
    return direct.concat(extra);
  }

  function choreNames(iso) {
    return choresOn(iso).map(function (chore) {
      var mark = initials(chore.profileId);
      return chore.name + (mark ? " " + mark : "");
    });
  }

  function normalizePlan() {
    Object.keys(plan).forEach(function (iso) {
      var day = plan[iso];
      ["breakfast", "lunch", "dinner", "snack1", "snack2"].forEach(function (slot) {
        day[slot] = mealArray(day[slot]);
      });
      day.chores = (day.chores || []).map(function (chore) { return copyChore(chore, iso); });
    });
  }

  function ingredientKey(name) {
    return String(name || "").replace(/^\s+|\s+$/g, "").toLowerCase();
  }

  function storeFor(ingredient) {
    var key = ingredientKey(ingredient.name);
    if (state.storeMap[key]) return state.storeMap[key];
    return ingredient.store || "Unassigned";
  }

  function formatQty(n) {
    var rounded = Math.round((Number(n) || 0) * 100) / 100;
    return rounded.toFixed(2).replace(/\.00$/, "").replace(/(\.\d)0$/, "$1");
  }

  var PLURAL = { onion: "onions", egg: "eggs", apple: "apples", pepper: "peppers", potato: "potatoes", knob: "knobs" };
  var PURCHASE_SEED = [
    ["rice", "bag (1 kg)", { g: 1000 }, 4.99, 5.49, 12.99],
    ["egg", "egg", { "": 1 }, 0.45, 0.50, 0.35],
    ["ginger", "knob", { g: 50 }, null, 0.99, null],
    ["pasta", "box (500 g)", { g: 500 }, 2.49, 2.79, 3.99],
    ["cheese", "block (200 g)", { g: 200 }, 4.49, 4.99, 6.99],
    ["barley", "bag (500 g)", { g: 500 }, 3.49, 3.99, 5.99],
    ["mushroom", "pack (200 g)", { g: 200 }, 2.99, 3.29, null],
    ["oats", "bag (1 kg)", { g: 1000 }, 4.49, 4.99, 7.99],
    ["apple", "apple", { "": 1 }, 0.79, 0.89, null],
    ["flour", "bag (1 kg)", { g: 1000 }, 3.49, 3.99, 6.99],
    ["lentils", "bag (500 g)", { g: 500 }, 2.99, 3.29, 5.49],
    ["onion", "onion", { g: 150, "": 1 }, 0.99, 0.89, null],
    ["tortilla", "pack (10)", { "": 10 }, 3.99, 4.49, 6.99],
    ["pepper", "pepper", { "": 1 }, 1.49, 1.29, null],
    ["salmon", "pack (500 g)", { g: 500 }, 12.99, 13.99, 14.99],
    ["turkey", "pack (500 g)", { g: 500 }, 8.99, 9.49, 10.99],
    ["beef", "pack (500 g)", { g: 500 }, 9.99, 10.49, 11.99],
    ["broccoli", "bunch", { g: 250 }, 2.49, 2.79, null],
    ["chicken", "pack (500 g)", { g: 500 }, 8.49, 8.99, 9.99],
    ["potato", "potato", { "": 1 }, 0.69, 0.79, null]
  ];

  function loadPurchase() {
    state.purchase = {};
    PURCHASE_SEED.forEach(function (row) {
      var conv = {};
      Object.keys(row[2]).forEach(function (key) { conv[key] = row[2][key]; });
      state.purchase[row[0]] = {
        unit: row[1],
        conversions: conv,
        estimates: {
          "Real Canadian Superstore": row[3],
          "T&T Supermarket": row[4],
          "Costco": row[5]
        }
      };
    });
  }

  function ensureRule(key) {
    if (!state.purchase[key]) {
      state.purchase[key] = {
        unit: "",
        conversions: {},
        estimates: {
          "Real Canadian Superstore": null,
          "T&T Supermarket": null,
          "Costco": null
        }
      };
    }
    return state.purchase[key];
  }

  function normUnit(unit) {
    var text = String(unit == null ? "" : unit).replace(/^\s+|\s+$/g, "").toLowerCase();
    if (text === "each") return "";
    return text;
  }

  function groceryBuckets(rows) {
    var buckets = [];
    rows.forEach(function (row) {
      var clean = String(row.name || "").replace(/^\s+|\s+$/g, "");
      var key = ingredientKey(clean);
      var found = null;
      for (var i = 0; i < buckets.length; i++) {
        if (buckets[i].key === key) { found = buckets[i]; break; }
      }
      if (!found) {
        found = { key: key, name: clean, units: {}, order: [], store: row.store || "Unassigned" };
        buckets.push(found);
      }
      var rawUnit = row.unit == null ? "" : String(row.unit);
      var unit = normUnit(rawUnit) === "" ? "" : rawUnit;
      if (!Object.prototype.hasOwnProperty.call(found.units, unit)) {
        found.units[unit] = 0;
        found.order.push(unit);
      }
      found.units[unit] += Number(row.qty) || 0;
      if (row.store) found.store = row.store;
    });
    return buckets;
  }

  function recipeText(bucket) {
    return bucket.order.map(function (unit) {
      var qty = formatQty(bucket.units[unit]);
      return unit ? qty + " " + unit : qty;
    }).join(" + ");
  }

  function pluralHead(head) {
    if (PLURAL[head]) return PLURAL[head];
    if (head.length <= 2 || /s$/.test(head)) return head;
    if (/(?:x|ch|sh)$/.test(head)) return head + "es";
    return head + "s";
  }

  function purchaseLabel(qty, unit) {
    var name = unit || "";
    if (Number(qty) !== 1 && name) {
      var cut = name.indexOf(" (");
      var head = cut >= 0 ? name.slice(0, cut) : name;
      var tail = cut >= 0 ? name.slice(cut) : "";
      name = pluralHead(head) + tail;
    }
    var q = formatQty(qty);
    return name ? q + " " + name : q;
  }

  function conversionAmount(rule, unit) {
    if (!rule || !rule.conversions) return null;
    var key = normUnit(unit);
    if (!Object.prototype.hasOwnProperty.call(rule.conversions, key)) return null;
    var amount = Number(rule.conversions[key]);
    if (!amount || amount <= 0) return null;
    return amount;
  }

  function ruleHasConversion(rule) {
    if (!rule || !rule.conversions) return false;
    var keys = Object.keys(rule.conversions);
    for (var i = 0; i < keys.length; i++) {
      if (Number(rule.conversions[keys[i]]) > 0) return true;
    }
    return false;
  }

  function purchaseBucket(bucket) {
    var text = recipeText(bucket);
    var rule = state.purchase[bucket.key];
    var base = {
      name: bucket.name,
      key: bucket.key,
      store: bucket.store,
      recipeText: text,
      cue: "",
      purchaseQty: null,
      purchaseUnit: rule && rule.unit ? rule.unit : ""
    };
    if (!rule || !ruleHasConversion(rule)) {
      if (bucket.order.length === 1) {
        var only = bucket.order[0];
        var raw = bucket.units[only];
        var qty = raw > 0 ? Math.max(1, Math.ceil(raw / 1)) : 0;
        base.purchaseQty = qty;
        base.purchaseUnit = only || "each";
        base.qtyText = purchaseLabel(qty, only);
        return base;
      }
      base.qtyText = text;
      base.cue = "Set a purchase unit";
      return base;
    }
    var purchaseQty = 0;
    var missing = [];
    bucket.order.forEach(function (unit) {
      var raw = bucket.units[unit];
      if (!(raw > 0)) return;
      var amount = conversionAmount(rule, unit);
      if (amount == null) {
        missing.push(unit ? formatQty(raw) + " " + unit : formatQty(raw));
        return;
      }
      purchaseQty += Math.max(1, Math.ceil(raw / amount));
    });
    if (missing.length && purchaseQty === 0) {
      base.qtyText = text;
      base.cue = "Set a purchase unit";
      return base;
    }
    base.purchaseQty = purchaseQty;
    base.purchaseUnit = rule.unit;
    base.qtyText = purchaseLabel(purchaseQty, rule.unit);
    if (missing.length) base.cue = "Set a purchase unit";
    return base;
  }

  function mergeGrocery(rows) {
    return groceryBuckets(rows).map(function (bucket) {
      return { name: bucket.name, key: bucket.key, qtyText: recipeText(bucket), store: bucket.store };
    });
  }

  function purchaseLines(rows) {
    return groceryBuckets(rows).map(purchaseBucket);
  }

  function estimateValue(key, store) {
    var rule = state.purchase[key];
    if (!rule || !rule.estimates || !Object.prototype.hasOwnProperty.call(rule.estimates, store)) return null;
    var value = rule.estimates[store];
    if (value == null || value === "") return null;
    var number = Number(value);
    if (isNaN(number)) return null;
    return number;
  }

  function lineCost(line) {
    if (line.purchaseQty == null) return null;
    var estimate = estimateValue(line.key, line.store);
    if (estimate == null) return null;
    return Math.round(estimate * 100) * line.purchaseQty / 100;
  }

  function money(n) {
    return "$" + Number(n).toFixed(2);
  }

  function linkCheck(value) {
    var text = String(value == null ? "" : value).replace(/^\s+|\s+$/g, "");
    if (!text) return { empty: true, ok: false, href: "" };
    if (!/^https?:\/\//i.test(text)) return { empty: false, ok: false, href: "" };
    if (/\s/.test(text)) return { empty: false, ok: false, href: "" };
    var parsed;
    try { parsed = new URL(text); } catch (err) { return { empty: false, ok: false, href: "" }; }
    var protocol = String(parsed.protocol || "").toLowerCase();
    if (protocol !== "http:" && protocol !== "https:") return { empty: false, ok: false, href: "" };
    if (!parsed.host) return { empty: false, ok: false, href: "" };
    return { empty: false, ok: true, href: text };
  }

  function sundayOf(iso) {
    var date = parseISO(iso);
    return isoOf(addDays(date, -date.getDay()));
  }

  function weekListUsable() {
    var plan = document.getElementById("plan");
    return !weekView.hidden && plan && !plan.hidden && weekList.clientHeight > 40;
  }

  function calendarWeekSunday() {
    if (state.view === "week" && weekListUsable()) return sundayOf(firstFullyVisible());
    if (state.shownWeek) return state.shownWeek;
    return sundayOf(TODAY);
  }

  function groceryWeekSunday() {
    if (state.toggles.followWeek) return calendarWeekSunday();
    if (!state.groceryCursor) state.groceryCursor = calendarWeekSunday();
    return state.groceryCursor;
  }

  function groceryStart() {
    return groceryWeekSunday();
  }

  function ensureRange(iso) {
    var start = parseISO(state.rangeStart);
    var end = parseISO(state.rangeEnd);
    var day = parseISO(iso);
    var changed = false;
    while (day < start) { start = addDays(start, -7); changed = true; }
    while (day > end) { end = addDays(end, 7); changed = true; }
    if (!changed) return;
    state.rangeStart = isoOf(start);
    state.rangeEnd = isoOf(end);
    renderWeek();
    syncAll();
  }

  function stepGrocery(dir) {
    var next = isoOf(addDays(parseISO(groceryWeekSunday()), dir * 7));
    if (state.toggles.followWeek) {
      state.shownWeek = next;
      ensureRange(next);
      if (state.view === "week") {
        scrollWeekTo(next);
        updateStripFromScroll();
      }
    } else {
      state.groceryCursor = next;
    }
    renderGroceries();
  }

  function groceryModel(startISO) {
    var rows = [];
    for (var i = 0; i < 7; i++) {
      var iso = isoOf(addDays(parseISO(startISO), i));
      var day = getDay(iso);
      enabledSlots().forEach(function (slot) {
        visibleMeals(day, slot).forEach(function (meal) {
          var lib = null;
          if (meal.mealId) {
            for (var n = 0; n < library.meals.length; n++) {
              if (library.meals[n].id === meal.mealId) lib = library.meals[n];
            }
          }
          if (!lib) lib = libraryMealByName(meal.name);
          if (!lib) {
            rows.push({
              name: (meal.name || "Meal") + " (recipe missing)",
              qty: 1,
              unit: "",
              store: "Unassigned"
            });
            return;
          }
          lib.ingredients.forEach(function (item) {
            rows.push({
              name: item.name,
              qty: item.qty,
              unit: item.unit,
              store: storeFor(item)
            });
          });
        });
      });
    }
    var lines = purchaseLines(rows);
    var groups = [];
    STORES.concat(["Unassigned"]).forEach(function (store) {
      var items = lines.filter(function (line) { return line.store === store; });
      if (items.length) groups.push({ store: store, items: items });
    });
    return { start: startISO, end: isoOf(addDays(parseISO(startISO), 6)), groups: groups, lines: lines };
  }

  function weekTitle(startISO) {
    var start = parseISO(startISO);
    var end = addDays(start, 6);
    var left = MON_SHORT[start.getMonth()] + " " + start.getDate();
    var right = start.getMonth() === end.getMonth()
      ? String(end.getDate())
      : MON_SHORT[end.getMonth()] + " " + end.getDate();
    return left + " – " + right;
  }

  function getDay(iso) {
    return plan[iso] || emptyDay();
  }

  function ensure(iso) {
    if (!plan[iso]) plan[iso] = emptyDay();
    return plan[iso];
  }

  function cloneDay(iso) {
    return cloneDayFrom(getDay(iso));
  }

  function pad(n) { return n < 10 ? "0" + n : String(n); }

  function isoOf(date) {
    return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate());
  }

  function parseISO(iso) {
    var p = iso.split("-");
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }

  function addDays(date, n) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);
  }

  function heading(iso) {
    var dt = parseISO(iso);
    return DOW_LONG[dt.getDay()] + " " + dt.getDate() + " " + MON[dt.getMonth()];
  }

  function shortStamp(iso) {
    var dt = parseISO(iso);
    return DOW[dt.getDay()] + " " + dt.getDate();
  }

  function seed(iso, breakfast, lunch, dinner, chores) {
    plan[iso] = {
      breakfast: breakfast,
      lunch: lunch,
      dinner: dinner,
      snack1: null,
      snack2: null,
      chores: chores ? chores.slice() : []
    };
  }

  function loadSeed() {
    seed("2026-12-01", null, null, "Salmon rice bowls", []);
    seed("2026-12-02", null, null, "Lentil soup", ["Vacuum"]);
    seed("2026-12-03", null, null, "Beef & broccoli", []);
    seed("2026-12-04", null, null, "Pasta bake", ["Clean bathrooms"]);
    seed("2026-12-05", "Pancakes", null, "Veggie tacos", ["Laundry"]);
    seed("2026-12-06", "Pancakes", null, "Sheet-pan chicken", ["Laundry"]);
    seed("2026-12-07", "Oatmeal & fruit", "Turkey wraps", "Veggie tacos", ["Recycling out"]);
    seed("2026-12-08", "Congee", null, "Salmon rice bowls", []);
    seed("2026-12-09", "Oatmeal & fruit", "Lentil soup", "Egg fried rice", ["Vacuum"]);
    seed("2026-12-10", null, "Turkey wraps", LONG_MEAL, []);
    seed("2026-12-11", "Oatmeal & fruit", null, "Pasta bake", ["Clean bathrooms"]);
    seed("2026-12-12", "Pancakes", "Egg fried rice", null, ["Change sheets", "Water plants"]);
    seed("2026-12-13", null, null, "Sheet-pan chicken", ["Laundry"]);
    seed("2026-12-14", null, null, "Egg fried rice", ["Recycling out"]);
    seed("2026-12-15", "Congee", null, "Congee", []);
    seed("2026-12-17", null, "Turkey wraps", "Lentil soup", []);
    seed("2026-12-18", null, null, null, ["Vacuum"]);
    seed("2026-12-19", "Pancakes", null, "Pasta bake", []);
    seed("2026-12-20", null, null, "Sheet-pan chicken", ["Laundry"]);
    seed("2026-12-24", null, null, "Salmon rice bowls", []);
    seed("2026-12-27", null, null, "Pasta bake", []);
    seed("2026-12-28", "Oatmeal & fruit", null, "Veggie tacos", ["Recycling out"]);
    seed("2026-12-29", null, "Turkey wraps", "Beef & broccoli", []);
    seed("2026-12-30", "Congee", null, "Sheet-pan chicken", ["Laundry"]);
    seed("2026-12-31", null, null, "Lentil soup", ["Vacuum"]);
    seed("2027-01-01", "Pancakes", null, "Salmon rice bowls", []);
    seed("2027-01-02", "Oatmeal & fruit", "Turkey wraps", null, ["Water plants"]);
    seed("2027-01-03", null, null, "Pasta bake", ["Mop kitchen"]);
    seed("2027-01-04", "Congee", null, "Veggie tacos", []);
    seed("2027-01-05", null, null, LONG_MEAL, ["Laundry"]);
  }

  function svgHost(html) {
    var span = document.createElement("span");
    span.className = "g";
    span.innerHTML = html;
    return span;
  }

  // The plan reaches 6 months back and 6 months forward from today's month,
  // and further back to the first month that has anything planned.
  var MONTHS_BACK = 6;
  var MONTHS_FORWARD = 6;

  function dayHasPlan(day) {
    if (!day) return false;
    if (day.chores && day.chores.length) return true;
    return ["breakfast", "lunch", "dinner", "snack1", "snack2"].some(function (slot) {
      return !!(day[slot] && day[slot].length);
    });
  }

  function firstPlannedISO() {
    var first = null;
    Object.keys(plan).forEach(function (iso) {
      if (dayHasPlan(plan[iso]) && (!first || iso < first)) first = iso;
    });
    return first;
  }

  function monthSpan() {
    var today = parseISO(TODAY);
    var start = new Date(today.getFullYear(), today.getMonth() - MONTHS_BACK, 1);
    var history = firstPlannedISO();
    if (history) {
      var h = parseISO(history);
      var hStart = new Date(h.getFullYear(), h.getMonth(), 1);
      if (hStart < start) start = hStart;
    }
    var end = new Date(today.getFullYear(), today.getMonth() + MONTHS_FORWARD + 1, 0);
    return { start: start, end: end };
  }

  function applySpan() {
    var span = monthSpan();
    var weekStart = addDays(span.start, -span.start.getDay());
    var weekEnd = addDays(span.end, 6 - span.end.getDay());
    if (!state.rangeStart || parseISO(state.rangeStart) > weekStart) state.rangeStart = isoOf(weekStart);
    if (!state.rangeEnd || parseISO(state.rangeEnd) < weekEnd) state.rangeEnd = isoOf(weekEnd);
    return span;
  }

  function monthKey(date) {
    return date.getFullYear() + "-" + pad(date.getMonth() + 1);
  }

  function setMonthTitle(key) {
    if (!key) return;
    state.monthTitle = key;
    if (state.view !== "month" || state.panel !== "plan") return;
    var parts = key.split("-");
    titleEl.replaceChildren();
    titleEl.appendChild(document.createTextNode(MON[Number(parts[1]) - 1] + " "));
    var small = document.createElement("small");
    small.textContent = parts[0];
    titleEl.appendChild(small);
  }

  function monthInView() {
    var blocks = monthGrid.querySelectorAll(".mblock");
    if (!blocks.length) return state.monthTitle;
    var top = monthGrid.getBoundingClientRect().top;
    for (var i = 0; i < blocks.length; i++) {
      if (blocks[i].getBoundingClientRect().bottom > top + 48) return blocks[i].dataset.month;
    }
    return blocks[blocks.length - 1].dataset.month;
  }

  function scrollMonthTo(key) {
    var block = monthGrid.querySelector('.mblock[data-month="' + key + '"]');
    if (!block) return;
    monthGrid.scrollTop += block.getBoundingClientRect().top - monthGrid.getBoundingClientRect().top;
  }

  function renderMonth() {
    var keep = monthGrid.scrollTop;
    monthGrid.replaceChildren();
    var span = applySpan();
    var block = null;
    var cells = null;
    for (var dt = new Date(span.start.getTime()); dt <= span.end; dt = addDays(dt, 1)) {
      if (dt.getDate() === 1) {
        block = document.createElement("section");
        block.className = "mblock";
        block.dataset.month = monthKey(dt);
        block.setAttribute("aria-label", MON[dt.getMonth()] + " " + dt.getFullYear());
        var head = document.createElement("div");
        head.className = "mhead";
        head.textContent = MON[dt.getMonth()] + " " + dt.getFullYear();
        cells = document.createElement("div");
        cells.className = "mcells";
        block.append(head, cells);
        monthGrid.appendChild(block);
        for (var b = 0; b < dt.getDay(); b++) {
          var blank = document.createElement("div");
          blank.className = "cell blank";
          blank.setAttribute("aria-hidden", "true");
          cells.appendChild(blank);
        }
      }
      var iso = isoOf(dt);
      var day = getDay(iso);
      var cell = document.createElement("div");
      cell.className = "cell";
      cell.dataset.date = iso;
      cell.setAttribute("role", "button");
      cell.tabIndex = 0;
      cell.setAttribute("aria-label", heading(iso));
      if (iso === TODAY) cell.classList.add("today");
      if (iso === state.holdKey) cell.classList.add("holding");
      if (state.just && state.just.iso === iso) cell.classList.add("just");

      var num = document.createElement("span");
      num.className = "num";
      num.textContent = String(dt.getDate());
      cell.appendChild(num);

      var slotsNow = enabledSlots();
      var anyMeal = false;
      slotsNow.forEach(function (slot) {
        if (visibleMeals(day, slot).length) anyMeal = true;
      });
      var choreList = choresOn(iso);
      if (anyMeal || choreList.length) {
        var ticks = document.createElement("span");
        ticks.className = "ticks";
        ticks.setAttribute("aria-hidden", "true");
        slotsNow.forEach(function (slot) {
          var mark = document.createElement("i");
          var count = visibleMeals(day, slot).length;
          if (count) mark.className = count > 1 ? "on more" : "on";
          ticks.appendChild(mark);
        });
        cell.appendChild(ticks);
      }
      if (choreList.length) {
        var br = document.createElement("span");
        br.className = "br";
        var choreText = document.createElement("span");
        choreText.className = "chore-label";
        choreText.dataset.count = String(choreList.length);
        choreText.textContent = String(choreList.length);
        br.appendChild(choreText);
        br.appendChild(svgHost(ICON.broom));
        br.setAttribute("aria-label", choreList.length === 1 ? "1 chore" : choreList.length + " chores");
        cell.appendChild(br);
      }
      cells.appendChild(cell);
    }
    monthGrid.scrollTop = keep;
    fitMonthGrid();
  }

  function renderWeek() {
    var scroll = weekList.scrollTop;
    weekList.replaceChildren();
    var start = parseISO(state.rangeStart);
    var end = parseISO(state.rangeEnd);
    var prevMonth = -1;
    for (var dt = start; dt <= end; dt = addDays(dt, 1)) {
      if (dt.getMonth() !== prevMonth) {
        prevMonth = dt.getMonth();
        var boundary = document.createElement("div");
        boundary.className = "boundary";
        var lineL = document.createElement("span");
        lineL.className = "line";
        var lab = document.createElement("span");
        lab.className = "lab";
        lab.textContent = MON[dt.getMonth()] + " " + dt.getFullYear();
        var lineR = document.createElement("span");
        lineR.className = "line";
        boundary.append(lineL, lab, lineR);
        weekList.appendChild(boundary);
      }
      var iso = isoOf(dt);
      var day = getDay(iso);
      var block = document.createElement("article");
      block.className = "day";
      block.dataset.date = iso;
      block.setAttribute("aria-label", heading(iso));
      if (iso === TODAY) block.classList.add("today");
      if (iso === state.holdKey) block.classList.add("holding");
      if (state.just && state.just.iso === iso) block.classList.add("just");

      var main = document.createElement("div");
      main.className = "day-main";
      main.dataset.date = iso;
      main.setAttribute("role", "button");
      main.tabIndex = 0;

      var dh = document.createElement("div");
      dh.className = "dh";
      var n = document.createElement("span");
      n.className = "n";
      n.textContent = DOW[dt.getDay()] + " · " + MON_SHORT[dt.getMonth()];
      var num = document.createElement("span");
      num.className = "num";
      num.textContent = String(dt.getDate());
      dh.append(n, num);
      main.appendChild(dh);

      var meals = 0;
      var marks = slotMarks();
      var slotsNow = enabledSlots();
      slotsNow.forEach(function (slot) {
        var labelText = mealLabel(day, slot);
        if (!labelText) return;
        meals += 1;
        var line = document.createElement("p");
        line.className = "ml";
        var b = document.createElement("b");
        b.textContent = marks[slot];
        line.appendChild(b);
        line.appendChild(document.createTextNode(" " + labelText));
        main.appendChild(line);
      });
      var choreText = choreNames(iso);
      if (choreText.length) {
        var ch = document.createElement("p");
        ch.className = "chs";
        ch.appendChild(svgHost(ICON.broom));
        var names = document.createElement("span");
        names.className = "chnames";
        names.textContent = choreText.join(" · ");
        ch.appendChild(names);
        if (state.toggles.checks) {
          choresOn(iso).forEach(function (chore) {
            var hit = document.createElement("label");
            hit.className = "tick-hit";
            var box = document.createElement("input");
            box.type = "checkbox";
            box.checked = isDone(chore, iso);
            box.setAttribute("aria-label", "Done " + chore.name);
            box.addEventListener("change", function () {
              markDone(chore, iso, box.checked);
            });
            hit.appendChild(box);
            ch.appendChild(hit);
          });
        }
        main.appendChild(ch);
      } else if (!meals) {
        var quiet = document.createElement("p");
        quiet.className = "quiet";
        quiet.textContent = "Nothing planned";
        main.appendChild(quiet);
      }

      var slots = document.createElement("div");
      slots.className = "wslots";
      slotsNow.forEach(function (slot) {
        var btn = document.createElement("button");
        btn.type = "button";
        var shown = mealLabel(day, slot);
        btn.className = "wslot " + (shown ? "filled" : "empty");
        if (state.just && state.just.iso === iso && state.just.slot === slot) btn.classList.add("just");
        btn.dataset.date = iso;
        btn.dataset.slot = slot;
        var label = slotLabel(slot);
        var timed = state.toggles.times ? ", " + slotTime(slot) : "";
        btn.setAttribute("aria-label", shown ? label + timed + ", " + shown : label + timed + ", empty");
        var lab = document.createElement("span");
        lab.className = "wlab";
        lab.textContent = marks[slot];
        var mark = document.createElement("span");
        mark.className = "mark";
        mark.textContent = shown ? "●" : "+";
        btn.append(lab, mark);
        slots.appendChild(btn);
      });
      block.append(main, slots);
      weekList.appendChild(block);
    }
    weekList.scrollTop = scroll;
  }

  function renderStrip(anchorISO) {
    var anchor = parseISO(anchorISO);
    var sunday = addDays(anchor, -anchor.getDay());
    strip.replaceChildren();
    for (var i = 0; i < 7; i++) {
      var dt = addDays(sunday, i);
      var iso = isoOf(dt);
      var el = document.createElement("div");
      el.className = "strip-day";
      el.dataset.date = iso;
      el.setAttribute("role", "button");
      el.tabIndex = 0;
      el.setAttribute("aria-label", heading(iso));
      if (iso === anchorISO) el.classList.add("on");
      if (iso === TODAY) el.classList.add("today");
      if (iso === state.holdKey) el.classList.add("holding");
      var dow = document.createElement("span");
      dow.textContent = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"][i];
      var num = document.createElement("b");
      num.textContent = String(dt.getDate());
      el.append(dow, num);
      strip.appendChild(el);
    }
  }

  function firstFullyVisible() {
    var listTop = weekList.getBoundingClientRect().top;
    var days = weekList.querySelectorAll(".day");
    var found = days.length ? days[0].dataset.date : TODAY;
    for (var i = 0; i < days.length; i++) {
      if (days[i].getBoundingClientRect().top >= listTop - 1) {
        found = days[i].dataset.date;
        break;
      }
    }
    return found;
  }

  function weekRange(iso) {
    var anchor = parseISO(iso);
    var sunday = addDays(anchor, -anchor.getDay());
    var sat = addDays(sunday, 6);
    var start = MON_SHORT[sunday.getMonth()] + " " + sunday.getDate();
    var end = sunday.getMonth() === sat.getMonth()
      ? String(sat.getDate())
      : MON_SHORT[sat.getMonth()] + " " + sat.getDate();
    return start + " – " + end;
  }

  function updateStripFromScroll() {
    // While Groceries or Settings covers the plan, the week list has no layout.
    // Reading it then would snap the week back to the first day in the range.
    if (weekView.hidden || !weekListUsable()) return;
    var iso = firstFullyVisible();
    state.weekAnchor = iso;
    state.shownWeek = sundayOf(iso);
    renderStrip(iso);
    titleEl.textContent = weekRange(iso);
    if (state.toggles.followWeek && !document.getElementById("groceries").hidden) renderGroceries();
  }

  function sortGroup(list) {
    if (!state.azSort) return list;
    return list.slice().sort(function (a, b) {
      return String(a.name).localeCompare(String(b.name), "en", { sensitivity: "base" });
    });
  }

  function trayItems() {
    var list = state.tray === "meal"
      ? library.meals.filter(function (meal) { return meal.tray !== false || meal.favorite; })
      : library.chores.slice();
    var q = state.searchOpen ? String(state.query || "").replace(/^\s+|\s+$/g, "").toLowerCase() : "";
    if (q) list = list.filter(function (item) { return String(item.name).toLowerCase().indexOf(q) >= 0; });
    var fav = [];
    var rest = [];
    list.forEach(function (item) { (item.favorite ? fav : rest).push(item); });
    return sortGroup(fav).concat(sortGroup(rest));
  }

  function starButton(item) {
    var star = document.createElement("button");
    star.type = "button";
    star.className = "star" + (item.favorite ? " on" : "");
    star.textContent = item.favorite ? "★" : "☆";
    star.setAttribute("aria-label", item.favorite ? "Remove from favourites" : "Add to favourites");
    star.setAttribute("aria-pressed", item.favorite ? "true" : "false");
    star.addEventListener("pointerdown", function (e) {
      e.stopPropagation();
    });
    star.addEventListener("pointerup", function (e) {
      if (e.button !== 0) return;
      e.stopPropagation();
      e.preventDefault();
      item.favorite = !item.favorite;
      renderTray();
      if (state.screen === "meals") renderMealLibrary();
      if (state.screen === "chores") renderChoreLibrary();
    });
    return star;
  }

  // A slim scroll bar on the right of the tray shows how much is above and below.
  function cueTray() {
    var bar = document.getElementById("tray-bar");
    var thumb = document.getElementById("tray-thumb");
    var view = trayCards.clientHeight;
    var full = trayCards.scrollHeight;
    var more = full > view + 2;
    bar.hidden = !more;
    if (!more) return;
    bar.style.top = trayCards.offsetTop + 2 + "px";
    bar.style.height = Math.max(0, view - 10) + "px";
    var track = Math.max(0, view - 10);
    var size = Math.max(24, Math.round(track * view / full));
    var room = Math.max(0, track - size);
    var span = Math.max(1, full - view);
    thumb.style.height = size + "px";
    thumb.style.top = Math.round(room * Math.min(1, trayCards.scrollTop / span)) + "px";
  }

  function scrollTrayFromBar(clientY) {
    var bar = document.getElementById("tray-bar");
    var thumb = document.getElementById("tray-thumb");
    var r = bar.getBoundingClientRect();
    var size = thumb.offsetHeight || 24;
    var room = Math.max(1, r.height - size);
    var ratio = Math.max(0, Math.min(1, (clientY - r.top - size / 2) / room));
    trayCards.scrollTop = ratio * Math.max(0, trayCards.scrollHeight - trayCards.clientHeight);
    cueTray();
  }

  function renderTray() {
    trayCards.replaceChildren();
    var kind = state.tray === "meal" ? "meal" : "chore";
    trayItems().forEach(function (item) {
      var chip = document.createElement("div");
      chip.className = "chip " + kind;
      chip.dataset.kind = kind;
      chip.dataset.name = item.name;
      chip.dataset.id = item.id;
      chip.setAttribute("role", "listitem");
      chip.appendChild(svgHost(kind === "meal" ? ICON.grip : ICON.broom));
      var copy = document.createElement("div");
      copy.className = "chip-copy";
      var nm = document.createElement("span");
      nm.className = "nm";
      nm.textContent = item.name;
      copy.appendChild(nm);
      chip.appendChild(copy);
      chip.appendChild(starButton(item));
      trayCards.appendChild(chip);
    });
    var none = document.getElementById("tray-none");
    var shown = trayCards.children.length;
    none.hidden = shown > 0;
    none.textContent = shown ? "" : (state.searchOpen && state.query ? "Nothing matches “" + state.query + "”." : "Nothing here yet. Tap + to add one.");
    var noun = kind === "meal" ? "meal" : "chore";
    document.getElementById("tray-add").setAttribute("aria-label", "Add " + noun);
    var q = document.getElementById("tray-q");
    q.placeholder = "Search " + noun + "s";
    q.setAttribute("aria-label", "Search " + noun + "s");
    if (state.didPlace) hint.hidden = true;
    else hint.textContent = "Drop on a day, or hold to pick a slot.";
    trayCards.querySelectorAll(".chip").forEach(function (chip) {
      var on = state.selected && state.selected.kind === chip.dataset.kind && state.selected.name === chip.dataset.name;
      chip.classList.toggle("selected", !!on);
      chip.setAttribute("aria-pressed", on ? "true" : "false");
      if (on && !chip.querySelector(".sel")) {
        var sel = document.createElement("span");
        sel.className = "sel";
        sel.textContent = "Selected";
        chip.querySelector(".chip-copy").appendChild(sel);
      }
      if (!on) {
        var old = chip.querySelector(".sel");
        if (old) old.remove();
      }
    });
    trayMealsBtn.classList.toggle("on", kind === "meal");
    trayChoresBtn.classList.toggle("on", kind === "chore");
    trayMealsBtn.setAttribute("aria-pressed", kind === "meal" ? "true" : "false");
    trayChoresBtn.setAttribute("aria-pressed", kind === "chore" ? "true" : "false");
    var az = document.getElementById("tray-az");
    az.setAttribute("aria-pressed", state.azSort ? "true" : "false");
    az.classList.toggle("on", !!state.azSort);
    cueTray();
  }

  function paintTabs() {
    var current = state.panel === "groceries" || state.panel === "settings"
      ? state.panel
      : state.view;
    [
      ["view-month", "month"],
      ["view-week", "week"],
      ["groceries-open", "groceries"],
      ["settings-open", "settings"]
    ].forEach(function (pair) {
      var button = document.getElementById(pair[0]);
      var on = current === pair[1];
      button.classList.toggle("on", on);
      if (on) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    });
  }

  function rememberWeek() {
    if (state.view === "week" && weekListUsable()) {
      state.shownWeek = sundayOf(firstFullyVisible());
    }
  }

  function cancelForTab() {
    endGesture();
    clearSelection();
    if (state.popupMode) {
      state.pending = null;
      closePopup();
    }
  }

  function focusHeading(id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.focus();
  }

  function focusHeadingSoon(id) {
    setTimeout(function () { focusHeading(id); }, 0);
  }

  function showGroceries() {
    cancelForTab();
    rememberWeek();
    state.panel = "groceries";
    document.getElementById("plan").hidden = true;
    document.getElementById("settings").hidden = true;
    document.getElementById("groceries").hidden = false;
    paintTabs();
    renderGroceries();
    focusHeadingSoon("groceries-title");
  }

  function rememberedSettingsScreen() {
    if (state.screen === "meal") {
      var mealOk = false;
      for (var i = 0; i < library.meals.length; i++) {
        if (library.meals[i].id === state.detailId) mealOk = true;
      }
      if (!mealOk) return "meals";
    }
    if (state.screen === "chore") {
      var choreOk = false;
      for (var j = 0; j < library.chores.length; j++) {
        if (library.chores[j].id === state.detailId) choreOk = true;
      }
      if (!choreOk) return "chores";
    }
    if (!state.screen || state.screen === "home") return "general";
    return state.screen;
  }

  function showSettings() {
    if (state.panel === "settings") return;
    cancelForTab();
    rememberWeek();
    state.panel = "settings";
    document.getElementById("plan").hidden = true;
    document.getElementById("groceries").hidden = true;
    document.getElementById("settings").hidden = false;
    paintTabs();
    showScreen(rememberedSettingsScreen());
    renderHistory();
    focusHeadingSoon("settings-title");
  }

  function setView(view, silent) {
    if (state.view === "week" && view !== "week" && weekListUsable()) {
      state.shownWeek = sundayOf(firstFullyVisible());
    }
    cancelForTab();
    state.panel = "plan";
    state.view = view;
    document.getElementById("plan").hidden = false;
    document.getElementById("groceries").hidden = true;
    document.getElementById("settings").hidden = true;
    monthView.hidden = view !== "month";
    weekView.hidden = view !== "week";
    paintTabs();
    if (view === "month") {
      fitMonthGrid();
      var shown = monthInView();
      var want = state.monthTitle || monthKey(parseISO(TODAY));
      if (shown !== want) scrollMonthTo(want);
      setMonthTitle(want);
    } else {
      titleEl.textContent = "Week";
      if (state.shownWeek && sundayOf(firstFullyVisible()) !== state.shownWeek) scrollWeekTo(state.shownWeek);
      updateStripFromScroll();
    }
    if (state.popupMode === "view") closePopup();
    hideHover();
    if (!silent) focusHeadingSoon("title");
  }

  function setTray(kind) {
    clearSelection();
    if (state.popupMode === "pick") closePopup();
    state.tray = kind;
    renderTray();
  }

  function clearHoldTimer() {
    if (state.holdTimer) {
      clearTimeout(state.holdTimer);
      state.holdTimer = 0;
    }
  }

  function paintHold() {
    var nodes = app.querySelectorAll(".holding");
    for (var i = 0; i < nodes.length; i++) nodes[i].classList.remove("holding");
    if (!state.holdKey) return;
    var marks = app.querySelectorAll('[data-date="' + state.holdKey + '"]');
    for (var j = 0; j < marks.length; j++) {
      if (!marks[j].closest("[hidden]")) marks[j].classList.add("holding");
    }
  }

  function setHold(key, el) {
    if (key === state.holdKey) return;
    clearHoldTimer();
    state.holdKey = key;
    state.holdRect = el ? el.getBoundingClientRect() : null;
    paintHold();
    showCaption(key);
    if (state.view === "week" && key) renderStrip(key);
    if (!key) return;
    state.holdTimer = setTimeout(function () {
      if (state.dragging && state.holdKey === key) openDragPopup(key);
    }, HOLD_MS);
  }

  function dateElFromPoint(x, y) {
    var stack = document.elementsFromPoint(x, y);
    for (var i = 0; i < stack.length; i++) {
      var node = stack[i];
      if (!node || !node.closest) continue;
      if (node.closest("#overlay, #ghost, #hovercard")) continue;
      var date = node.closest("[data-date]");
      if (date && !date.closest("[hidden]")) return date;
    }
    return null;
  }

  function resolveDate(x, y) {
    var direct = dateElFromPoint(x, y);
    var directKey = direct ? direct.dataset.date : null;
    if (state.holdKey && state.holdRect) {
      var r = state.holdRect;
      var near = x >= r.left - SLOP && x <= r.right + SLOP && y >= r.top - SLOP && y <= r.bottom + SLOP;
      if (near) {
        if (!directKey || directKey === state.holdKey) return state.holdKey;
        var outside = x < r.left || x > r.right || y < r.top || y > r.bottom;
        if (!outside) return state.holdKey;
        var o = direct.getBoundingClientRect();
        var deep = x >= o.left + SLOP && x <= o.right - SLOP && y >= o.top + SLOP && y <= o.bottom - SLOP;
        if (!deep) return state.holdKey;
        return directKey;
      }
    }
    return directKey;
  }

  function slotFromPoint(x, y) {
    var stack = document.elementsFromPoint(x, y);
    for (var i = 0; i < stack.length; i++) {
      var node = stack[i];
      if (!node || !node.closest) continue;
      if (node.closest("#ghost, #hovercard")) continue;
      var slot = node.closest("[data-slot], [data-drop]");
      if (slot && slot.closest("#pop")) return slot;
    }
    return null;
  }

  function overPopup(x, y) {
    if (overlay.hidden) return false;
    var pop = document.getElementById("pop");
    var r = pop.getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  }

  function highlightSlot(slot) {
    var hot = popBody.querySelectorAll(".hot");
    for (var i = 0; i < hot.length; i++) hot[i].classList.remove("hot");
    if (slot && slotAccepts(slot)) slot.classList.add("hot");
  }

  function slotAccepts(slot) {
    if (!state.item || !slot) return false;
    if (state.item.kind === "meal") return !!slot.dataset.slot;
    return slot.dataset.drop === "chore";
  }

  function showCaption(key) {
    var cap = document.getElementById("hold-caption");
    if (!key) {
      cap.hidden = true;
      cap.textContent = "";
      return;
    }
    cap.hidden = false;
    cap.textContent = String(parseISO(key).getDate());
    var head = document.querySelector(".hd").getBoundingClientRect();
    var appR = app.getBoundingClientRect();
    cap.style.top = Math.round(head.bottom - appR.top + 2) + "px";
    cap.style.left = "50%";
  }

  function overlaps(a, b) {
    return !(a.right < b.left || a.left > b.right || a.bottom < b.top || a.top > b.bottom);
  }

  function visibleHoldNumbers() {
    if (!state.holdKey) return [];
    var nodes = document.querySelectorAll('[data-date="' + state.holdKey + '"] .num, [data-date="' + state.holdKey + '"] b');
    var rects = [];
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i].closest("[hidden]")) continue;
      var r = nodes[i].getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;
      rects.push(r);
    }
    return rects;
  }

  function placeGhost(x, y) {
    var appR = app.getBoundingClientRect();
    var w = ghost.offsetWidth || 140;
    var h = ghost.offsetHeight || 44;
    var left = x - appR.left + 16;
    var top = y - appR.top - h - 36;
    if (left + w > app.clientWidth - 8) left = x - appR.left - w - 16;
    if (top < 4) top = y - appR.top + 20;
    var rects = visibleHoldNumbers();
    for (var n = 0; n < 4; n++) {
      ghost.style.transform = "translate3d(" + Math.round(left) + "px," + Math.round(top) + "px,0)";
      var gr = ghost.getBoundingClientRect();
      var hit = null;
      for (var i = 0; i < rects.length; i++) {
        if (overlaps(gr, rects[i])) { hit = rects[i]; break; }
      }
      if (!hit) return;
      top = hit.bottom - appR.top + 6;
      left = Math.min(app.clientWidth - w - 8, Math.max(8, hit.right - appR.left + 6));
    }
    ghost.style.transform = "translate3d(" + Math.round(left) + "px," + Math.round(top) + "px,0)";
  }

  function showGhost() {
    ghost.hidden = false;
    ghost.className = "ghost chip " + state.item.kind;
    ghost.replaceChildren();
    ghost.appendChild(svgHost(state.item.kind === "meal" ? ICON.grip : ICON.broom));
    var nm = document.createElement("span");
    nm.className = "nm";
    nm.textContent = state.item.name;
    ghost.appendChild(nm);
  }

  function hideGhost() {
    ghost.hidden = true;
    ghost.style.transform = "";
  }

  function lockScroll() {
    state.listScroll = weekList.scrollTop;
    document.documentElement.classList.add("dragging");
    weekList.scrollTop = state.listScroll;
  }

  function unlockScroll() {
    document.documentElement.classList.remove("dragging");
    if (weekList.scrollTop !== state.listScroll) weekList.scrollTop = state.listScroll;
  }

  function startDrag(x, y) {
    clearTimeout(state.highlightTimer);
    state.dragging = true;
    hideHover();
    showGhost();
    placeGhost(x, y);
    lockScroll();
    armTouchBlock();
  }

  function moveDrag(x, y) {
    placeGhost(x, y);
    if (state.popupMode === "drag" && overPopup(x, y)) {
      highlightSlot(slotFromPoint(x, y));
      return;
    }
    var key = resolveDate(x, y);
    if (key === state.holdKey) {
      highlightSlot(null);
      return;
    }
    if (state.popupMode === "drag") closePopup();
    highlightSlot(null);
    var el = key ? dateElFromPoint(x, y) : null;
    if (el && el.dataset.date !== key) el = null;
    setHold(key, el);
  }

  function endGesture() {
    clearHoldTimer();
    state.holdKey = null;
    state.holdRect = null;
    paintHold();
    showCaption(null);
    if (state.dragging) unlockScroll();
    clearTouchBlock();
    state.dragging = false;
    state.item = null;
    state.pressDate = null;
    state.pointerId = null;
    hideGhost();
    if (state.view === "week") updateStripFromScroll();
  }

  function closePopup() {
    overlay.hidden = true;
    overlay.dataset.mode = "";
    overlay.dataset.date = "";
    state.popupMode = null;
    state.popupDate = null;
    popBody.replaceChildren();
    popClose.hidden = true;
  }

  function slotNode(slot, name, mode) {
    var filled = !!name;
    var el = document.createElement("div");
    el.className = "slot " + (filled ? "f" : "e");
    el.dataset.slot = slot;
    var lab = document.createElement("span");
    lab.className = "lab";
    lab.textContent = slotLabel(slot);
    var nm = document.createElement("span");
    nm.className = "nm";
    if (filled) {
      nm.textContent = name;
    } else {
      nm.appendChild(svgHost(ICON.plus));
      nm.appendChild(document.createTextNode("Empty"));
    }
    el.append(lab, nm);
    if (mode === "pick") {
      el.setAttribute("role", "button");
      el.tabIndex = 0;
    }
    if (mode === "drag" || mode === "pick") {
      var tag = document.createElement("span");
      tag.className = "tag";
      tag.textContent = filled ? (state.toggles.multi ? "Add another meal" : "Replace this meal") : "Drop here";
      el.appendChild(tag);
    }
    return el;
  }

  function fillPopup(iso, mode) {
    var day = getDay(iso);
    state.popupMode = mode;
    state.popupDate = iso;
    overlay.dataset.mode = mode;
    overlay.dataset.date = iso;
    popTitle.textContent = heading(iso);
    if (mode === "drag" && state.item && state.item.kind === "meal") {
      popSub.textContent = "Held 0.75 seconds · drop on a slot";
    } else if (mode === "drag") {
      popSub.textContent = "Held 0.75 seconds · drop to add";
    } else     if (mode === "pick") {
      var full = !nextEmpty(iso);
      popSub.textContent = full
        ? (state.toggles.multi ? "Tap a slot to add another meal." : "All meal slots are full. Tap one to replace it.")
        : "Tap a meal slot.";
    } else {
      popSub.textContent = "What’s planned";
    }
    popClose.hidden = mode !== "view" && mode !== "pick";
    if (mode === "view" || mode === "pick") popClose.innerHTML = ICON.close;
    popBody.replaceChildren();

    var mealDrag = mode === "drag" && state.item && state.item.kind === "meal";
    var choreDrag = mode === "drag" && state.item && state.item.kind === "chore";

    if (mealDrag || mode === "view" || mode === "pick") {
      var slots = document.createElement("div");
      slots.className = "slots";
      enabledSlots().forEach(function (slot) {
        var text = mealLabel(day, slot);
        var node = slotNode(slot, text, mode);
        if (state.toggles.times) {
          var time = document.createElement("span");
          time.className = "lab";
          time.textContent = slotTime(slot);
          node.insertBefore(time, node.firstChild.nextSibling);
        }
        if (state.toggles.profiles && mode === "view") {
          visibleMeals(day, slot).forEach(function (meal, index) {
            node.appendChild(profileSelect(meal.profileId, function (id) {
              meal.profileId = id;
              renderMonth();
              renderWeek();
              fillPopup(iso, "view");
            }));
          });
        }
        slots.appendChild(node);
      });
      popBody.appendChild(slots);
    }

    if (choreDrag || mode === "view") {
      var up1 = document.createElement("p");
      up1.className = "up";
      up1.textContent = "Chores";
      popBody.appendChild(up1);
      var list = choresOn(iso);
      if (list.length) {
        list.forEach(function (chore) {
          var line = document.createElement("div");
          line.className = "chore-line";
          if (state.toggles.checks) {
            var box = document.createElement("input");
            box.type = "checkbox";
            box.className = "gtick";
            box.checked = isDone(chore, iso);
            box.setAttribute("aria-label", "Done " + chore.name);
            box.addEventListener("change", function () {
              setChoreDone(chore, iso, box.checked);
            });
            line.appendChild(box);
          }
          line.appendChild(svgHost(ICON.broom));
          var name = document.createElement("span");
          name.textContent = chore.name + (initials(chore.profileId) ? " " + initials(chore.profileId) : "");
          line.appendChild(name);
          if (state.toggles.repeat && !chore.generated) {
            line.appendChild(repeatSelect(chore));
          } else if (state.toggles.repeat && chore.repeat) {
            var note = document.createElement("span");
            note.className = "sub";
            note.textContent = chore.repeat;
            line.appendChild(note);
          }
          if (state.toggles.profiles) {
            line.appendChild(profileSelect(chore.profileId, function (id) {
              setChoreProfile(chore, id);
              fillPopup(iso, mode);
            }));
          }
          popBody.appendChild(line);
        });
      } else {
        var none = document.createElement("p");
        none.className = "none";
        none.textContent = "None planned";
        popBody.appendChild(none);
      }
    }

    if (choreDrag) {
      var up2 = document.createElement("p");
      up2.className = "up";
      up2.textContent = "New chore";
      var drop = document.createElement("div");
      drop.className = "slot e";
      drop.dataset.drop = "chore";
      var lab = document.createElement("span");
      lab.className = "lab";
      lab.textContent = "Add a chore";
      var nm = document.createElement("span");
      nm.className = "nm";
      nm.appendChild(svgHost(ICON.plus));
      nm.appendChild(document.createTextNode("Drop here"));
      var tag = document.createElement("span");
      tag.className = "tag";
      tag.textContent = "Drop here";
      drop.append(lab, nm, tag);
      popBody.append(up2, drop);
    }

    overlay.hidden = false;
    setTimeout(cuePopup, 0);
  }

  function cuePopup() {
    var pop = document.getElementById("pop");
    var cue = document.getElementById("pop-more");
    if (!pop || !cue) return;
    if (overlay.hidden) {
      cue.hidden = true;
      return;
    }
    var more = pop.scrollHeight > pop.clientHeight + 4 && pop.scrollTop + pop.clientHeight < pop.scrollHeight - 8;
    cue.hidden = !more;
  }

  function openDragPopup(iso) {
    if (!state.dragging || state.holdKey !== iso) return;
    fillPopup(iso, "drag");
  }

  function nextEmpty(iso) {
    var day = getDay(iso);
    var slots = enabledSlots();
    for (var i = 0; i < slots.length; i++) {
      if (!visibleMeals(day, slots[i]).length) return slots[i];
    }
    return null;
  }

  function announce(text) {
    var live = document.getElementById("live");
    live.textContent = "";
    live.textContent = text;
  }

  function showRefuse(text, slotEl) {
    var note = document.getElementById("refuse");
    note.hidden = false;
    note.textContent = text;
    announce(text);
    if (slotEl) {
      slotEl.classList.add("refused");
      var reduce = false;
      try { reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (err) { reduce = false; }
      if (!reduce) slotEl.classList.add("shake");
    }
    clearTimeout(state.refuseTimer);
    state.refuseTimer = setTimeout(function () {
      note.hidden = true;
      note.textContent = "";
      var marks = document.querySelectorAll(".refused");
      for (var i = 0; i < marks.length; i++) {
        marks[i].classList.remove("refused");
        marks[i].classList.remove("shake");
      }
    }, 3000);
  }

  function blockLibraryDelete(message) {
    var note = document.getElementById("library-note");
    note.classList.remove("done");
    note.hidden = false;
    note.textContent = message;
    announce(message);
  }

  function mealPlacementNotes(meal) {
    var notes = [];
    Object.keys(plan).forEach(function (iso) {
      ["breakfast", "lunch", "dinner", "snack1", "snack2"].forEach(function (slot) {
        (plan[iso][slot] || []).forEach(function (item) {
          if ((meal.id && item.mealId === meal.id) || item.name === meal.name) {
            notes.push(shortStamp(iso) + " " + slotLabel(slot));
          }
        });
      });
    });
    return notes;
  }

  function chorePlacementNotes(chore) {
    var notes = [];
    Object.keys(plan).forEach(function (iso) {
      (plan[iso].chores || []).forEach(function (item) {
        if (item.name === chore.name) notes.push(shortStamp(iso));
      });
    });
    return notes;
  }

  function renderHistory() {
    var list = document.getElementById("history");
    var empty = document.getElementById("history-empty");
    list.replaceChildren();
    state.history.forEach(function (step, i) {
      var li = document.createElement("li");
      li.textContent = step.label;
      if (i < state.histCursor) li.className = "undone";
      list.appendChild(li);
    });
    empty.hidden = state.history.length > 0;
  }

  function pushHistory(iso, before, label) {
    if (state.histCursor > 0) state.history.splice(0, state.histCursor);
    state.histCursor = 0;
    state.history.unshift({
      iso: iso,
      before: before,
      after: cloneDay(iso),
      label: label
    });
    if (state.history.length > 10) state.history.length = 10;
    renderHistory();
    refreshUndo();
  }

  function applyUndo() {
    if (state.histCursor >= state.history.length) return false;
    var step = state.history[state.histCursor];
    plan[step.iso] = cloneDayFrom(step.before);
    syncAll();
    state.histCursor += 1;
    state.just = null;
    clearTimeout(state.highlightTimer);
    renderMonth();
    renderWeek();
    renderGroceries();
    renderHistory();
    refreshUndo();
    announce("Undid " + step.label);
    return true;
  }

  function applyRedo() {
    if (state.histCursor === 0) return false;
    state.histCursor -= 1;
    var step = state.history[state.histCursor];
    plan[step.iso] = cloneDayFrom(step.after);
    syncAll();
    renderMonth();
    renderWeek();
    renderGroceries();
    renderHistory();
    refreshUndo();
    announce("Redid " + step.label);
    return true;
  }

  function cloneDayFrom(d) {
    function meals(value) {
      var list = mealArray(value);
      return list ? list.map(copyMeal) : null;
    }
    return {
      breakfast: meals(d.breakfast),
      lunch: meals(d.lunch),
      dinner: meals(d.dinner),
      snack1: meals(d.snack1),
      snack2: meals(d.snack2),
      chores: (d.chores || []).map(function (chore) { return copyChore(chore, null); })
    };
  }

  function syncDay(iso) {
    var day = getDay(iso);
    var desired = [];
    ["breakfast", "lunch", "dinner", "snack1", "snack2"].forEach(function (slot) {
      if (!slotIsOn(slot)) return;
      visibleMeals(day, slot).forEach(function (meal, index) {
        var timed = !!state.toggles.times;
        desired.push({
          kind: "meal",
          name: meal.name,
          date: iso,
          allDay: !timed,
          slot: slot,
          start: timed ? slotTime(slot) : null,
          end: null,
          mealIndex: index,
          choreIndex: null
        });
      });
    });
    choresOn(iso).forEach(function (chore, index) {
      desired.push({
        kind: "chore",
        name: chore.name,
        date: iso,
        allDay: true,
        slot: null,
        start: null,
        end: null,
        mealIndex: null,
        choreIndex: index
      });
    });
    var existing = calendar.list().filter(function (event) { return event.date === iso; });
    var used = {};
    desired.forEach(function (want) {
      var found = null;
      for (var i = 0; i < existing.length; i++) {
        var event = existing[i];
        if (used[event.id] || event.kind !== want.kind) continue;
        if (want.kind === "meal" && event.slot === want.slot && ((event.mealIndex == null && want.mealIndex === 0) || event.mealIndex === want.mealIndex)) found = event;
        if (want.kind === "chore" && event.choreIndex === want.choreIndex) found = event;
        if (found) break;
      }
      if (found) {
        used[found.id] = true;
        calendar.update(found.id, want);
      } else {
        used[calendar.create(want).id] = true;
      }
    });
    existing.forEach(function (event) {
      if (!used[event.id]) calendar.delete(event.id);
    });
  }

  function refreshUndo() {
    var canUndo = state.histCursor < state.history.length;
    var canRedo = state.histCursor > 0;
    undoBtn.hidden = !state.showUndo;
    undoBtn.disabled = !canUndo;
    undoBtn.setAttribute("aria-disabled", canUndo ? "false" : "true");
    ["settings-undo", "settings-redo"].forEach(function (id, index) {
      var button = document.getElementById(id);
      var on = index === 0 ? canUndo : canRedo;
      button.disabled = !on;
      button.setAttribute("aria-disabled", on ? "false" : "true");
    });
  }

  function armHighlight() {
    clearTimeout(state.highlightTimer);
    var reduce = false;
    try {
      reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch (err) {
      reduce = false;
    }
    if (reduce) return;
    state.highlightTimer = setTimeout(function () {
      state.highlightTimer = 0;
      state.just = null;
      renderMonth();
      renderWeek();
      if (state.view === "week") updateStripFromScroll();
    }, 1600);
  }

  function placeMeal(iso, slot, name) {
    var before = cloneDay(iso);
    var day = ensure(iso);
    var lib = libraryMealByName(name);
    var meal = {
      name: name,
      mealId: lib ? lib.id : null,
      profileId: lib && lib.defaultProfile ? lib.defaultProfile : null
    };
    var list = day[slot] ? day[slot].slice() : [];
    if (state.toggles.multi) list.push(meal);
    else if (!list.length) list = [meal];
    else list[0] = meal;
    day[slot] = list;
    state.didPlace = true;
    syncAll();
    var label = name + " → " + shortStamp(iso) + " " + slotLabel(slot);
    pushHistory(iso, before, label);
    state.just = { iso: iso, slot: slot, label: slotLabel(slot) };
    state.pending = null;
    closePopup();
    clearSelection();
    renderMonth();
    renderWeek();
    renderGroceries();
    armHighlight();
    announce("Placed " + label);
  }

  function placeChore(iso, name) {
    var before = cloneDay(iso);
    var lib = libraryChoreByName(name);
    var chore = {
      id: nextId("c"),
      name: name,
      repeat: null,
      profileId: lib && lib.defaultProfile ? lib.defaultProfile : null,
      done: false,
      origin: iso
    };
    ensure(iso).chores = (ensure(iso).chores || []).concat([chore]);
    state.didPlace = true;
    syncAll();
    var label = name + " → " + shortStamp(iso);
    pushHistory(iso, before, label);
    state.just = { iso: iso, slot: "", label: "Chore" };
    state.pending = null;
    closePopup();
    clearSelection();
    renderMonth();
    renderWeek();
    renderGroceries();
    armHighlight();
    announce("Placed " + label);
  }

  function openView(iso) {
    if (state.dragging) return;
    hideHover();
    state.pending = null;
    fillPopup(iso, "view");
    armSwallow();
  }

  function openPick(iso, item, becauseFull) {
    state.pending = item;
    hideHover();
    fillPopup(iso, "pick");
    if (becauseFull) {
      popSub.textContent = state.toggles.multi
        ? "Tap a slot to add another meal."
        : "All meal slots are full. Tap one to replace it.";
    }
    announce("Choose a slot for " + item.name);
    armSwallow();
  }

  function clearSelection() {
    state.selected = null;
    state.pending = null;
    renderTray();
  }

  function pointInTray(x, y) {
    var r = document.getElementById("tray").getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  }

  function weekSlotFromPoint(x, y) {
    var stack = document.elementsFromPoint(x, y);
    for (var i = 0; i < stack.length; i++) {
      var node = stack[i];
      if (!node || !node.closest) continue;
      var slot = node.closest(".wslot");
      if (slot && !slot.closest("[hidden]")) return slot;
    }
    return null;
  }

  function armSwallow() {
    state.swallowClick = true;
  }

  function finishDrag(x, y) {
    var item = state.item;
    if (state.popupMode === "drag") {
      var slot = slotFromPoint(x, y);
      if (slot && slotAccepts(slot) && item) {
        if (item.kind === "meal") placeMeal(state.popupDate, slot.dataset.slot, item.name);
        else placeChore(state.popupDate, item.name);
        endGesture();
        armSwallow();
        return;
      }
      closePopup();
      endGesture();
      armSwallow();
      return;
    }
    var wslot = weekSlotFromPoint(x, y);
    if (wslot && item) {
      if (item.kind === "meal") {
        placeMeal(wslot.dataset.date, wslot.dataset.slot, item.name);
      } else {
        announce("Meal slots do not take a chore. Drop on the day.");
        showRefuse("Meal slots do not take a chore.", wslot);
      }
      endGesture();
      armSwallow();
      return;
    }
    var key = resolveDate(x, y);
    if (key && item) {
      if (item.kind === "chore") {
        placeChore(key, item.name);
        endGesture();
        armSwallow();
        return;
      }
      var empty = nextEmpty(key);
      if (empty) {
        placeMeal(key, empty, item.name);
        endGesture();
        armSwallow();
        return;
      }
      var pending = { kind: item.kind, name: item.name };
      endGesture();
      openPick(key, pending, true);
      return;
    }
    closePopup();
    endGesture();
    armSwallow();
  }

  function doUndo() {
    applyUndo();
  }

  // A drop on the scrolling week list delays its compatibility click. Undo and
  // Close run on pointerup so that delayed click cannot eat the tap.

  function hideHover() {
    hovercard.hidden = true;
    hovercard.replaceChildren();
  }

  function updateHover(x, y) {
    if (state.dragging || state.popupMode) {
      hideHover();
      return;
    }
    var el = dateElFromPoint(x, y);
    if (!el || !el.classList.contains("cell")) {
      hideHover();
      return;
    }
    var iso = el.dataset.date;
    var day = getDay(iso);
    hovercard.replaceChildren();
    var h = document.createElement("h3");
    h.className = "serif";
    h.textContent = heading(iso);
    hovercard.appendChild(h);
    enabledSlots().forEach(function (slot) {
      var p = document.createElement("p");
      var b = document.createElement("b");
      b.textContent = slotLabel(slot);
      p.appendChild(b);
      p.appendChild(document.createTextNode(mealLabel(day, slot) || "Empty"));
      hovercard.appendChild(p);
    });
    var chores = document.createElement("p");
    var cb = document.createElement("b");
    cb.textContent = "Chores";
    chores.appendChild(cb);
    chores.appendChild(document.createTextNode(choreNames(iso).length ? choreNames(iso).join(", ") : "None"));
    hovercard.appendChild(chores);
    hovercard.hidden = false;
    var appR = app.getBoundingClientRect();
    var cellR = el.getBoundingClientRect();
    var cardH = hovercard.offsetHeight || 120;
    var below = cellR.bottom - appR.top + 6;
    var top = below;
    if (below + cardH > app.clientHeight - 8) {
      top = Math.max(8, cellR.top - appR.top - cardH - 6);
    }
    hovercard.style.top = top + "px";
  }

  function onPointerDown(e) {
    if (e.button !== 0) return;
    if (state.pointerId !== null) return;
    var handle = e.target.closest && e.target.closest("#split-handle");
    if (handle) {
      state.pointerId = e.pointerId;
      state.resizing = true;
      state.originY = e.clientY;
      state.originTray = state.trayPx;
      try { handle.setPointerCapture(e.pointerId); } catch (err) { /* mouse still moves on window */ }
      armTouchBlock();
      e.preventDefault();
      return;
    }
    if (e.target.closest && e.target.closest("input, select, textarea")) return;
    if (e.target.closest && e.target.closest("button") && !(e.target.closest(".wslot"))) return;
    if (state.selected && e.target.closest && !e.target.closest(".chip, [data-date], .wslot, #pop, #settings, button, input, select, label")) {
      clearSelection();
    }
    var chip = e.target.closest && e.target.closest("#tray .chip");
    var date = e.target.closest && e.target.closest("[data-date]");
    if (chip) {
      state.pointerId = e.pointerId;
      state.originX = e.clientX;
      state.originY = e.clientY;
      state.lastY = e.clientY;
      state.scrollAtStart = document.getElementById("tray-cards").scrollTop;
      state.moved = 0;
      state.trayLock = false;
      state.pressDate = null;
      state.pressSlot = null;
      state.item = { kind: chip.dataset.kind, name: chip.dataset.name };
      try { chip.setPointerCapture(e.pointerId); } catch (err) { /* still receive bubbling moves */ }
      return;
    }
    if (date && !(e.target.closest && e.target.closest("#overlay"))) {
      state.pointerId = e.pointerId;
      state.originX = e.clientX;
      state.originY = e.clientY;
      state.moved = 0;
      state.pressDate = date.dataset.date;
      state.pressSlot = date.classList && date.classList.contains("wslot") ? date.dataset.slot : null;
      state.item = null;
    }
  }

  function onPointerMove(e) {
    if (state.pointerId === null) {
      if (e.pointerType === "mouse") updateHover(e.clientX, e.clientY);
      return;
    }
    if (e.pointerId !== state.pointerId) return;
    if (state.resizing) {
      setTrayPx(state.originTray - (e.clientY - state.originY));
      return;
    }
    var dx = e.clientX - state.originX;
    var dy = e.clientY - state.originY;
    state.moved = Math.max(state.moved, Math.hypot(dx, dy));
    if (state.item && !state.dragging) {
      var outside = !pointInTray(e.clientX, e.clientY);
      if (Math.abs(dx) >= DRAG_SIDE || (dy <= -12 && outside)) {
        document.getElementById("tray-cards").scrollTop = state.scrollAtStart || 0;
        startDrag(e.clientX, e.clientY);
      } else if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx) && !outside) {
        document.getElementById("tray-cards").scrollTop = (state.scrollAtStart || 0) + (state.originY - e.clientY);
      }
    }
    if (state.dragging) {
      e.preventDefault();
      moveDrag(e.clientX, e.clientY);
      if (weekList.scrollTop !== state.listScroll) weekList.scrollTop = state.listScroll;
      return;
    }
    if (state.pressDate && state.moved >= TAP_SLOP) state.pressDate = null;
  }

  function cssAttr(value) {
    return String(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  }

  function onPointerUp(e) {
    if (e.pointerId !== state.pointerId) return;
    if (state.resizing) {
      state.resizing = false;
      state.pointerId = null;
      clearTouchBlock();
      return;
    }
    if (state.dragging) {
      finishDrag(e.clientX, e.clientY);
      return;
    }
    var date = state.pressDate;
    var slot = state.pressSlot;
    var moved = state.moved;
    var item = state.item;
    endGesture();
    if (item && moved < TAP_SLOP) {
      toggleSelect(item);
      return;
    }
    if (!(date && moved < TAP_SLOP)) return;
    if (state.selected && state.selected.kind === "meal" && slot) {
      placeMeal(date, slot, state.selected.name);
      return;
    }
    if (state.selected && state.selected.kind === "chore" && slot) {
      announce("Meal slots do not take a chore. Tap the day.");
      showRefuse("Meal slots do not take a chore.", document.querySelector('#week-list [data-date="' + cssAttr(date) + '"][data-slot="' + cssAttr(slot) + '"]'));
      return;
    }
    if (state.selected && state.selected.kind === "meal") {
      openPick(date, state.selected, false);
      return;
    }
    if (state.selected && state.selected.kind === "chore") {
      placeChore(date, state.selected.name);
      return;
    }
    openView(date);
  }

  function toggleSelect(item) {
    if (state.selected && state.selected.kind === item.kind && state.selected.name === item.name) {
      clearSelection();
      announce("Cleared selection");
      return;
    }
    state.selected = { kind: item.kind, name: item.name };
    renderTray();
    announce("Selected " + item.name + ". Tap a day.");
  }

  function onPointerCancel(e) {
    if (e.pointerId !== state.pointerId) return;
    closePopup();
    endGesture();
  }

  function onKeyDown(e) {
    if (e.key !== "Enter" && e.key !== " ") return;
    var date = e.target.closest && e.target.closest("[data-date]");
    if (!date || (e.target.closest && e.target.closest("#overlay"))) return;
    e.preventDefault();
    openView(date.dataset.date);
  }

  function swallowClick(e) {
    if (!state.swallowClick) return;
    state.swallowClick = false;
    e.preventDefault();
    e.stopPropagation();
  }

  function blockTouchMove(e) {
    if (state.dragging || state.resizing) e.preventDefault();
  }
  function armTouchBlock() {
    if (touchBlocked) return;
    touchBlocked = true;
    document.addEventListener("touchmove", blockTouchMove, { passive: false });
  }
  function clearTouchBlock() {
    if (!touchBlocked) return;
    touchBlocked = false;
    document.removeEventListener("touchmove", blockTouchMove);
  }
  document.addEventListener("gesturestart", function (e) { e.preventDefault(); }, { passive: false });
  document.addEventListener("gesturechange", function (e) { e.preventDefault(); }, { passive: false });
  document.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  document.addEventListener("dragstart", function (e) { e.preventDefault(); });
  document.addEventListener("pointerdown", function () {
    state.swallowClick = false;
  }, true);
  document.addEventListener("click", swallowClick, true);

  app.addEventListener("pointerdown", onPointerDown);
  app.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointermove", function (e) {
    if (state.pointerId === null && e.pointerType === "mouse") updateHover(e.clientX, e.clientY);
  });
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerCancel);
  app.addEventListener("keydown", onKeyDown);
  trayCards.addEventListener("scroll", cueTray, { passive: true });
  weekList.addEventListener("scroll", function () {
    if (state.dragging) {
      weekList.scrollTop = state.listScroll;
      return;
    }
    updateStripFromScroll();
  }, { passive: true });

  viewMonthBtn.addEventListener("click", function () { setView("month"); });
  viewWeekBtn.addEventListener("click", function () { setView("week"); });
  onPress("tray-meals", function () { setTray("meal"); });
  onPress("tray-chores", function () { setTray("chore"); });
  popClose.addEventListener("pointerup", function (e) {
    if (e.button !== 0) return;
    state.closeFromPointer = performance.now();
    state.pending = null;
    closePopup();
  });
  popClose.addEventListener("click", function () {
    if (performance.now() - state.closeFromPointer < 400) return;
    state.pending = null;
    closePopup();
  });
  document.getElementById("scrim").addEventListener("click", function () {
    if (state.popupMode === "view" || state.popupMode === "pick") {
      state.pending = null;
      closePopup();
    }
  });
  function onPress(id, fn) {
    document.getElementById(id).addEventListener("pointerup", function (e) {
      if (e.button !== 0) return;
      e.preventDefault();
      fn();
    });
  }
  onPress("undo-btn", function () {
    if (undoBtn.disabled) return;
    applyUndo();
  });
  onPress("settings-open", showSettings);
  onPress("settings-go-meals", function () { showScreen("meals"); });
  onPress("settings-go-chores", function () { showScreen("chores"); });
  onPress("settings-go-general", function () { showScreen("general"); });
  onPress("open-units", function () { showScreen("units"); });
  onPress("groc-prev", function () { stepGrocery(-1); });
  onPress("groc-next", function () { stepGrocery(1); });
  onPress("tray-az", function () {
    state.azSort = !state.azSort;
    renderTray();
  });
  onPress("groceries-open", showGroceries);
  onPress("settings-undo", applyUndo);
  onPress("settings-redo", applyRedo);
  popBody.addEventListener("click", function (e) {
    if (state.popupMode !== "pick" || !state.pending) return;
    var slot = e.target.closest && e.target.closest("[data-slot]");
    if (!slot) return;
    placeMeal(state.popupDate, slot.dataset.slot, state.pending.name);
  });
  document.getElementById("pop").addEventListener("scroll", cuePopup, { passive: true });
  document.getElementById("split-handle").addEventListener("keydown", function (e) {
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
    e.preventDefault();
    setTrayPx(state.trayPx + (e.key === "ArrowUp" ? 24 : -24));
  });

  function scrollWeekTo(iso) {
    var el = weekList.querySelector('[data-date="' + iso + '"]');
    if (!el) return;
    var delta = el.getBoundingClientRect().top - weekList.getBoundingClientRect().top;
    weekList.scrollTop += delta;
  }

  function trayMax() {
    var appH = app.clientHeight || window.innerHeight;
    var head = document.querySelector(".hd").offsetHeight;
    var bar = document.querySelector(".tabbar");
    var barH = bar ? bar.offsetHeight : 0;
    var calMin = Math.round((appH - barH) * 0.4);
    return Math.max(TRAY_MIN, appH - barH - head - 44 - calMin);
  }

  function setTrayPx(px) {
    var max = trayMax();
    state.trayPx = Math.max(TRAY_MIN, Math.min(max, Math.round(px)));
    var tray = document.getElementById("tray");
    tray.style.height = state.trayPx + "px";
    var handle = document.getElementById("split-handle");
    handle.setAttribute("aria-valuemin", String(TRAY_MIN));
    handle.setAttribute("aria-valuemax", String(max));
    handle.setAttribute("aria-valuenow", String(state.trayPx));
    fitMonthGrid();
    cueTray();
  }

  function rectOf(el) {
    if (!el) return null;
    var style = getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden") return null;
    var rect = el.getBoundingClientRect();
    if (rect.width < 0.5 || rect.height < 0.5) return null;
    return rect;
  }

  function boxesHit(a, b) {
    return !(a.right <= b.left + 0.6 || a.left >= b.right - 0.6 || a.bottom <= b.top + 0.6 || a.top >= b.bottom - 0.6);
  }

  function applyChoreLabels(mode) {
    var labels = monthGrid.querySelectorAll(".chore-label");
    for (var i = 0; i < labels.length; i++) {
      var count = Number(labels[i].dataset.count || "0");
      if (mode === "full" || mode === "short" || mode === "count") labels[i].textContent = String(count);
      else labels[i].textContent = "";
    }
  }

  function monthProblems() {
    var cells = monthGrid.querySelectorAll(".cell[data-date]");
    for (var c = 0; c < cells.length; c++) {
      var cell = cells[c];
      var bounds = rectOf(cell);
      if (!bounds) continue;
      var numEl = cell.querySelector(".num");
      if (!numEl || !String(numEl.textContent || "").replace(/\s/g, "")) return true;
      var pieces = [];
      var num = rectOf(numEl);
      var label = rectOf(cell.querySelector(".chore-label"));
      var ticks = rectOf(cell.querySelector(".ticks"));
      var group = rectOf(cell.querySelector(".br"));
      if (num) pieces.push(num);
      if (label) pieces.push(label);
      if (ticks) pieces.push(ticks);
      if (!num) return true;
      var limited = pieces.slice();
      if (group) limited.push(group);
      for (var i = 0; i < limited.length; i++) {
        var piece = limited[i];
        if (piece.left < bounds.left - 1 || piece.right > bounds.right + 1 || piece.top < bounds.top - 1 || piece.bottom > bounds.bottom + 1) return true;
      }
      for (var a = 0; a < pieces.length; a++) {
        for (var b = a + 1; b < pieces.length; b++) {
          if (boxesHit(pieces[a], pieces[b])) return true;
        }
      }
      if (group && num && boxesHit(group, num)) return true;
      if (group && ticks && boxesHit(group, ticks)) return true;
    }
    return false;
  }

  function fitMonthGrid() {
    if (monthView.hidden) return;
    var modes = ["full", "short", "count", "date"];
    for (var i = 0; i < modes.length; i++) {
      monthGrid.dataset.fit = modes[i];
      applyChoreLabels(modes[i]);
      if (!monthProblems()) return;
    }
    monthGrid.dataset.fit = "date";
    applyChoreLabels("date");
  }

  function renderSnackSettings() {
    var root = document.getElementById("snack-settings");
    root.replaceChildren();
    state.snacks.forEach(function (sn, index) {
      var row = document.createElement("div");
      row.className = "snack-row";

      var check = document.createElement("label");
      check.className = "check";
      var box = document.createElement("input");
      box.type = "checkbox";
      box.id = sn.id + "-enabled";
      box.checked = !!sn.enabled;
      box.addEventListener("change", function () {
        sn.enabled = box.checked;
        syncAll();
        renderMonth();
        renderWeek();
        if (state.view === "week") updateStripFromScroll();
      });
      var cap = document.createElement("span");
      cap.textContent = index === 0 ? "4th meal" : "5th meal";
      check.append(box, cap);

      var nameField = document.createElement("label");
      nameField.className = "field";
      var nameCap = document.createElement("span");
      nameCap.textContent = "Name";
      var name = document.createElement("input");
      name.type = "text";
      name.id = sn.id + "-name";
      name.maxLength = 24;
      name.value = sn.name;
      name.setAttribute("autocomplete", "off");
      name.addEventListener("input", function () {
        sn.name = name.value;
        renderMonth();
        renderWeek();
      });
      nameField.append(nameCap, name);

      var posField = document.createElement("label");
      posField.className = "field";
      var posCap = document.createElement("span");
      posCap.textContent = "Position";
      var pos = document.createElement("select");
      pos.id = sn.id + "-after";
      SNACK_AFTER.forEach(function (key) {
        var opt = document.createElement("option");
        opt.value = key;
        opt.textContent = SNACK_AFTER_LAB[key];
        pos.appendChild(opt);
      });
      pos.value = sn.after;
      pos.addEventListener("change", function () {
        sn.after = pos.value;
        syncAll();
        renderMonth();
        renderWeek();
      });
      posField.append(posCap, pos);

      row.append(check, nameField, posField);
      root.appendChild(row);
    });
  }

  function profileSelect(current, onChange) {
    var sel = document.createElement("select");
    sel.className = "choice";
    var none = document.createElement("option");
    none.value = "";
    none.textContent = "Assign: none";
    sel.appendChild(none);
    state.profiles.forEach(function (profile) {
      var opt = document.createElement("option");
      opt.value = profile.id;
      opt.textContent = profile.name;
      sel.appendChild(opt);
    });
    sel.value = current || "";
    sel.addEventListener("change", function () { onChange(sel.value || null); });
    return sel;
  }

  function ownedChore(chore) {
    var day = chore.origin && plan[chore.origin];
    if (!day) return null;
    var found = null;
    (day.chores || []).forEach(function (item) {
      if (item.id === chore.id) found = item;
    });
    return found;
  }

  function isDone(chore, iso) {
    var item = ownedChore(chore) || chore;
    return !!(item.doneByDate && item.doneByDate[iso]);
  }

  function markDone(chore, iso, done) {
    var item = ownedChore(chore);
    if (!item) return;
    if (!item.doneByDate) item.doneByDate = {};
    if (done) item.doneByDate[iso] = true;
    else delete item.doneByDate[iso];
  }

  function setChoreDone(chore, iso, done) {
    markDone(chore, iso, done);
    renderWeek();
  }

  function setChoreProfile(chore, id) {
    var item = ownedChore(chore);
    if (item) item.profileId = id;
    renderMonth();
    renderWeek();
  }

  function repeatSelect(chore) {
    var sel = document.createElement("select");
    sel.className = "choice";
    sel.id = "repeat-" + chore.id;
    [["", "Repeat: once"], ["daily", "Daily"], ["weekly", "Weekly"], ["monthly", "Monthly"]].forEach(function (pair) {
      var opt = document.createElement("option");
      opt.value = pair[0];
      opt.textContent = pair[1];
      sel.appendChild(opt);
    });
    sel.value = chore.repeat || "";
    sel.setAttribute("aria-label", "Repeat " + chore.name);
    sel.addEventListener("change", function () {
      var item = ownedChore(chore);
      if (item) {
        item.repeat = sel.value || null;
        if (!item.origin) item.origin = state.popupDate;
      }
      syncAll();
      renderMonth();
      renderWeek();
      if (state.popupDate) fillPopup(state.popupDate, "view");
    });
    return sel;
  }

  function renderOptions() {
    var root = document.getElementById("option-settings");
    root.replaceChildren();
    [
      ["multi", "Several meals in one slot"],
      ["repeat", "Repeating chores"],
      ["profiles", "Profiles and assignment"],
      ["checks", "Checklists"],
      ["times", "Set meal times"],
      ["followWeek", "Grocery week follows calendar"]
    ].forEach(function (row) {
      var label = document.createElement("label");
      label.className = "toggle";
      var input = document.createElement("input");
      input.type = "checkbox";
      input.id = "toggle-" + row[0];
      input.checked = !!state.toggles[row[0]];
      input.addEventListener("change", function () {
        state.toggles[row[0]] = input.checked;
        if (row[0] === "followWeek" && !input.checked && !state.groceryCursor) {
          state.groceryCursor = calendarWeekSunday();
        }
        syncAll();
        renderMonth();
        renderWeek();
        renderGroceries();
        renderOptions();
        renderTimes();
        renderProfiles();
        renderLibraries();
      });
      var span = document.createElement("span");
      span.textContent = row[1];
      label.append(input, span);
      root.appendChild(label);
    });
  }

  function renderTimes() {
    var root = document.getElementById("time-settings");
    root.replaceChildren();
    if (!state.toggles.times) return;
    var heading = document.createElement("p");
    heading.className = "up";
    heading.textContent = "Meal times";
    root.appendChild(heading);
    enabledSlots().forEach(function (slot) {
      var field = document.createElement("label");
      field.className = "field";
      var cap = document.createElement("span");
      cap.textContent = slotLabel(slot);
      var input = document.createElement("input");
      input.type = "time";
      input.id = "time-" + slot;
      input.value = slotTime(slot);
      input.addEventListener("change", function () {
        state.slotTimes[slot] = input.value || slotTime(slot);
        syncAll();
        renderMonth();
        renderWeek();
      });
      field.append(cap, input);
      root.appendChild(field);
    });
  }

  function renderProfiles() {
    var root = document.getElementById("profile-settings");
    root.replaceChildren();
    if (!state.toggles.profiles) return;
    var heading = document.createElement("p");
    heading.className = "up";
    heading.textContent = "Profiles";
    root.appendChild(heading);
    state.profiles.forEach(function (profile) {
      var field = document.createElement("label");
      field.className = "field";
      var cap = document.createElement("span");
      cap.textContent = "Name";
      var input = document.createElement("input");
      input.type = "text";
      input.id = "profile-" + profile.id;
      input.maxLength = 24;
      input.value = profile.name;
      input.setAttribute("autocomplete", "off");
      input.addEventListener("input", function () {
        profile.name = input.value;
        renderMonth();
        renderWeek();
      });
      field.append(cap, input);
      root.appendChild(field);
    });
    var add = document.createElement("button");
    add.type = "button";
    add.className = "add-btn";
    add.id = "profile-add";
    add.textContent = "Add profile";
    add.addEventListener("click", function () {
      state.profiles.push({ id: nextId("p"), name: "Taylor" });
      renderProfiles();
    });
    root.appendChild(add);
  }

  function showScreen(name, detailId) {
    state.swallowClick = true;
    state.screen = name;
    if (detailId) state.detailId = detailId;
    else if (name !== "meal" && name !== "chore") state.detailId = null;
    var home = document.getElementById("settings-home");
    var general = document.getElementById("settings-general");
    var panel = document.getElementById("settings-panel");
    var title = document.getElementById("settings-title");
    home.hidden = true;
    general.hidden = name !== "general";
    panel.hidden = name === "home" || name === "general";
    document.getElementById("settings-tools").hidden = name !== "meals" && name !== "chores";
    document.getElementById("meal-add").hidden = name !== "meals";
    document.getElementById("chore-add").hidden = name !== "chores";
    var libKind = name === "meals" || name === "meal" ? "meals" : (name === "chores" || name === "chore" ? "chores" : "");
    if (libKind !== state.libKind) {
      state.libKind = libKind;
      state.libQuery = "";
    }
    var libQ = document.getElementById("lib-q");
    libQ.value = state.libQuery;
    libQ.placeholder = "Search " + (libKind || "meals");
    libQ.setAttribute("aria-label", "Search " + (libKind || "meals"));
    state.armedDelete = null;
    var tab = "general";
    if (name === "meals" || name === "meal") tab = "meals";
    else if (name === "chores" || name === "chore") tab = "chores";
    ["general", "meals", "chores"].forEach(function (key) {
      var btn = document.getElementById("settings-go-" + key);
      var on = key === tab;
      btn.setAttribute("aria-selected", on ? "true" : "false");
      if (on) btn.setAttribute("aria-current", "page");
      else btn.removeAttribute("aria-current");
    });
    var titles = {
      home: "Settings",
      meals: "Meals",
      chores: "Chores",
      general: "General",
      meal: "Meal",
      chore: "Chore",
      units: "Units and estimates"
    };
    title.textContent = titles[name] || "Settings";
    if (name === "meals" || name === "meal") renderMealLibrary();
    if (name === "chores" || name === "chore") renderChoreLibrary();
    if (name === "units") renderUnits();
    if (name !== "meal" && name !== "chore") {
      var note = document.getElementById("library-note");
      note.hidden = true;
      note.classList.remove("done");
      note.textContent = "";
    }
  }

  function paintLink(meal) {
    var check = linkCheck(meal.link);
    var err = document.getElementById("meal-link-error");
    var box = document.getElementById("meal-link-preview");
    if (!err || !box) return;
    err.hidden = check.empty || check.ok;
    box.replaceChildren();
    if (!check.ok) return;
    var link = document.createElement("a");
    link.href = check.href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = check.href;
    box.appendChild(link);
  }

  function textField(label, id, value, onInput) {
    var field = document.createElement("label");
    field.className = "field";
    var cap = document.createElement("span");
    cap.textContent = label;
    var input = document.createElement("input");
    input.type = "text";
    input.id = id;
    input.value = value == null ? "" : String(value);
    input.setAttribute("autocomplete", "off");
    input.addEventListener("input", function () { onInput(input.value); });
    field.append(cap, input);
    return field;
  }

  function renderMealLibrary() {
    var root = document.getElementById("settings-panel-body");
    if (!root) return;
    state.armedDelete = null;
    state.openSwipe = null;
    root.replaceChildren();
    if (state.screen === "meals") {
      var mealHits = libraryMatches(library.meals);
      if (!mealHits.length) root.appendChild(libraryNone("meals"));
      mealHits.forEach(function (meal) {
        root.appendChild(libItem(meal, "meal"));
      });
      return;
    }
    var meal = null;
    for (var i = 0; i < library.meals.length; i++) {
      if (library.meals[i].id === state.detailId) meal = library.meals[i];
    }
    if (!meal) return;
    var name = document.createElement("textarea");
    name.className = "meal-name";
    name.rows = 2;
    name.id = "meal-name-" + meal.id;
    name.value = meal.name;
    name.setAttribute("aria-label", "Name");
    name.addEventListener("change", function () {
      var previous = meal.name;
      var next = name.value.replace(/^\s+|\s+$/g, "") || previous;
      meal.name = next;
      name.value = next;
      Object.keys(plan).forEach(function (iso) {
        ["breakfast", "lunch", "dinner", "snack1", "snack2"].forEach(function (slot) {
          (plan[iso][slot] || []).forEach(function (item) {
            if (item.mealId === meal.id || item.name === previous) {
              item.name = next;
              item.mealId = meal.id;
            }
          });
        });
      });
      syncAll();
      renderTray();
      renderMonth();
      renderWeek();
      renderGroceries();
    });
    var nameField = document.createElement("label");
    nameField.className = "field";
    var nameCap = document.createElement("span");
    nameCap.textContent = "Name";
    nameField.append(nameCap, name);
    root.appendChild(nameField);
    var desc = document.createElement("textarea");
    desc.className = "meal-name";
    desc.rows = 2;
    desc.id = "meal-desc-" + meal.id;
    desc.value = meal.description || "";
    desc.setAttribute("aria-label", "Description");
    desc.addEventListener("input", function () { meal.description = desc.value; });
    var descField = document.createElement("label");
    descField.className = "field";
    var descCap = document.createElement("span");
    descCap.textContent = "Description";
    descField.append(descCap, desc);
    root.appendChild(descField);
    var link = document.createElement("input");
    link.type = "text";
    link.id = "meal-link-" + meal.id;
    link.value = meal.link || "";
    link.setAttribute("aria-label", "Recipe or video link");
    link.setAttribute("placeholder", "https://…");
    link.setAttribute("autocomplete", "off");
    link.addEventListener("input", function () {
      meal.link = link.value;
      paintLink(meal);
    });
    var linkField = document.createElement("label");
    linkField.className = "field";
    var linkCap = document.createElement("span");
    linkCap.textContent = "Recipe or video link";
    linkField.append(linkCap, link);
    root.appendChild(linkField);
    var err = document.createElement("p");
    err.id = "meal-link-error";
    err.className = "note";
    err.textContent = "Link must start with http:// or https://";
    root.appendChild(err);
    var preview = document.createElement("p");
    preview.id = "meal-link-preview";
    preview.className = "link-preview";
    root.appendChild(preview);
    paintLink(meal);
    var ingHead = document.createElement("p");
    ingHead.className = "up";
    ingHead.textContent = "Ingredients";
    root.appendChild(ingHead);
    if (state.toggles.profiles) {
      var prof = document.createElement("label");
      prof.className = "field";
      var pcap = document.createElement("span");
      pcap.textContent = "Default profile";
      prof.appendChild(pcap);
      prof.appendChild(profileSelect(meal.defaultProfile, function (id) {
        meal.defaultProfile = id;
      }));
      root.appendChild(prof);
    }
    meal.ingredients.forEach(function (item, index) {
      var ingBlock = document.createElement("div");
      ingBlock.className = "ing-block";
      var iname = document.createElement("input");
      iname.type = "text";
      iname.className = "ing-name";
      iname.id = "ing-" + meal.id + "-" + index + "-name";
      iname.value = item.name;
      iname.setAttribute("aria-label", "Ingredient");
      iname.addEventListener("input", function () { item.name = iname.value; renderGroceries(); });
      var meta = document.createElement("div");
      meta.className = "ing-meta";
      var qty = document.createElement("input");
      qty.type = "text";
      qty.id = "ing-" + meal.id + "-" + index + "-qty";
      qty.value = String(item.qty);
      qty.setAttribute("aria-label", "Quantity");
      qty.addEventListener("input", function () { item.qty = Number(qty.value) || 0; renderGroceries(); });
      var unit = document.createElement("input");
      unit.type = "text";
      unit.id = "ing-" + meal.id + "-" + index + "-unit";
      unit.value = item.unit;
      unit.setAttribute("aria-label", "Unit");
      unit.addEventListener("input", function () { item.unit = unit.value; renderGroceries(); });
      var store = document.createElement("select");
      store.id = "ing-" + meal.id + "-" + index + "-store";
      store.setAttribute("aria-label", "Store");
      var blank = document.createElement("option");
      blank.value = "";
      blank.textContent = "Unassigned";
      store.appendChild(blank);
      STORES.forEach(function (storeName) {
        var opt = document.createElement("option");
        opt.value = storeName;
        opt.textContent = storeName;
        store.appendChild(opt);
      });
      store.value = item.store && STORES.indexOf(item.store) >= 0 ? item.store : "";
      store.addEventListener("change", function () {
        item.store = store.value;
        renderGroceries();
      });
      var remove = document.createElement("button");
      remove.type = "button";
      remove.className = "tiny";
      remove.id = "ing-remove-" + meal.id + "-" + index;
      remove.textContent = "Remove";
      remove.addEventListener("click", function () {
        meal.ingredients.splice(index, 1);
        renderMealLibrary();
        renderGroceries();
      });
      meta.append(qty, unit, store);
      ingBlock.append(iname, meta, remove);
      root.appendChild(ingBlock);
    });
    var addIng = document.createElement("button");
    addIng.type = "button";
    addIng.className = "tiny";
    addIng.id = "ing-add-" + meal.id;
    addIng.textContent = "Add ingredient";
    addIng.addEventListener("click", function () {
      meal.ingredients.push(ing("new item", 1, "", ""));
      renderMealLibrary();
      renderGroceries();
    });
    root.appendChild(addIng);
    var del = document.createElement("button");
    del.type = "button";
    del.className = "tiny danger";
    del.id = "meal-delete-" + meal.id;
    del.textContent = "Delete meal";
    del.dataset.label = "Delete meal";
    del.addEventListener("click", function () {
      var notes = mealPlacementNotes(meal);
      if (notes.length) {
        blockLibraryDelete(meal.name + " is on " + notes.join(", ") + " — remove it there first");
        return;
      }
      if (!armDelete(del, meal.id)) return;
      library.meals = library.meals.filter(function (item) { return item.id !== meal.id; });
      renderTray();
      renderGroceries();
      showScreen("meals");
    });
    root.appendChild(del);
  }

  function renderChoreLibrary() {
    var root = document.getElementById("settings-panel-body");
    if (!root) return;
    state.armedDelete = null;
    state.openSwipe = null;
    root.replaceChildren();
    if (state.screen === "chores") {
      var choreHits = libraryMatches(library.chores);
      if (!choreHits.length) root.appendChild(libraryNone("chores"));
      choreHits.forEach(function (chore) {
        root.appendChild(libItem(chore, "chore"));
      });
      return;
    }
    var chore = null;
    for (var i = 0; i < library.chores.length; i++) {
      if (library.chores[i].id === state.detailId) chore = library.chores[i];
    }
    if (!chore) return;
    var name = document.createElement("input");
    name.type = "text";
    name.id = "chore-name-" + chore.id;
    name.value = chore.name;
    name.setAttribute("aria-label", "Name");
    name.addEventListener("change", function () {
      var previous = chore.name;
      var next = name.value.replace(/^\s+|\s+$/g, "") || previous;
      chore.name = next;
      name.value = next;
      Object.keys(plan).forEach(function (iso) {
        (plan[iso].chores || []).forEach(function (item) {
          if (item.name === previous) item.name = next;
        });
      });
      renderTray();
      renderMonth();
      renderWeek();
      syncAll();
    });
    var choreNameField = document.createElement("label");
    choreNameField.className = "field";
    var choreNameCap = document.createElement("span");
    choreNameCap.textContent = "Name";
    choreNameField.append(choreNameCap, name);
    root.appendChild(choreNameField);
    var desc = document.createElement("textarea");
    desc.className = "meal-name";
    desc.rows = 2;
    desc.id = "chore-desc-" + chore.id;
    desc.value = chore.description || "";
    desc.setAttribute("aria-label", "Description");
    desc.addEventListener("input", function () { chore.description = desc.value; });
    var choreDescField = document.createElement("label");
    choreDescField.className = "field";
    var choreDescCap = document.createElement("span");
    choreDescCap.textContent = "Description";
    choreDescField.append(choreDescCap, desc);
    root.appendChild(choreDescField);
    if (state.toggles.profiles) {
      var prof = document.createElement("label");
      prof.className = "field";
      var pcap = document.createElement("span");
      pcap.textContent = "Default profile";
      prof.appendChild(pcap);
      prof.appendChild(profileSelect(chore.defaultProfile, function (id) {
        chore.defaultProfile = id;
      }));
      root.appendChild(prof);
    }
    var del = document.createElement("button");
    del.type = "button";
    del.className = "tiny danger";
    del.id = "chore-delete-" + chore.id;
    del.textContent = "Delete chore";
    del.dataset.label = "Delete chore";
    del.addEventListener("click", function () {
      var notes = chorePlacementNotes(chore);
      if (notes.length) {
        blockLibraryDelete(chore.name + " is on " + notes.join(", ") + " — remove it there first");
        return;
      }
      if (!armDelete(del, chore.id)) return;
      library.chores = library.chores.filter(function (item) { return item.id !== chore.id; });
      renderTray();
      showScreen("chores");
    });
    root.appendChild(del);
  }

  // One card in the Meals or Chores list. Swipe left to show Edit and Delete,
  // swipe all the way across to delete, like Mail. Swipe right or tap to close.
  var SWIPE_REVEAL = 152;
  function libItem(item, kind) {
    var wrap = document.createElement("div");
    wrap.className = "lib-item";
    wrap.dataset.id = item.id;
    var actions = document.createElement("div");
    actions.className = "lib-actions";
    actions.setAttribute("aria-hidden", "true");
    actions.inert = true;
    var edit = document.createElement("button");
    edit.type = "button";
    edit.className = "lib-edit";
    edit.id = kind + "-edit-" + item.id;
    edit.textContent = "Edit";
    edit.addEventListener("click", function () { showScreen(kind, item.id); });
    var del = document.createElement("button");
    del.type = "button";
    del.className = "lib-del";
    del.id = kind + "-swipe-delete-" + item.id;
    del.textContent = "Delete";
    del.addEventListener("click", function () { swipeDelete(item, kind, wrap); });
    actions.append(edit, del);
    var row = document.createElement("div");
    row.className = "lib-row";
    row.appendChild(starButton(item));
    var open = document.createElement("button");
    open.type = "button";
    open.className = "name-btn";
    open.id = kind + "-open-" + item.id;
    open.textContent = item.name;
    open.addEventListener("click", function () {
      if (wrap.classList.contains("open")) { setSwipe(wrap, 0); return; }
      showScreen(kind, item.id);
    });
    row.appendChild(open);
    wrap.append(actions, row);
    swipeable(wrap, row, function () { swipeDelete(item, kind, wrap); });
    return wrap;
  }

  function setSwipe(wrap, offset, live) {
    var row = wrap.querySelector(".lib-row");
    var actions = wrap.querySelector(".lib-actions");
    var full = offset <= -Math.max(SWIPE_REVEAL + 40, wrap.clientWidth * 0.6);
    wrap.classList.toggle("live", !!live);
    wrap.classList.toggle("full", full);
    row.style.transform = offset ? "translateX(" + offset + "px)" : "";
    actions.style.width = offset ? (12 - offset) + "px" : "";
    var open = !live && offset < 0;
    wrap.classList.toggle("open", open);
    actions.inert = !open;
    if (open) actions.removeAttribute("aria-hidden");
    else actions.setAttribute("aria-hidden", "true");
    if (open) {
      if (state.openSwipe && state.openSwipe !== wrap && state.openSwipe.isConnected) setSwipe(state.openSwipe, 0);
      state.openSwipe = wrap;
    } else if (state.openSwipe === wrap && !live) {
      state.openSwipe = null;
    }
  }

  function swipeable(wrap, row, onFull) {
    var start = null;
    row.addEventListener("pointerdown", function (e) {
      if (e.button !== 0) return;
      if (state.openSwipe && state.openSwipe !== wrap && state.openSwipe.isConnected) setSwipe(state.openSwipe, 0);
      start = { x: e.clientX, y: e.clientY, id: e.pointerId, base: wrap.classList.contains("open") ? -SWIPE_REVEAL : 0, moving: false, offset: 0 };
    });
    row.addEventListener("pointermove", function (e) {
      if (!start || e.pointerId !== start.id) return;
      var dx = e.clientX - start.x;
      var dy = e.clientY - start.y;
      if (!start.moving) {
        if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { start = null; return; }
        if (Math.abs(dx) < 10) return;
        start.moving = true;
        try { row.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ }
      }
      e.preventDefault();
      start.offset = Math.max(-wrap.clientWidth, Math.min(0, start.base + dx));
      setSwipe(wrap, start.offset, true);
    });
    function finish(e) {
      if (!start || e.pointerId !== start.id) return;
      var was = start;
      start = null;
      if (!was.moving) return;
      wrap.dataset.swiped = "1";
      setTimeout(function () { delete wrap.dataset.swiped; }, 0);
      if (e.type === "pointerup" && wrap.classList.contains("full")) {
        // Let the card finish sliding out, and let this touch end, before the list redraws.
        try { row.releasePointerCapture(e.pointerId); } catch (err) { /* already released */ }
        wrap.classList.remove("live");
        row.style.transform = "translateX(" + -wrap.clientWidth + "px)";
        setTimeout(onFull, 180);
        return;
      }
      setSwipe(wrap, was.offset < -SWIPE_REVEAL / 2 ? -SWIPE_REVEAL : 0);
    }
    row.addEventListener("pointerup", finish);
    row.addEventListener("pointercancel", finish);
    // A swipe must not also count as a tap on the name.
    row.addEventListener("click", function (e) {
      if (wrap.dataset.swiped) { e.stopPropagation(); e.preventDefault(); }
    }, true);
  }

  // Delete straight from the list. Something still on the plan is refused, as
  // on the detail page. A swipe delete can be undone from the note above the list.
  function swipeDelete(item, kind, wrap) {
    var listName = kind === "meal" ? "meals" : "chores";
    var notes = kind === "meal" ? mealPlacementNotes(item) : chorePlacementNotes(item);
    if (notes.length) {
      setSwipe(wrap, 0);
      blockLibraryDelete(item.name + " is on " + notes.join(", ") + " — remove it there first");
      return;
    }
    var index = library[listName].indexOf(item);
    if (index < 0) return;
    library[listName].splice(index, 1);
    state.openSwipe = null;
    renderTray();
    if (kind === "meal") { renderGroceries(); renderMealLibrary(); } else renderChoreLibrary();
    var note = document.getElementById("library-note");
    var undo = document.createElement("button");
    undo.type = "button";
    undo.id = "lib-undo";
    undo.className = "tiny";
    undo.textContent = "Undo";
    undo.addEventListener("click", function () {
      library[listName].splice(Math.min(index, library[listName].length), 0, item);
      note.hidden = true;
      note.classList.remove("done");
      note.replaceChildren();
      renderTray();
      if (kind === "meal") { renderGroceries(); renderMealLibrary(); } else renderChoreLibrary();
      announce(item.name + " restored");
    });
    note.replaceChildren(document.createTextNode("Deleted " + item.name + ". "), undo);
    note.classList.add("done");
    note.hidden = false;
    announce("Deleted " + item.name);
  }

  // The search bar above the Meals and Chores lists filters them as you type.
  function libraryMatches(list) {
    var q = String(state.libQuery || "").replace(/^\s+|\s+$/g, "").toLowerCase();
    if (!q) return list;
    return list.filter(function (item) {
      return String(item.name).toLowerCase().indexOf(q) >= 0 ||
        String(item.description || "").toLowerCase().indexOf(q) >= 0;
    });
  }

  function libraryNone(noun) {
    var p = document.createElement("p");
    p.className = "none";
    p.id = "lib-none";
    p.textContent = state.libQuery ? "No " + noun + " match “" + state.libQuery + "”." : "No " + noun + " yet.";
    return p;
  }

  // First tap asks, second tap deletes. No browser pop-up.
  function armDelete(button, id) {
    if (state.armedDelete === id) {
      state.armedDelete = null;
      return true;
    }
    state.armedDelete = id;
    button.textContent = "Tap again to delete";
    button.classList.add("armed");
    announce("Tap again to delete");
    clearTimeout(state.armTimer);
    state.armTimer = setTimeout(function () {
      if (state.armedDelete !== id) return;
      state.armedDelete = null;
      if (button.isConnected) {
        button.textContent = button.dataset.label || button.textContent;
        button.classList.remove("armed");
      }
    }, 4000);
    return false;
  }

  function newMeal() {
    var meal = {
      id: nextId("m"),
      name: "New meal",
      ingredients: [],
      defaultProfile: null,
      description: "",
      link: "",
      favorite: false,
      tray: true
    };
    library.meals.push(meal);
    renderTray();
    return meal;
  }

  function newChore() {
    var chore = {
      id: nextId("ch"),
      name: "New chore",
      defaultProfile: null,
      description: "",
      favorite: false
    };
    library.chores.push(chore);
    renderTray();
    return chore;
  }

  function focusNewName(id) {
    setTimeout(function () {
      var field = document.getElementById(id);
      if (!field) return;
      field.focus();
      try { field.select(); } catch (err) { /* not a text field */ }
    }, 0);
  }

  function renderLibraries() {
    if (state.screen === "meals" || state.screen === "meal") renderMealLibrary();
    if (state.screen === "chores" || state.screen === "chore") renderChoreLibrary();
    if (state.screen === "units") renderUnits();
  }

  function keySlug(key) {
    return String(key || "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "item";
  }

  function knownKeys() {
    var seen = {};
    var keys = [];
    function add(key) {
      if (!key || seen[key]) return;
      seen[key] = true;
      keys.push(key);
    }
    Object.keys(state.purchase).forEach(add);
    library.meals.forEach(function (meal) {
      (meal.ingredients || []).forEach(function (item) { add(ingredientKey(item.name)); });
    });
    return keys;
  }

  function setConversion(rule, unitKey, raw) {
    var text = String(raw == null ? "" : raw).replace(/^\s+|\s+$/g, "");
    if (!text) {
      delete rule.conversions[unitKey];
      return;
    }
    var amount = Number(text);
    if (!amount || amount <= 0) return;
    rule.conversions[unitKey] = amount;
  }

  function renderUnits() {
    var root = document.getElementById("settings-panel-body");
    if (!root) return;
    root.replaceChildren();
    var intro = document.createElement("p");
    intro.className = "sub";
    intro.textContent = "Example estimates in CAD per purchase unit. Not live or current prices.";
    root.appendChild(intro);
    knownKeys().forEach(function (key) {
      var rule = ensureRule(key);
      var block = document.createElement("div");
      block.className = "lib-block";
      var title = document.createElement("p");
      title.className = "up";
      title.textContent = key;
      block.appendChild(title);
      block.appendChild(textField("Purchase unit", "pu-" + keySlug(key), rule.unit, function (value) {
        rule.unit = value;
        renderGroceries();
      }));
      block.appendChild(textField("Grams per purchase", "conv-" + keySlug(key) + "-g", rule.conversions.g || "", function (value) {
        setConversion(rule, "g", value);
        renderGroceries();
      }));
      block.appendChild(textField("Each per purchase", "conv-" + keySlug(key) + "-each", rule.conversions[""] || "", function (value) {
        setConversion(rule, "", value);
        renderGroceries();
      }));
      [
        ["Real Canadian Superstore", "ss"],
        ["T&T Supermarket", "tt"],
        ["Costco", "co"]
      ].forEach(function (pair) {
        block.appendChild(textField(pair[0] + " estimate", "est-" + keySlug(key) + "-" + pair[1], rule.estimates[pair[0]] == null ? "" : String(rule.estimates[pair[0]]), function (value) {
          var text = String(value).replace(/^\s+|\s+$/g, "");
          if (!text) rule.estimates[pair[0]] = null;
          else {
            var number = Number(text);
            rule.estimates[pair[0]] = isNaN(number) ? null : Math.round(number * 100) / 100;
          }
          renderGroceries();
        }));
      });
      root.appendChild(block);
    });
  }

  function paintGrand(cents, count) {
    var amt = document.getElementById("groc-total-amt");
    if (!amt) return;
    amt.textContent = count ? "≈ " + money(cents / 100) : "—";
  }

  function renderGroceries() {
    var root = document.getElementById("groceries");
    if (!root || root.hidden) return;
    var active = document.activeElement;
    var activeId = active && active.id ? active.id : "";
    var selStart = active && typeof active.selectionStart === "number" ? active.selectionStart : null;
    var model = groceryModel(groceryStart());
    document.getElementById("groceries-week").textContent = weekTitle(model.start);
    var body = document.getElementById("groceries-body");
    body.replaceChildren();
    if (!model.lines.length) {
      var none = document.createElement("p");
      none.className = "none";
      none.textContent = "No meals in this week.";
      body.appendChild(none);
      paintGrand(0, 0);
      return;
    }
    var missing = 0;
    var grandCents = 0;
    var grandCount = 0;
    model.groups.forEach(function (group) {
      var head = document.createElement("button");
      head.type = "button";
      head.className = "ghead gbar";
      head.dataset.store = group.store;
      var open = state.storeOpen[group.store] !== false;
      head.setAttribute("aria-expanded", open ? "true" : "false");
      var chev = document.createElement("span");
      chev.className = "chev";
      chev.innerHTML = ICON.chevron;
      var name = document.createElement("span");
      name.className = "nm";
      name.textContent = group.store;
      var cnt = document.createElement("span");
      cnt.className = "cnt";
      var itemCount = group.items.length;
      cnt.textContent = itemCount === 1 ? "1 item" : itemCount + " items";
      var gap = document.createElement("span");
      gap.className = "sp";
      var tot = document.createElement("span");
      tot.className = "tot";
      head.append(chev, name, cnt, gap, tot);
      head.addEventListener("click", function () {
        state.storeOpen[group.store] = !open;
        renderGroceries();
      });
      body.appendChild(head);
      var subCents = 0;
      var subCount = 0;
      group.items.forEach(function (item) {
        var cents = null;
        if (item.purchaseQty != null) {
          var estimate = estimateValue(item.key, item.store);
          if (estimate != null) cents = Math.round(estimate * 100) * item.purchaseQty;
        }
        if (cents == null) missing += 1;
        else { subCents += cents; subCount += 1; grandCents += cents; grandCount += 1; }
        if (!open) return;
        var row = document.createElement("div");
        row.className = "grow";
        row.dataset.store = group.store;
        row.dataset.key = item.key;
        if (state.toggles.checks) {
          var box = document.createElement("input");
          box.type = "checkbox";
          box.className = "gtick";
          var tickId = model.start + "|" + item.key;
          box.checked = !!state.groceryDone[tickId];
          box.setAttribute("aria-label", "Got " + item.name);
          box.addEventListener("change", function () {
            state.groceryDone[tickId] = box.checked;
          });
          row.appendChild(box);
        }
        var main = document.createElement("div");
        main.className = "gmain";
        var name = document.createElement("span");
        name.className = "gname";
        name.textContent = item.name + " — " + item.qtyText;
        main.appendChild(name);
        if (item.recipeText && /[a-z]/i.test(item.recipeText) && item.recipeText !== item.qtyText) {
          var recipe = document.createElement("span");
          recipe.className = "grecipe";
          recipe.textContent = item.recipeText;
          main.appendChild(recipe);
        }
        var cost = document.createElement("span");
        cost.className = "gcost";
        cost.textContent = cents == null ? "No estimate" : money(cents / 100);
        main.appendChild(cost);
        if (item.cue) {
          var cue = document.createElement("span");
          cue.className = "gcue";
          cue.textContent = item.cue;
          main.appendChild(cue);
        }
        row.appendChild(main);
        var move = document.createElement("select");
        move.className = "gmove";
        move.id = "store-" + keySlug(item.key);
        move.setAttribute("aria-label", "Store for " + item.name);
        var STORE_SHORT = {
          "Costco": "Costco",
          "Real Canadian Superstore": "Superstore",
          "T&T Supermarket": "T&T",
          "Unassigned": "Unassigned"
        };
        STORES.concat(["Unassigned"]).forEach(function (storeName) {
          var opt = document.createElement("option");
          opt.value = storeName;
          opt.textContent = STORE_SHORT[storeName] || storeName;
          move.appendChild(opt);
        });
        move.value = item.store;
        move.addEventListener("change", function () {
          state.storeMap[item.key] = move.value;
          state.storeOpen[move.value] = true;
          renderGroceries();
        });
        row.appendChild(move);
        var edit = document.createElement("button");
        edit.type = "button";
        edit.className = "gedit";
        edit.id = "gedit-" + keySlug(item.key);
        edit.textContent = state.groceryEdit[item.key] ? "Done" : "Edit";
        edit.setAttribute("aria-expanded", state.groceryEdit[item.key] ? "true" : "false");
        edit.addEventListener("click", function () {
          state.groceryEdit[item.key] = !state.groceryEdit[item.key];
          renderGroceries();
        });
        row.appendChild(edit);
        body.appendChild(row);
        if (!state.groceryEdit[item.key]) return;
        var editor = document.createElement("div");
        editor.className = "geditor";
        var rule = ensureRule(item.key);
        editor.appendChild(textField("Purchase unit", "row-unit-" + keySlug(item.key), rule.unit, function (value) {
          rule.unit = value;
          renderGroceries();
        }));
        editor.appendChild(textField("Grams per purchase", "row-g-" + keySlug(item.key), rule.conversions.g || "", function (value) {
          setConversion(rule, "g", value);
          renderGroceries();
        }));
        editor.appendChild(textField("Each per purchase", "row-each-" + keySlug(item.key), rule.conversions[""] || "", function (value) {
          setConversion(rule, "", value);
          renderGroceries();
        }));
        if (item.store !== "Unassigned") {
          editor.appendChild(textField("Estimate at this store", "row-est-" + keySlug(item.key), rule.estimates[item.store] == null ? "" : String(rule.estimates[item.store]), function (value) {
            var text = String(value).replace(/^\s+|\s+$/g, "");
            if (!text) rule.estimates[item.store] = null;
            else {
              var number = Number(text);
              rule.estimates[item.store] = isNaN(number) ? null : Math.round(number * 100) / 100;
            }
            renderGroceries();
          }));
        }
        body.appendChild(editor);
      });
      tot.textContent = subCount ? "≈ " + money(subCents / 100) : "—";
      var priceTalk = subCount ? "about " + money(subCents / 100) : "no estimate";
      var countTalk = itemCount === 1 ? "1 item" : itemCount + " items";
      head.setAttribute("aria-label", group.store + ", " + countTalk + ", " + priceTalk);
    });
    paintGrand(grandCents, grandCount);
    if (missing) {
      var note = document.createElement("p");
      note.id = "groc-missing";
      note.className = "gnote";
      note.textContent = missing === 1 ? "1 item has no estimate" : missing + " items have no estimate";
      body.appendChild(note);
    }
    if (activeId) {
      var next = document.getElementById(activeId);
      if (next) {
        next.focus();
        if (selStart != null && next.setSelectionRange) {
          try { next.setSelectionRange(selStart, selStart); } catch (err) { /* number inputs */ }
        }
      }
    }
  }

  function syncAll() {
    var seen = {};
    var dt = parseISO(state.rangeStart);
    var end = parseISO(state.rangeEnd);
    for (; dt <= end; dt = addDays(dt, 1)) {
      var iso = isoOf(dt);
      seen[iso] = true;
      syncDay(iso);
    }
    Object.keys(plan).forEach(function (iso) {
      if (!seen[iso]) syncDay(iso);
    });
  }

  function applyTheme(key) {
    if (!THEME_KEYS[key]) key = "oat";
    state.theme = key;
    document.documentElement.dataset.theme = key;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", getComputedStyle(document.documentElement).getPropertyValue("--canvas").replace(/\s/g, ""));
    var tiles = document.querySelectorAll("#theme-picker [data-theme-key]");
    for (var i = 0; i < tiles.length; i++) {
      var on = tiles[i].getAttribute("data-theme-key") === key;
      tiles[i].setAttribute("aria-checked", on ? "true" : "false");
    }
  }

  document.getElementById("lib-q").addEventListener("input", function (e) {
    state.libQuery = e.target.value;
    if (state.screen === "meals") renderMealLibrary();
    if (state.screen === "chores") renderChoreLibrary();
  });
  onPress("meal-add", function () {
    var meal = newMeal();
    showScreen("meal", meal.id);
    focusNewName("meal-name-" + meal.id);
  });
  onPress("chore-add", function () {
    var chore = newChore();
    showScreen("chore", chore.id);
    focusNewName("chore-name-" + chore.id);
  });
  onPress("tray-add", function () {
    var item = state.tray === "meal" ? newMeal() : newChore();
    var screen = state.tray === "meal" ? "meal" : "chore";
    if (state.panel === "settings") showScreen(screen, item.id);
    else {
      state.screen = screen;
      state.detailId = item.id;
      showSettings();
    }
    focusNewName(screen + "-name-" + item.id);
  });
  onPress("tray-search", function () {
    state.searchOpen = !state.searchOpen;
    document.getElementById("tray-find").hidden = !state.searchOpen;
    document.getElementById("tray-search").setAttribute("aria-pressed", state.searchOpen ? "true" : "false");
    if (!state.searchOpen) state.query = "";
    document.getElementById("tray-q").value = state.query;
    renderTray();
    if (state.searchOpen) document.getElementById("tray-q").focus();
  });
  document.getElementById("tray-q").addEventListener("input", function (e) {
    state.query = e.target.value;
    trayCards.scrollTop = 0;
    renderTray();
  });
  onPress("tray-q-clear", function () {
    state.query = "";
    var q = document.getElementById("tray-q");
    q.value = "";
    renderTray();
    q.focus();
  });
  (function () {
    var bar = document.getElementById("tray-bar");
    var dragging = null;
    bar.addEventListener("pointerdown", function (e) {
      e.stopPropagation();
      e.preventDefault();
      dragging = e.pointerId;
      try { bar.setPointerCapture(e.pointerId); } catch (err) { /* moves still bubble */ }
      scrollTrayFromBar(e.clientY);
    });
    bar.addEventListener("pointermove", function (e) {
      if (dragging !== e.pointerId) return;
      e.stopPropagation();
      scrollTrayFromBar(e.clientY);
    });
    ["pointerup", "pointercancel"].forEach(function (type) {
      bar.addEventListener(type, function (e) {
        if (dragging !== e.pointerId) return;
        e.stopPropagation();
        dragging = null;
      });
    });
  })();
  monthGrid.addEventListener("scroll", function () {
    if (state.view === "month" && state.panel === "plan") setMonthTitle(monthInView());
  }, { passive: true });

  document.getElementById("toggle-showUndo").addEventListener("change", function (e) {
    state.showUndo = !!e.target.checked;
    refreshUndo();
  });
  document.getElementById("theme-picker").addEventListener("click", function (e) {
    var tile = e.target.closest && e.target.closest("[data-theme-key]");
    if (!tile) return;
    applyTheme(tile.getAttribute("data-theme-key"));
  });

  loadPurchase();
  buildLibrary();
  loadSeed();
  normalizePlan();
  applySpan();
  syncAll();
  renderSnackSettings();
  renderOptions();
  renderTimes();
  renderProfiles();
  renderLibraries();
  renderMonth();
  renderWeek();
  renderTray();
  renderHistory();
  applyTheme("oat");
  refreshUndo();
  setTrayPx(state.trayPx);
  setView("week", true);
  scrollWeekTo(TODAY);
  updateStripFromScroll();
  setView("month", true);
  scrollMonthTo(monthKey(parseISO(TODAY)));
  setMonthTitle(monthKey(parseISO(TODAY)));
  state.shownWeek = sundayOf(TODAY);
  window.addEventListener("resize", function () {
    setTrayPx(state.trayPx);
  });
})();

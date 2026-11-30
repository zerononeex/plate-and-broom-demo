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
    grip: '<svg class="ico" width="20" height="20" viewBox="0 0 24 24" fill="#8A8174" stroke="#8A8174" stroke-width="2" aria-hidden="true"><circle cx="9" cy="6" r="1.1"/><circle cx="15" cy="6" r="1.1"/><circle cx="9" cy="12" r="1.1"/><circle cx="15" cy="12" r="1.1"/><circle cx="9" cy="18" r="1.1"/><circle cx="15" cy="18" r="1.1"/></svg>',
    broom: '<svg class="ico" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2v9"/><path d="M9 11h6v2.5H9z"/><path d="M9 13.5 5.5 21h13L15 13.5"/><path d="M10 17l-1 4M12 16v5M14 17l1 4"/></svg>',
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
    toggles: { multi: false, repeat: false, profiles: false, checks: false, times: false },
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
    pressSlot: null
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
  var library = { meals: [], chores: [] };
  window.plateBroom = {
    calendar: calendar,
    library: library,
    repeatDates: repeatDates,
    mergeGrocery: mergeGrocery,
    groceryModel: groceryModel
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
    library.meals = meals.map(function (row, index) {
      return { id: row[0], name: row[1], ingredients: row[2], defaultProfile: null, tray: index < 10 };
    });
    library.chores = CHORE_NAMES.concat(["Clean bathrooms", "Recycling out", "Change sheets"]).map(function (name, i) {
      return { id: "ch-" + i, name: name, defaultProfile: null };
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

  function mergeGrocery(rows) {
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
      var unit = row.unit == null ? "" : String(row.unit);
      if (!Object.prototype.hasOwnProperty.call(found.units, unit)) {
        found.units[unit] = 0;
        found.order.push(unit);
      }
      found.units[unit] += Number(row.qty) || 0;
      if (row.store) found.store = row.store;
    });
    return buckets.map(function (bucket) {
      var text = bucket.order.map(function (unit) {
        var qty = formatQty(bucket.units[unit]);
        return unit ? qty + " " + unit : qty;
      }).join(" + ");
      return { name: bucket.name, key: bucket.key, qtyText: text, store: bucket.store };
    });
  }

  function groceryStart() {
    var anchor = TODAY;
    if (state.view === "week") anchor = firstFullyVisible();
    var date = parseISO(anchor);
    return isoOf(addDays(date, -date.getDay()));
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
    var lines = mergeGrocery(rows);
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

  function renderMonth() {
    monthGrid.replaceChildren();
    var first = new Date(2026, 11, 1);
    var start = addDays(first, -first.getDay());
    var last = new Date(2026, 11, 31);
    var end = addDays(last, 6 - last.getDay());
    for (var dt = start; dt <= end; dt = addDays(dt, 1)) {
      var iso = isoOf(dt);
      var day = getDay(iso);
      var cell = document.createElement("div");
      cell.className = "cell";
      cell.dataset.date = iso;
      cell.setAttribute("role", "button");
      cell.tabIndex = 0;
      cell.setAttribute("aria-label", heading(iso));
      if (dt.getMonth() !== 11) cell.classList.add("out");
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
        br.appendChild(svgHost(ICON.broom));
        var choreText = document.createElement("span");
        choreText.className = "chore-label";
        choreText.dataset.count = String(choreList.length);
        choreText.textContent = choreList.length === 1 ? "1 chore" : choreList.length + " chores";
        br.appendChild(choreText);
        cell.appendChild(br);
      }
      monthGrid.appendChild(cell);
    }
    fitMonthGrid();
  }

  function renderWeek() {
    var scroll = weekList.scrollTop;
    weekList.replaceChildren();
    var start = new Date(2026, 10, 29);
    var end = new Date(2027, 0, 16);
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
    if (weekView.hidden) return;
    var iso = firstFullyVisible();
    state.weekAnchor = iso;
    renderStrip(iso);
    titleEl.textContent = weekRange(iso);
  }

  function renderTray() {
    trayCards.replaceChildren();
    var names = state.tray === "meal"
      ? library.meals.filter(function (meal) { return meal.tray !== false; }).map(function (meal) { return meal.name; })
      : library.chores.map(function (chore) { return chore.name; });
    var kind = state.tray === "meal" ? "meal" : "chore";
    names.forEach(function (name) {
      var chip = document.createElement("div");
      chip.className = "chip " + kind;
      chip.dataset.kind = kind;
      chip.dataset.name = name;
      chip.setAttribute("role", "listitem");
      chip.appendChild(svgHost(kind === "meal" ? ICON.grip : ICON.broom));
      var nm = document.createElement("span");
      nm.className = "nm";
      nm.textContent = name;
      chip.appendChild(nm);
      trayCards.appendChild(chip);
    });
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
        chip.appendChild(sel);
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
  }

  function setView(view) {
    state.view = view;
    monthView.hidden = view !== "month";
    weekView.hidden = view !== "week";
    viewMonthBtn.classList.toggle("on", view === "month");
    viewWeekBtn.classList.toggle("on", view === "week");
    viewMonthBtn.setAttribute("aria-pressed", view === "month" ? "true" : "false");
    viewWeekBtn.setAttribute("aria-pressed", view === "week" ? "true" : "false");
    if (view === "month") {
      titleEl.replaceChildren();
      titleEl.appendChild(document.createTextNode("December "));
      var small = document.createElement("small");
      small.textContent = "2026";
      titleEl.appendChild(small);
      fitMonthGrid();
    } else {
      titleEl.textContent = "Week";
      updateStripFromScroll();
    }
    if (state.popupMode === "view") closePopup();
    hideHover();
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

  document.addEventListener("touchmove", function (e) {
    if (state.dragging || state.resizing) e.preventDefault();
  }, { passive: false });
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
  document.getElementById("settings-close").innerHTML = ICON.close;
  document.getElementById("groceries-close").innerHTML = ICON.close;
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
  onPress("settings-open", function () {
    document.getElementById("groceries").hidden = true;
    document.getElementById("settings").hidden = false;
    renderSnackSettings();
    renderOptions();
    renderTimes();
    renderProfiles();
    renderLibraries();
    renderHistory();
  });
  onPress("settings-close", function () {
    document.getElementById("settings").hidden = true;
  });
  onPress("groceries-open", function () {
    document.getElementById("settings").hidden = true;
    document.getElementById("groceries").hidden = false;
    renderGroceries();
  });
  onPress("groceries-close", function () {
    document.getElementById("groceries").hidden = true;
  });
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
    var calMin = Math.round(appH * 0.4);
    return Math.max(TRAY_MIN, appH - head - 44 - calMin);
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
      if (mode === "full") labels[i].textContent = count === 1 ? "1 chore" : count + " chores";
      else if (mode === "short") labels[i].textContent = count + "c";
      else if (mode === "count") labels[i].textContent = String(count);
      else labels[i].textContent = "";
    }
  }

  function monthProblems() {
    var cells = monthGrid.querySelectorAll(".cell");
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
    var rows = Math.max(1, Math.round(monthGrid.children.length / 7));
    monthGrid.style.gridTemplateRows = "repeat(" + rows + ", minmax(28px, 1fr))";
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
      ["times", "Set meal times"]
    ].forEach(function (row) {
      var label = document.createElement("label");
      label.className = "toggle";
      var input = document.createElement("input");
      input.type = "checkbox";
      input.id = "toggle-" + row[0];
      input.checked = !!state.toggles[row[0]];
      input.addEventListener("change", function () {
        state.toggles[row[0]] = input.checked;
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

  function renderMealLibrary() {
    var root = document.getElementById("meal-library");
    root.replaceChildren();
    library.meals.forEach(function (meal) {
      var block = document.createElement("div");
      block.className = "lib-block";
      var name = document.createElement("textarea");
      name.className = "meal-name";
      name.rows = 2;
      name.id = "meal-name-" + meal.id;
      name.value = meal.name;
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
      var del = document.createElement("button");
      del.type = "button";
      del.className = "tiny";
      del.id = "meal-delete-" + meal.id;
      del.textContent = "Delete";
      del.addEventListener("click", function () {
        var notes = mealPlacementNotes(meal);
        if (notes.length) {
          blockLibraryDelete(meal.name + " is on " + notes.join(", ") + " — remove it there first");
          return;
        }
        library.meals = library.meals.filter(function (item) { return item.id !== meal.id; });
        var note = document.getElementById("library-note");
        note.hidden = true;
        note.textContent = "";
        renderMealLibrary();
        renderTray();
        renderGroceries();
      });
      var row = document.createElement("div");
      row.className = "lib-row";
      row.append(name, del);
      block.appendChild(row);
      if (state.toggles.profiles) {
        var prof = document.createElement("label");
        prof.className = "field";
        var pcap = document.createElement("span");
        pcap.textContent = "Default profile";
        prof.appendChild(pcap);
        prof.appendChild(profileSelect(meal.defaultProfile, function (id) {
          meal.defaultProfile = id;
        }));
        block.appendChild(prof);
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
        meta.append(qty, unit, store);
        ingBlock.append(iname, meta);
        block.appendChild(ingBlock);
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
      block.appendChild(addIng);
      root.appendChild(block);
    });
    var add = document.createElement("button");
    add.type = "button";
    add.className = "add-btn";
    add.id = "meal-add";
    add.textContent = "Add meal";
    add.addEventListener("click", function () {
      library.meals.push({ id: nextId("m"), name: "New meal", ingredients: [], defaultProfile: null });
      renderMealLibrary();
      renderTray();
    });
    root.appendChild(add);
  }

  function renderChoreLibrary() {
    var root = document.getElementById("chore-library");
    root.replaceChildren();
    library.chores.forEach(function (chore) {
      var row = document.createElement("div");
      row.className = "lib-row";
      var name = document.createElement("input");
      name.type = "text";
      name.id = "chore-name-" + chore.id;
      name.value = chore.name;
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
      var del = document.createElement("button");
      del.type = "button";
      del.className = "tiny";
      del.id = "chore-delete-" + chore.id;
      del.textContent = "Delete";
      del.addEventListener("click", function () {
        var notes = chorePlacementNotes(chore);
        if (notes.length) {
          blockLibraryDelete(chore.name + " is on " + notes.join(", ") + " — remove it there first");
          return;
        }
        library.chores = library.chores.filter(function (item) { return item.id !== chore.id; });
        var note = document.getElementById("library-note");
        note.hidden = true;
        note.textContent = "";
        renderChoreLibrary();
        renderTray();
      });
      row.append(name, del);
      root.appendChild(row);
    });
    var add = document.createElement("button");
    add.type = "button";
    add.className = "add-btn";
    add.id = "chore-add";
    add.textContent = "Add chore";
    add.addEventListener("click", function () {
      library.chores.push({ id: nextId("ch"), name: "New chore", defaultProfile: null });
      renderChoreLibrary();
      renderTray();
    });
    root.appendChild(add);
  }

  function renderLibraries() {
    renderMealLibrary();
    renderChoreLibrary();
  }

  function renderGroceries() {
    var root = document.getElementById("groceries");
    if (!root || root.hidden) return;
    var model = groceryModel(groceryStart());
    document.getElementById("groceries-week").textContent = weekTitle(model.start);
    var body = document.getElementById("groceries-body");
    body.replaceChildren();
    if (!model.groups.length) {
      var none = document.createElement("p");
      none.className = "none";
      none.textContent = "No meals in this week.";
      body.appendChild(none);
      return;
    }
    model.groups.forEach(function (group) {
      var head = document.createElement("button");
      head.type = "button";
      head.className = "ghead";
      head.textContent = group.store;
      var open = state.storeOpen[group.store] !== false;
      head.setAttribute("aria-expanded", open ? "true" : "false");
      head.addEventListener("click", function () {
        state.storeOpen[group.store] = !open;
        renderGroceries();
      });
      body.appendChild(head);
      if (!open) return;
      group.items.forEach(function (item) {
        var row = document.createElement("div");
        row.className = "grow";
        row.dataset.store = group.store;
        row.dataset.key = item.key;
        if (state.toggles.checks) {
          var box = document.createElement("input");
          box.type = "checkbox";
          box.className = "gtick";
          box.checked = !!state.groceryDone[item.key];
          box.setAttribute("aria-label", "Got " + item.name);
          box.addEventListener("change", function () {
            state.groceryDone[item.key] = box.checked;
          });
          row.appendChild(box);
        }
        var name = document.createElement("span");
        name.className = "gname";
        name.textContent = item.name + " — " + item.qtyText;
        row.appendChild(name);
        var move = document.createElement("select");
        move.className = "gmove";
        move.id = "store-" + item.key.replace(/[^a-z0-9]+/g, "-");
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
        body.appendChild(row);
      });
    });
  }

  function syncAll() {
    var seen = {};
    var dt = new Date(2026, 10, 29);
    var end = new Date(2027, 0, 16);
    for (; dt <= end; dt = addDays(dt, 1)) {
      var iso = isoOf(dt);
      seen[iso] = true;
      syncDay(iso);
    }
    Object.keys(plan).forEach(function (iso) {
      if (!seen[iso]) syncDay(iso);
    });
  }

  buildLibrary();
  loadSeed();
  normalizePlan();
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
  refreshUndo();
  setTrayPx(state.trayPx);
  setView("week");
  scrollWeekTo(TODAY);
  updateStripFromScroll();
  setView("month");
  window.addEventListener("resize", function () {
    setTrayPx(state.trayPx);
  });
})();

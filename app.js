/* Slice 0 touch test. In-memory fake plan only. No network, no storage. */
(function () {
  "use strict";

  var HOLD_MS = 750;
  var UNDO_MS = 5000;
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
  var SLOTS = ["breakfast", "lunch", "dinner"];
  var SLOT_LAB = { breakfast: "Breakfast", lunch: "Lunch", dinner: "Dinner" };
  var SLOT_MARK = { breakfast: "B", lunch: "L", dinner: "D" };

  var ICON = {
    grip: '<svg class="ico" width="20" height="20" viewBox="0 0 24 24" fill="#8A8174" stroke="#8A8174" stroke-width="2" aria-hidden="true"><circle cx="9" cy="6" r="1.1"/><circle cx="15" cy="6" r="1.1"/><circle cx="9" cy="12" r="1.1"/><circle cx="15" cy="12" r="1.1"/><circle cx="9" cy="18" r="1.1"/><circle cx="15" cy="18" r="1.1"/></svg>',
    broom: '<svg class="ico" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2v9"/><path d="M9 11h6v2.5H9z"/><path d="M9 13.5 5.5 21h13L15 13.5"/><path d="M10 17l-1 4M12 16v5M14 17l1 4"/></svg>',
    plus: '<svg class="ico" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    close: '<svg class="ico" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    undo: '<svg class="ico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>',
    gear: '<svg class="ico" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.2M12 18.3v2.2M4.9 6.5l1.6 1.6M17.5 15.9l1.6 1.6M3.5 12h2.2M18.3 12h2.2M4.9 17.5l1.6-1.6M17.5 8.1l1.6-1.6"/></svg>'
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
    undo: null,
    toastTimer: 0,
    just: null,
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
  var toast = document.getElementById("toast");
  var toastTitle = document.getElementById("toast-title");
  var toastSub = document.getElementById("toast-sub");
  var toastUndo = document.getElementById("toast-undo");
  var ghost = document.getElementById("ghost");
  var hovercard = document.getElementById("hovercard");
  var viewMonthBtn = document.getElementById("view-month");
  var viewWeekBtn = document.getElementById("view-week");
  var trayMealsBtn = document.getElementById("tray-meals");
  var trayChoresBtn = document.getElementById("tray-chores");

  function emptyDay() {
    return { breakfast: null, lunch: null, dinner: null, chores: [] };
  }

  function getDay(iso) {
    return plan[iso] || emptyDay();
  }

  function ensure(iso) {
    if (!plan[iso]) plan[iso] = emptyDay();
    return plan[iso];
  }

  function cloneDay(iso) {
    var d = getDay(iso);
    return { breakfast: d.breakfast, lunch: d.lunch, dinner: d.dinner, chores: d.chores.slice() };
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

      var anyMeal = day.breakfast || day.lunch || day.dinner;
      if (anyMeal || (day.chores && day.chores.length)) {
        var ticks = document.createElement("span");
        ticks.className = "ticks";
        ticks.setAttribute("aria-hidden", "true");
        SLOTS.forEach(function (slot) {
          var mark = document.createElement("i");
          if (day[slot]) mark.className = "on";
          ticks.appendChild(mark);
        });
        cell.appendChild(ticks);
      }
      if (day.chores && day.chores.length) {
        var br = document.createElement("span");
        br.className = "br";
        br.appendChild(svgHost(ICON.broom));
        var count = day.chores.length === 1 ? "1 chore" : day.chores.length + " chores";
        br.appendChild(document.createTextNode(count));
        cell.appendChild(br);
      }
      if (state.just && state.just.iso === iso) {
        var lbl = document.createElement("span");
        lbl.className = "lbl";
        lbl.textContent = state.just.label;
        cell.appendChild(lbl);
      }
      monthGrid.appendChild(cell);
    }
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
      SLOTS.forEach(function (slot) {
        if (!day[slot]) return;
        meals += 1;
        var line = document.createElement("p");
        line.className = "ml";
        var b = document.createElement("b");
        b.textContent = SLOT_MARK[slot];
        line.appendChild(b);
        line.appendChild(document.createTextNode(" " + day[slot]));
        main.appendChild(line);
      });
      if (day.chores && day.chores.length) {
        var ch = document.createElement("p");
        ch.className = "chs";
        ch.appendChild(svgHost(ICON.broom));
        ch.appendChild(document.createTextNode(day.chores.join(" · ")));
        main.appendChild(ch);
      } else if (!meals) {
        var quiet = document.createElement("p");
        quiet.className = "quiet";
        quiet.textContent = "Nothing planned";
        main.appendChild(quiet);
      }

      var slots = document.createElement("div");
      slots.className = "wslots";
      SLOTS.forEach(function (slot) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "wslot " + (day[slot] ? "filled" : "empty");
        btn.dataset.date = iso;
        btn.dataset.slot = slot;
        btn.setAttribute("aria-label", day[slot] ? SLOT_LAB[slot] + ", " + day[slot] : SLOT_LAB[slot] + ", empty");
        var lab = document.createElement("span");
        lab.className = "wlab";
        lab.textContent = SLOT_MARK[slot];
        var mark = document.createElement("span");
        mark.className = "mark";
        mark.textContent = day[slot] ? "●" : "+";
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
    renderStrip(iso);
    titleEl.textContent = weekRange(iso);
  }

  function renderTray() {
    trayCards.replaceChildren();
    var names = state.tray === "meal" ? MEALS : CHORES;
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
    hint.textContent = kind === "meal"
      ? "Release on a day to place a meal, or hold 0.75 seconds to choose a slot."
      : "Release on a day to add a chore, or hold 0.75 seconds to see that day.";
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

  function placeToast() {
    var tray = document.getElementById("tray");
    var gap = tray.offsetHeight + 8;
    toast.style.bottom = gap + "px";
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
      titleEl.innerHTML = "December <small>2026</small>";
    } else {
      titleEl.textContent = "Week";
      updateStripFromScroll();
    }
    if (state.popupMode === "view") closePopup();
    hideHover();
  }

  function setTray(kind) {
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
      if (node.closest("#overlay, #toast, #ghost, #hovercard")) continue;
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
      if (node.closest("#toast, #ghost, #hovercard")) continue;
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
    lab.textContent = SLOT_LAB[slot];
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
      tag.textContent = filled ? "Replace this meal" : "Drop here";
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
    } else if (mode === "pick") {
      var full = !nextEmpty(iso);
      popSub.textContent = full
        ? "All three slots are full. Tap one to replace it."
        : "Tap Breakfast, Lunch, or Dinner.";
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
      SLOTS.forEach(function (slot) {
        slots.appendChild(slotNode(slot, day[slot], mode));
      });
      popBody.appendChild(slots);
    }

    if (choreDrag || mode === "view") {
      var up1 = document.createElement("p");
      up1.className = "up";
      up1.textContent = "Chores";
      popBody.appendChild(up1);
      if (day.chores && day.chores.length) {
        day.chores.forEach(function (name) {
          var line = document.createElement("div");
          line.className = "chore-line";
          line.appendChild(svgHost(ICON.broom));
          line.appendChild(document.createTextNode(name));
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
  }

  function openDragPopup(iso) {
    if (!state.dragging || state.holdKey !== iso) return;
    fillPopup(iso, "drag");
  }

  function nextEmpty(iso) {
    var day = getDay(iso);
    for (var i = 0; i < SLOTS.length; i++) {
      if (!day[SLOTS[i]]) return SLOTS[i];
    }
    return null;
  }

  function announce(text) {
    var live = document.getElementById("live");
    live.textContent = "";
    live.textContent = text;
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
  }

  function applyUndo() {
    if (state.histCursor >= state.history.length) return false;
    var step = state.history[state.histCursor];
    plan[step.iso] = cloneDayFrom(step.before);
    state.histCursor += 1;
    state.just = null;
    hideToast();
    renderMonth();
    renderWeek();
    renderHistory();
    announce("Undid " + step.label);
    return true;
  }

  function applyRedo() {
    if (state.histCursor === 0) return false;
    state.histCursor -= 1;
    var step = state.history[state.histCursor];
    plan[step.iso] = cloneDayFrom(step.after);
    renderMonth();
    renderWeek();
    renderHistory();
    announce("Redid " + step.label);
    return true;
  }

  function cloneDayFrom(d) {
    return { breakfast: d.breakfast, lunch: d.lunch, dinner: d.dinner, chores: d.chores.slice() };
  }

  function placeMeal(iso, slot, name) {
    var before = cloneDay(iso);
    ensure(iso)[slot] = name;
    var label = name + " → " + shortStamp(iso) + " " + slot;
    pushHistory(iso, before, label);
    state.just = { iso: iso, label: SLOT_LAB[slot] };
    state.pending = null;
    closePopup();
    clearSelection();
    renderMonth();
    renderWeek();
    showToast(label);
    announce("Placed " + label);
  }

  function placeChore(iso, name) {
    var before = cloneDay(iso);
    var chores = ensure(iso).chores.slice();
    chores.push(name);
    ensure(iso).chores = chores;
    var label = name + " → " + shortStamp(iso);
    pushHistory(iso, before, label);
    state.just = { iso: iso, label: "Chore" };
    state.pending = null;
    closePopup();
    clearSelection();
    renderMonth();
    renderWeek();
    showToast(label);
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
    if (becauseFull) popSub.textContent = "All three slots are full. Tap one to replace it.";
    announce("Choose a slot for " + item.name);
    armSwallow();
  }

  function clearSelection() {
    state.selected = null;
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

  function showToast(title) {
    clearTimeout(state.toastTimer);
    toastTitle.textContent = title;
    toastSub.textContent = "Undo reverses this placement";
    placeToast();
    toast.hidden = false;
    state.toastTimer = setTimeout(function () {
      hideToast();
      state.just = null;
      renderMonth();
      renderWeek();
    }, UNDO_MS);
  }

  function hideToast() {
    clearTimeout(state.toastTimer);
    state.toastTimer = 0;
    toast.hidden = true;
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
    SLOTS.forEach(function (slot) {
      var p = document.createElement("p");
      var b = document.createElement("b");
      b.textContent = SLOT_LAB[slot];
      p.appendChild(b);
      p.appendChild(document.createTextNode(day[slot] || "Empty"));
      hovercard.appendChild(p);
    });
    var chores = document.createElement("p");
    var cb = document.createElement("b");
    cb.textContent = "Chores";
    chores.appendChild(cb);
    chores.appendChild(document.createTextNode(day.chores && day.chores.length ? day.chores.join(", ") : "None"));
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
    if (e.target.closest && e.target.closest("button") && !(e.target.closest(".wslot"))) return;
    if (state.selected && e.target.closest && !e.target.closest(".chip, [data-date], .wslot, #pop, #toast, #settings, button")) {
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
  trayMealsBtn.addEventListener("click", function () { clearSelection(); setTray("meal"); });
  trayChoresBtn.addEventListener("click", function () { clearSelection(); setTray("chore"); });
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
  toastUndo.addEventListener("pointerup", function (e) {
    if (e.button !== 0) return;
    state.undoFromPointer = performance.now();
    doUndo();
  });
  toastUndo.addEventListener("click", function () {
    if (performance.now() - state.undoFromPointer < 400) return;
    doUndo();
  });
  toastUndo.insertBefore(svgHost(ICON.undo), toastUndo.firstChild);
  document.getElementById("settings-open").innerHTML = ICON.gear;
  document.getElementById("settings-close").innerHTML = ICON.close;
  function onPress(id, fn) {
    document.getElementById(id).addEventListener("pointerup", function (e) {
      if (e.button !== 0) return;
      e.preventDefault();
      fn();
    });
  }
  onPress("settings-open", function () {
    document.getElementById("settings").hidden = false;
    renderHistory();
  });
  onPress("settings-close", function () {
    document.getElementById("settings").hidden = true;
  });
  onPress("settings-undo", applyUndo);
  onPress("settings-redo", applyRedo);
  popBody.addEventListener("click", function (e) {
    if (state.popupMode !== "pick" || !state.pending) return;
    var slot = e.target.closest && e.target.closest("[data-slot]");
    if (!slot) return;
    placeMeal(state.popupDate, slot.dataset.slot, state.pending.name);
  });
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
  }

  loadSeed();
  renderMonth();
  renderWeek();
  renderTray();
  renderHistory();
  setTrayPx(state.trayPx);
  setView("week");
  scrollWeekTo(TODAY);
  updateStripFromScroll();
  setView("month");
})();

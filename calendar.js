/* CalendarAdapter for the v0.9 fake-data draft.
   Methods: list, create, update, delete.
   Each event is a meal or a chore, all-day or timed.
   FakeCalendarAdapter keeps events in memory and applies a change immediately.
   It does not call the network.
   A future Google adapter must still honour MUST M5 in docs/BUILD_PLAN.md:
   a write waits until that action's undo window ends. This fake adapter does not wait.
   No OAuth and no remote calendar code live in this file. */
(function (root) {
  "use strict";

  var METHODS = ["list", "create", "update", "delete"];

  function copy(event) {
    return {
      id: event.id,
      kind: event.kind,
      name: event.name,
      date: event.date,
      allDay: event.allDay,
      slot: event.slot,
      start: event.start,
      end: event.end,
      choreIndex: event.choreIndex,
      mealIndex: event.mealIndex
    };
  }

  function normalize(input, id) {
    if (!input || (input.kind !== "meal" && input.kind !== "chore")) {
      throw new Error("Calendar event needs kind meal or chore");
    }
    if (!input.date || !input.name) {
      throw new Error("Calendar event needs a date and a name");
    }
    return {
      id: id,
      kind: input.kind,
      name: String(input.name),
      date: String(input.date),
      allDay: input.allDay !== false,
      slot: input.slot ? String(input.slot) : null,
      start: input.start ? String(input.start) : null,
      end: input.end ? String(input.end) : null,
      choreIndex: typeof input.choreIndex === "number" ? input.choreIndex : null,
      mealIndex: typeof input.mealIndex === "number" ? input.mealIndex : null
    };
  }

  function FakeCalendarAdapter() {
    this._events = [];
    this._next = 1;
  }

  FakeCalendarAdapter.prototype.list = function () {
    var out = [];
    for (var i = 0; i < this._events.length; i++) out.push(copy(this._events[i]));
    return out;
  };

  FakeCalendarAdapter.prototype.create = function (input) {
    var event = normalize(input, "e" + this._next);
    this._next += 1;
    this._events.push(event);
    return copy(event);
  };

  FakeCalendarAdapter.prototype.update = function (id, patch) {
    for (var i = 0; i < this._events.length; i++) {
      if (this._events[i].id !== id) continue;
      var next = copy(this._events[i]);
      var merged = {
        kind: patch && patch.kind ? patch.kind : next.kind,
        name: patch && patch.name != null ? patch.name : next.name,
        date: patch && patch.date ? patch.date : next.date,
        allDay: patch && patch.allDay != null ? patch.allDay : next.allDay,
        slot: patch && Object.prototype.hasOwnProperty.call(patch, "slot") ? patch.slot : next.slot,
        start: patch && Object.prototype.hasOwnProperty.call(patch, "start") ? patch.start : next.start,
        end: patch && Object.prototype.hasOwnProperty.call(patch, "end") ? patch.end : next.end,
        choreIndex: patch && Object.prototype.hasOwnProperty.call(patch, "choreIndex") ? patch.choreIndex : next.choreIndex,
        mealIndex: patch && Object.prototype.hasOwnProperty.call(patch, "mealIndex") ? patch.mealIndex : next.mealIndex
      };
      this._events[i] = normalize(merged, id);
      return copy(this._events[i]);
    }
    throw new Error("No calendar event " + id);
  };

  FakeCalendarAdapter.prototype.delete = function (id) {
    var next = [];
    var removed = false;
    for (var i = 0; i < this._events.length; i++) {
      if (this._events[i].id === id) {
        removed = true;
        continue;
      }
      next.push(this._events[i]);
    }
    this._events = next;
    return removed;
  };

  root.CalendarAdapterMethods = METHODS;
  root.FakeCalendarAdapter = FakeCalendarAdapter;
})(window);

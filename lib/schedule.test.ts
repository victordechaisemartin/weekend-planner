import { describe, expect, it } from "vitest";
import { daysToShow, sortActivities, startMinute } from "./schedule";

const order = (...times: string[]) =>
  sortActivities(times.map((time, i) => ({ id: String(i), day: 0, time, name: time }))).map((a) => a.time);

describe("hours as people write them", () => {
  it.each([
    ["18h", 18 * 60],
    ["18h30", 18 * 60 + 30],
    ["9:15", 9 * 60 + 15],
    ["13h-16h", 13 * 60],
    ["13h30 - 16h", 13 * 60 + 30],
    ["6pm", 18 * 60],
    ["6:30 pm", 18 * 60 + 30],
    ["12pm", 12 * 60],
    ["12am", 24 * 60],
    ["7-9pm", 19 * 60],
    ["11am-2pm", 11 * 60],
    ["Midi", 12 * 60],
    ["minuit", 24 * 60],
    ["2h", 26 * 60],
    ["", Infinity],
    ["après le dîner", Infinity],
    ["99h", Infinity],
  ])("%s", (time, minutes) => expect(startMinute(time)).toBe(minutes));

  it("puts the night after the evening, and no hour last", () => {
    expect(order("", "2h", "22h", "9h", "minuit", "18h30", "18h")).toEqual(["9h", "18h", "18h30", "22h", "minuit", "2h", ""]);
    expect(order("12pm", "1pm-4pm", "2am", "6pm", "11am")).toEqual(["11am", "12pm", "1pm-4pm", "6pm", "2am"]);
  });
});

describe("days", () => {
  it("follow one another", () => {
    const list = [{ id: "a", day: 1, time: "9h", name: "a" }, { id: "b", day: 0, time: "", name: "b" }];
    expect(sortActivities(list).map((a) => a.id)).toEqual(["b", "a"]);
  });

  it("go on after the event when something is planned there", () => {
    expect(daysToShow([], 3)).toBe(3);
    expect(daysToShow([{ id: "a", day: 3, time: "", name: "Brunch" }], 3)).toBe(4);
  });
});

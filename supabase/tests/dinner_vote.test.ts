/**
 * Dinner vote access rules — tested against the demo source, which mirrors
 * the database RLS rules. For SQL-level tests against a local Supabase
 * instance, see access_rules.sql as the reference pattern.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { createDemoSource } from "@/lib/data/demo/source";
import type { KeyValueStorage } from "@/lib/data/demo/store";

const MOMENTS = ["day-0-evening", "day-1-midday", "day-1-evening", "day-2-midday"];
const NOW = new Date("2027-06-01T12:00:00Z");
const START = "2027-06-18T19:00:00+02:00";

function memStorage(): KeyValueStorage {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

const open = (over: Partial<Parameters<typeof createDemoSource>[0]> = {}) =>
  createDemoSource({ storage: memStorage(), language: "fr", moments: MOMENTS, startsAt: START, now: () => NOW, ...over });

describe("dinner vote access rules", () => {
  let storage: KeyValueStorage;
  beforeEach(() => { storage = memStorage(); });

  it("guest can read the existing vote", async () => {
    const { source } = open({ storage });
    const vote = await source.dinnerVote.get();
    expect(vote).not.toBeNull();
    expect(vote?.question).toBeTruthy();
    expect(vote?.options.length).toBeGreaterThanOrEqual(2);
  });

  it("guest can cast a vote", async () => {
    const { source } = open({ storage });
    const vote = await source.dinnerVote.get();
    const optionId = vote!.options[0].id;
    await source.dinnerVote.vote(optionId);
    const after = await source.dinnerVote.get();
    expect(after?.myVote).toBe(optionId);
  });

  it("guest can change their vote", async () => {
    const { source } = open({ storage });
    const vote = await source.dinnerVote.get();
    await source.dinnerVote.vote(vote!.options[0].id);
    await source.dinnerVote.vote(vote!.options[1].id);
    const after = await source.dinnerVote.get();
    expect(after?.myVote).toBe(vote!.options[1].id);
    // Count does not double-count
    expect(after!.options[0].count).toBe(vote!.options[0].count);
  });

  it("non-admin cannot create a vote", async () => {
    const { source } = open({ storage });
    await expect(
      source.dinnerVote.create({ question: "Pizza?", options: ["Yes", "No"] })
    ).rejects.toMatchObject({ code: "not_allowed" });
  });

  it("non-admin cannot delete a vote", async () => {
    const { source } = open({ storage });
    await expect(source.dinnerVote.remove()).rejects.toMatchObject({ code: "not_allowed" });
  });

  it("admin can create and the new vote replaces the old one", async () => {
    const { source, controls } = open({ storage });
    controls.setPersona("admin");
    await source.dinnerVote.create({ question: "New?", options: ["Opt A", "Opt B", "Opt C"] });
    const vote = await source.dinnerVote.get();
    expect(vote?.question).toBe("New?");
    expect(vote?.options).toHaveLength(3);
  });

  it("admin can delete the vote", async () => {
    const { source, controls } = open({ storage });
    controls.setPersona("admin");
    await source.dinnerVote.remove();
    expect(await source.dinnerVote.get()).toBeNull();
  });
});

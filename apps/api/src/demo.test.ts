import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DEMO_NOVELS, DEMO_POEMS, loadDemo, removeDemo, toDoc } from "./demo/load";
import { createHarness, type Harness } from "./test/harness";

let h: Harness;
beforeAll(async () => {
  h = await createHarness();
});
afterAll(() => h.close());

const json = async (r: Response) => (await r.json()) as any;

describe("sample library", () => {
  it("turns paragraphs into the editor's document, keeping line breaks", () => {
    expect(toDoc("One\ntwo\n\nThree")).toEqual({
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            { type: "text", text: "One" },
            { type: "hardBreak" },
            { type: "text", text: "two" },
          ],
        },
        { type: "paragraph", content: [{ type: "text", text: "Three" }] },
      ],
    });
  });

  it("publishes every sample once, readable in the Reading Room, and removes only samples", async () => {
    const { id, call } = await h.author();
    const own = await json(
      await call("/studio/books", { method: "POST", body: { title: "Mine" } }),
    );

    expect(await loadDemo(h.db, id)).toBe(DEMO_NOVELS.length + DEMO_POEMS.length);
    expect(await loadDemo(h.db, id)).toBe(0);

    const shelf = await json(await h.anonymous("/public/books"));
    expect(shelf).toHaveLength(DEMO_NOVELS.length);
    expect(shelf[0].coverStyle).toMatchObject({ kind: "image", titled: true });
    expect(await json(await h.anonymous("/public/poems"))).toHaveLength(DEMO_POEMS.length);

    const book = await json(await h.anonymous(`/public/books/${DEMO_NOVELS[0]!.slug}`));
    const first = await json(
      await h.anonymous(`/public/books/${book.slug}/chapters/${book.chapters[0].id}`),
    );
    expect(first.contentText.length).toBeGreaterThan(200);

    expect(await removeDemo(h.db, id)).toBe(DEMO_NOVELS.length + DEMO_POEMS.length);
    expect(await json(await h.anonymous("/public/books"))).toHaveLength(0);
    expect((await call(`/studio/books/${own.id}`)).status).toBe(200);
  });
});

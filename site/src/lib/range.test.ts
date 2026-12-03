import { describe, expect, it } from "vitest";
import { parseRange, slice } from "./range";

describe("parseRange", () => {
  it("reads closed, open and suffix ranges", () => {
    expect(parseRange("bytes=0-99", 1000)).toEqual([0, 99]);
    expect(parseRange("bytes=500-", 1000)).toEqual([500, 999]);
    expect(parseRange("bytes=-100", 1000)).toEqual([900, 999]);
  });
  it("clamps an end past the file", () => {
    expect(parseRange("bytes=900-5000", 1000)).toEqual([900, 999]);
  });
  it("rejects what cannot be served", () => {
    expect(parseRange("bytes=1000-", 1000)).toBeNull();
    expect(parseRange("bytes=50-10", 1000)).toBeNull();
    expect(parseRange("bytes=-0", 1000)).toBeNull();
    expect(parseRange("bytes=-", 1000)).toBeNull();
    expect(parseRange("items=0-1", 1000)).toBeNull();
  });
});

describe("slice", () => {
  const source = () =>
    new ReadableStream<Uint8Array>({
      start(controller) {
        // 10 bytes 0..9 delivered in uneven chunks
        controller.enqueue(new Uint8Array([0, 1, 2]));
        controller.enqueue(new Uint8Array([3, 4, 5, 6]));
        controller.enqueue(new Uint8Array([7, 8, 9]));
        controller.close();
      },
    });
  const read = async (stream: ReadableStream<Uint8Array>) => Array.from(new Uint8Array(await new Response(stream).arrayBuffer()));

  it("returns exactly the requested bytes across chunk borders", async () => {
    expect(await read(slice(source(), 2, 7))).toEqual([2, 3, 4, 5, 6, 7]);
    expect(await read(slice(source(), 0, 9))).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(await read(slice(source(), 9, 9))).toEqual([9]);
    expect(await read(slice(source(), 3, 3))).toEqual([3]);
  });
});

import test from "node:test";
import assert from "node:assert/strict";

// Contract-level checks kept dependency-free; integration tests must use a mocked upstream.
test("recommendations DTO contract is documented", async () => {
  const readme = await (await import("node:fs/promises")).readFile(new URL("../README.md", import.meta.url), "utf8");
  assert.match(readme, /nextPageToken/);
  assert.match(readme, /YOUTUBE_API_KEY/);
});

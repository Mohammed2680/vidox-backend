import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";

process.env.NODE_ENV = "test";
process.env.YOUTUBE_API_KEY = "test-key";
process.env.DEFAULT_QUERY = "technology";

const { app } = await import("../src/server.js");

function response(body, ok = true, status = 200) {
  return { ok, status, json: async () => body };
}

async function request(server, path) {
  const address = server.address();
  return new Promise((resolve, reject) => {
    http.get(`http://127.0.0.1:${address.port}${path}`, response => {
      let body = "";
      response.setEncoding("utf8");
      response.on("data", chunk => { body += chunk; });
      response.on("end", () => resolve({ status: response.statusCode, json: async () => JSON.parse(body) }));
    }).on("error", reject);
  });
}

test("normalizes YouTube metadata and caches identical pages", async () => {
  let upstreamCalls = 0;
  global.fetch = async url => {
    upstreamCalls += 1;
    const parsed = new URL(url);
    if (parsed.pathname.endsWith("/search")) {
      assert.equal(parsed.searchParams.get("type"), "video");
      assert.equal(parsed.searchParams.get("safeSearch"), "strict");
      assert.equal(parsed.searchParams.get("q"), "technology");
      return response({
        items: [{ id: { videoId: "abc123" }, snippet: {
          title: "Real title", channelTitle: "Channel", publishedAt: "2026-12-01T00:00:00Z",
          thumbnails: { high: { url: "https://img.example/abc.jpg" } }
        }}], nextPageToken: "next-1"
      });
    }
    assert.ok(parsed.pathname.endsWith("/videos"));
    return response({ items: [{ id: "abc123", contentDetails: { duration: "PT2M" }, statistics: { viewCount: "1234" } }] });
  };

  const server = http.createServer(app);
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  try {
    const first = await (await request(server, "/v1/recommendations")).json();
    assert.deepEqual(first.items[0], {
      videoId: "abc123", title: "Real title", channelTitle: "Channel",
      thumbnailUrl: "https://img.example/abc.jpg", viewCount: 1234,
      duration: "PT2M", publishedAt: "2026-12-01T00:00:00Z"
    });
    assert.equal(first.nextPageToken, "next-1");

    const second = await (await request(server, "/v1/recommendations")).json();
    assert.deepEqual(second, first);
    assert.equal(upstreamCalls, 2, "search and details should be called once because the second request is cached");
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});

test("rejects resolver URLs outside the public allowlist", async () => {
  const server = http.createServer(app);
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  try {
    const result = await request(server, "/v1/resolve?url=https%3A%2F%2Fexample.com%2Fvideo.mp4");
    assert.equal(result.status, 422);
    assert.deepEqual(await result.json(), { error: "public_media_unavailable" });
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});

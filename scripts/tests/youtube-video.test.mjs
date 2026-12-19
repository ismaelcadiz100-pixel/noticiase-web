import test from "node:test";
import assert from "node:assert/strict";
import { extractYouTubeVideoId } from "../lib/youtube.mjs";

test("saca el id del vídeo que el medio incrusta en su RSS", () => {
  assert.equal(extractYouTubeVideoId('<description>&lt;iframe src="https://www.youtube.com/embed/dQw4w9WgXcQ"&gt;</description>'), "dQw4w9WgXcQ");
  assert.equal(extractYouTubeVideoId("<yt:videoId>abcDEF12345</yt:videoId>"), "abcDEF12345");
  assert.equal(extractYouTubeVideoId('<a href="https://youtu.be/AAAAAAAAAAA">v</a>'), "AAAAAAAAAAA");
  assert.equal(extractYouTubeVideoId("<description>sin vídeo https://example.com/x</description>"), "");
});

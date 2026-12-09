// Boost X Daily entry program (Node 22, standard library only).
//
// The entry itself is four quote posts on X. This program has one narrow
// job: hand the house the list of those posts. It reads POSTS.json from the
// repository root, checks the list is shaped the way the bounty expects,
// and writes the same bytes to the output directory as POSTS.json.
//
// Validation here is deliberately strict but shallow: the house re-reads
// every post from X itself, so this file only guards against a malformed
// list (wrong count, duplicate ids, non-status URLs) reaching the grader.
// Nothing this program prints or writes beyond the copied file is scored.
//
// Local run:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const botDir = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const MAX_POSTS = 4;
const STATUS_URL = /^https:\/\/(x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/status\/(\d+)$/;

function fail(message: string): never {
  console.error(`POSTS.json rejected: ${message}`);
  process.exit(1);
}

function loadPosts(path: string): string[] {
  let raw: string;
  try {
    raw = readFileSync(path, 'utf8');
  } catch (err) {
    fail(`could not read ${path}: ${(err as Error).message}`);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw!);
  } catch {
    fail('file is not valid JSON');
  }
  const posts = (parsed as { posts?: unknown }).posts;
  if (!Array.isArray(posts) || posts.some((p) => typeof p !== 'string')) {
    fail('expected an object with a "posts" array of strings');
  }
  return posts as string[];
}

function checkPosts(posts: string[]): string {
  if (posts.length < 1 || posts.length > MAX_POSTS) {
    fail(`expected 1 to ${MAX_POSTS} posts, found ${posts.length}`);
  }
  const seenIds = new Set<string>();
  let handle: string | null = null;
  for (const url of posts) {
    const match = STATUS_URL.exec(url);
    if (!match) fail(`not an X status address: ${url}`);
    const [, , author, id] = match;
    if (handle === null) handle = author.toLowerCase();
    if (author.toLowerCase() !== handle) {
      fail(`posts must come from one X account, found @${author} beside @${handle}`);
    }
    if (seenIds.has(id)) fail(`duplicate post id ${id}`);
    seenIds.add(id);
  }
  return handle!;
}

const sourcePath = join(botDir, 'POSTS.json');
const posts = loadPosts(sourcePath);
const handle = checkPosts(posts);

mkdirSync(outputDir, { recursive: true });
const payload = readFileSync(sourcePath);
writeFileSync(join(outputDir, 'POSTS.json'), payload);
console.log(`handed in ${posts.length} post(s) from @${handle}`);

const assert = require("node:assert/strict");
const test = require("node:test");
const { levels } = require("../../content/trilha-arte-final.json");
const { getPostReadingPath } = require("../src/lib/post-reading-path.cjs");

const entries = levels.flatMap(level => level.posts);
const posts = entries.map(({ slug }) => ({ slug, title: slug, description: "" }));
const tutorials = entries.filter(entry => entry.tutorial);

test("each article links to its neighbors in the full trail and tutorial sequence", () => {
  for (const [index, entry] of entries.entries()) {
    const result = getPostReadingPath(posts, entry.slug);
    assert.equal(result.trail.position, index + 1);
    assert.equal(result.trail.total, entries.length);
    assert.equal(result.trail.previous?.slug, entries[index - 1]?.slug);
    assert.equal(result.trail.next?.slug, entries[index + 1]?.slug);
    assert.deepEqual(result.related.map(item => item.slug), entry.related);
    const tutorialIndex = tutorials.indexOf(entry);
    if (tutorialIndex === -1) {
      assert.equal(result.tutorials, null);
    } else {
      assert.equal(result.tutorials.position, tutorialIndex + 1);
      assert.equal(result.tutorials.total, tutorials.length);
      assert.equal(result.tutorials.previous?.slug, tutorials[tutorialIndex - 1]?.slug);
      assert.equal(result.tutorials.next?.slug, tutorials[tutorialIndex + 1]?.slug);
    }
  }
});

test("unpublished articles never appear in paths or recommendations", () => {
  const [first, , third] = posts;
  const available = [first, third];
  const result = getPostReadingPath(available, first.slug);
  assert.equal(result.trail.total, 2);
  assert.equal(result.trail.next.slug, third.slug);
  assert.ok(result.related.every(item => item.slug === third.slug));
  assert.equal(getPostReadingPath(available, posts[1].slug), null);
});

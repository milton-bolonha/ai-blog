const { test } = require("node:test");
const assert = require("node:assert/strict");
const lessons = require("../src/workshop/lessons.json");
const { levels } = require("../../content/trilha-arte-final.json");

test("o programa tem atividades, alternativas distintas e leituras da escola", () => {
  const posts = new Set(levels.flatMap(level => level.posts.map(post => post.slug)));
  assert.equal(lessons.length, 8);
  for (const prop of ["slug", "title", "postSlug"]) {
    assert.equal(new Set(lessons.map(lesson => lesson[prop])).size, lessons.length);
  }
  for (const lesson of lessons) {
    assert.match(lesson.slug, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.ok(posts.has(lesson.postSlug), lesson.postSlug);
    assert.ok(lesson.steps.length >= 3 && lesson.steps.every(step => step.title && step.text));
    assert.ok(lesson.exercise && lesson.question && lesson.explanation);
    assert.equal(lesson.answers.length, 3);
    assert.equal(new Set(lesson.answers).size, 3);
    assert.ok(Number.isInteger(lesson.correctIndex) && lesson.answers[lesson.correctIndex]);
  }
});

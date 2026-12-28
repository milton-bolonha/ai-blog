const { test } = require("node:test");
const assert = require("node:assert/strict");
const { levels } = require("../../content/trilha-arte-final.json");
const { coverTemplate, exampleA, exampleB } = require("../src/workshop/cover-template.cjs");
const programs = {
  pdf: require("../src/workshop/lessons.json"),
  "capa-dura": require("../src/workshop/capa-dura.json"),
};
const posts = new Set(levels.flatMap(level => level.posts.map(post => post.slug)));

test("A ficha A inclui as viradas só uma vez, com origem na borda externa", () => {
  const plan = coverTemplate(exampleA);
  assert.deepEqual(plan.base, [362, 236]);
  assert.deepEqual(plan.file, [398, 272]);
  assert.deepEqual(plan.wrap, plan.file);
  assert.deepEqual(plan.x, [18, 178, 189, 209, 220, 380]);
  assert.deepEqual(plan.y, [18, 254]);
});

test("A ficha B separa a sangria de corte das viradas e desloca as guias", () => {
  const plan = coverTemplate(exampleB);
  assert.deepEqual(plan.base, [350, 236]);
  assert.deepEqual(plan.wrap, [390, 276]);
  assert.deepEqual(plan.file, [396, 282]);
  assert.deepEqual(plan.x, [23, 183, 188, 208, 213, 373]);
  assert.deepEqual(plan.y, [23, 259]);
});

test("O gabarito aceita décimos em português e rejeita campos incompletos", () => {
  assert.deepEqual(coverTemplate({ ...exampleA, turn: "18,1", spine: "20.1" }).file, [398.3, 272.2]);
  for (const turn of ["", "0", "-1", "1.", "1,12", "1e2", "2cm", "Infinity"]) {
    assert.equal(coverTemplate({ ...exampleA, turn }), null);
  }
});

for (const [course, lessons] of Object.entries(programs)) {
  test(course + " tem atividades, alternativas distintas e leituras da escola", () => {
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
}

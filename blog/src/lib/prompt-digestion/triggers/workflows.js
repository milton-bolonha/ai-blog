const { describeAgenda } = require("../lib/schedule-gpt");
const settings = require("../../../../../content/settings/autoPost.json");

console.log(describeAgenda(settings));
require("./post-schedule");

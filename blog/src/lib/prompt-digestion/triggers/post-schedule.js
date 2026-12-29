const path = require("node:path");
const { futurePosts } = require("../lib/schedule-post");

const dates = futurePosts(path.resolve(__dirname, "../../../../../content"));
console.log("Artigos futuros (UTC) · " + dates.length);
for (const date of dates) console.log(date);

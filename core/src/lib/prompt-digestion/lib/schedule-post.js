const fs = require("fs-extra");
const path = require("path");
const cron = require("./cron");

async function schedulingPosts(scheduledPosts, workflowsFolder) {
  if (!Array.isArray(scheduledPosts)) throw new Error("Missing scheduled post data");
  for (const post of scheduledPosts) {
    if (new Date(post.date) > new Date()) {
      await createNetlifyBuildYML(post.date, workflowsFolder);
    }
  }
}

async function createNetlifyBuildYML(postDate, workflowsFolder = path.resolve(__dirname, "../../../../../.github/workflows")) {
  const dateObj = new Date(postDate);
  const cronSchedule = `${dateObj.getUTCMinutes()} ${dateObj.getUTCHours()} ${dateObj.getUTCDate()} ${
    dateObj.getUTCMonth() + 1
  } *`;
  const dateString = dateObj.toISOString().split("T")[0]; // YYYY-MM-DD
  const filePath = path.join(workflowsFolder, `netlify-build-${dateString}.yml`);
  fs.writeFileSync(filePath, cron(cronSchedule));
}

function cleanOldBuildYMLFiles(workflowDir) {
  const files = fs.readdirSync(workflowDir);
  const buildFiles = files.filter((file) => file.startsWith("netlify-build-"));

  const now = new Date();
  const todayString = now.toISOString().split("T")[0];

  buildFiles.forEach((file) => {
    const datePart = file.match(/^netlify-build-(\d{4}-\d{2}-\d{2})\.yml$/);
    if (datePart) {
      const buildDate = datePart[1];
      if (buildDate < todayString) {
        // Compara a data do arquivo com a data de hoje
        const filePath = path.join(workflowDir, file);
        fs.unlinkSync(filePath);
      }
    }
  });
}

module.exports = {
  createNetlifyBuildYML,
  cleanOldBuildYMLFiles,
  schedulingPosts,
};

const fs = require("fs-extra");
const path = require("path");
const cron = require("./cron");
const { DateTime } = require("luxon"); // Usar luxon para manipulação de tempo

// Função para gerar o cron schedule
async function generateGPTWorkFlow(workflowsFolderPath, autoPostData) {

  const {
    aiUrlFrequency,
    weeklyPostDay,
    autoPostHourTime,
    autoPostMinutesTime,
    everyXDays,
  } = autoPostData;
  const postFrequencyLower = aiUrlFrequency?.toLowerCase();
  const weeklyPostDayLower = weeklyPostDay?.toLowerCase() || "off";
  const autoPostHourTimeVar = Number(autoPostHourTime === "" ? 8 : autoPostHourTime ?? 8);
  const autoPostMinutesTimeVar = Number(autoPostMinutesTime || 0);
  const everyXDaysVar = Number(everyXDays || 1);
  // Mapeamento dos dias da semana para cron
  const daysOfWeek = {
    sunday: 0,
    monday: 1,
    tuesday: 2,
    wednesday: 3,
    thursday: 4,
    friday: 5,
    saturday: 6,
  };

  if (weeklyPostDayLower !== "off" && !Object.hasOwn(daysOfWeek, weeklyPostDayLower)) {
    throw new Error("Invalid editorial weekday");
  }
  const dayOfWeekCron = daysOfWeek[weeklyPostDayLower] ?? 1;

  // Obter a data atual no fuso horário do cliente (Pacific Time)
  const pacificTime = DateTime.local().setZone("America/Los_Angeles");
  let cronSchedule;

  // Converter o horário de postagem do cliente (Pacific Time) para UTC
  const postHourUTC = pacificTime
    .set({ hour: autoPostHourTimeVar, minute: autoPostMinutesTimeVar })
    .toUTC().hour;


  switch (postFrequencyLower) {
    case "daily":
      // Todos os dias no mesmo horário
      cronSchedule = `${autoPostMinutesTimeVar} ${postHourUTC} */1 * *`;
      break;

    case "every (n) days":
      // A cada X dias
      cronSchedule = `${autoPostMinutesTimeVar} ${postHourUTC} */${everyXDaysVar} * *`;
      break;

    case "weekly":
      // Uma vez por semana no dia especificado
      cronSchedule = `${autoPostMinutesTimeVar} ${postHourUTC} * * ${dayOfWeekCron}`;
      break;

    case "monthly":
      // Uma vez por mês
      cronSchedule = `${autoPostMinutesTimeVar} ${postHourUTC} ${everyXDaysVar} * *`;
      break;

    case "once":
      // Uma vez em uma data específica
      cronSchedule = `${autoPostMinutesTimeVar} ${postHourUTC} ${pacificTime.day} ${pacificTime.month} *`;
      break;

    case "off":
      // Não criar cron
      console.log("Postagem desativada.");
      return;

    default:
      console.error("Frequência não suportada.");
      return;
  }


  const day = weeklyPostDayLower === "off" ? "daily" : weeklyPostDayLower;
  const fileName = path.join(workflowsFolderPath, `gpt-schedule-${postFrequencyLower}-${day}.yml`);
  fs.writeFileSync(fileName, cron(cronSchedule, "gptSchedule"));
}

// Função para limpar arquivos antigos
function deleteGPTWorkflows(workflowsFolderPath) {
  const files = fs.readdirSync(workflowsFolderPath);
  const buildFiles = files.filter((file) => file.startsWith("gpt-schedule-"));

  buildFiles.forEach((file) => {
    const filePath = path.join(workflowsFolderPath, file);
    fs.unlinkSync(filePath);
  });
}

module.exports = {
  generateGPTWorkFlow,
  deleteGPTWorkflows,
};

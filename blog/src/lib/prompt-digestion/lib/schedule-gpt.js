// Compatibilidade para o comando workflows. Nenhuma mudança de configuração chama a IA.
function describeAgenda(settings) {
  return settings.aiUrlFrequency === "Off"
    ? "Agenda antiga desativada."
    : "A agenda antiga foi aposentada. Use as configurações de Ads Post para agendar.";
}

module.exports = { describeAgenda };

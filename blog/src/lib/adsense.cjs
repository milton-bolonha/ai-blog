function isPublisherId(value) {
  return typeof value === "string" && /^ca-pub-\d{16}$/.test(value)
    && value !== "ca-pub-0000000000000000" && value !== "ca-pub-1234567890123456";
}

function getAdUnitSettings(client, slot) {
  if (!isPublisherId(client) || typeof slot !== "string" || !/^\d{10}$/.test(slot) || slot === "0000000000") return null;
  return { client, slot };
}

function getMeasurementId(id) {
  if (typeof id !== "string" || !/^(G-[A-Z0-9]+|UA-\d+-\d+)$/.test(id) || /^G-X+$/.test(id)) return null;
  return id;
}

module.exports = { isPublisherId, getAdUnitSettings, getMeasurementId };

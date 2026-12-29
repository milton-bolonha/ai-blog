const DigestPipeline = require("..");

// Apenas pedido explícito. A agenda e o build do site não passam por este comando.
const pipeline = new DigestPipeline(
  { promptDigestion: true },
  { draftsPath: null },
  {},
  true
);
pipeline.run();

const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

// Os nove CRUDs completos usam a API e são testados separadamente; este script cobre os mocks restantes.
require.extensions['.ts'] = (module, filename) => {
  const source = fs.readFileSync(filename, 'utf8');
  const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    fileName: filename,
  });
  module._compile(output.outputText, filename);
};

const { medicationRepository } = require('../src/services/medicationRepository.ts');
const { buildStaticPixPayload } = require('../src/features/campaigns/pixPayload.ts');

async function verify() {
  assert(buildStaticPixPayload('pix@gatosdacorte.org.br').includes('pix@gatosdacorte.org.br'));

  const medication = await medicationRepository.submit({ personName: 'Não guardar', attachments: [] });
  assert(!JSON.stringify(medication).includes('Não guardar'));

  console.log('Mocks de formulários, Pix demonstrativo e privacidade dos recibos: OK');
}

verify().catch((error) => { console.error(error); process.exitCode = 1; });

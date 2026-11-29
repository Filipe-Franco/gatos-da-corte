const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

require.extensions['.ts'] = (module, filename) => {
  const source = fs.readFileSync(filename, 'utf8');
  const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    fileName: filename,
  });
  module._compile(output.outputText, filename);
};

const { campaignRepository } = require('../src/services/campaignRepository.ts');

async function verify() {
  await require('./admin-test-login.cjs')();
  const draft = {
    title: 'Teste temporário de campanha', description: 'Registro fictício de verificação',
    goalCents: 10000, raisedCents: 1250, startsOn: '2026-11-21',
    endsOn: '2099-12-31', pixKey: 'chave-ficticia-teste', published: false,
  };
  let id;
  try {
    const created = await campaignRepository.create(draft);
    id = created.id;
    assert.equal(created.published, false);
    assert.equal(created.startsOn, draft.startsOn);
    assert.equal(created.endsOn, draft.endsOn);
    assert.equal(created.pixKey, draft.pixKey);
    assert.equal(created.daysRemaining, Math.max(0, Math.ceil((Date.UTC(2099, 11, 31) - Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate())) / 86400000)));
    assert.equal(await campaignRepository.getById(id), undefined);
    assert((await campaignRepository.listForAdmin()).some((item) => item.id === id));
    assert(!(await campaignRepository.list()).some((item) => item.id === id));
    assert.equal((await campaignRepository.getForAdminById(id)).title, draft.title);

    const published = await campaignRepository.update(id, { ...draft, published: true, title: 'Campanha publicada' });
    assert.equal(published.published, true);
    assert.equal((await campaignRepository.getById(id)).title, 'Campanha publicada');
    assert.equal((await campaignRepository.getById(id)).pixKey, undefined);
    assert((await campaignRepository.list()).some((item) => item.id === id));

    const hidden = await campaignRepository.update(id, { ...draft, startsOn: null, endsOn: null });
    assert.equal(hidden.daysRemaining, undefined);
    assert.equal(hidden.endsOn, null);
    assert.equal(await campaignRepository.getById(id), undefined);
  } finally {
    if (id) await campaignRepository.remove(id);
  }
  assert.equal(await campaignRepository.getForAdminById(id), undefined);
}

verify().then(() => console.log('Campanhas API: CRUD, datas e visibilidade OK'))
  .catch((error) => { console.error(error); process.exitCode = 1; });

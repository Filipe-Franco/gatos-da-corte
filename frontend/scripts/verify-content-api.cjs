const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const fs = require('node:fs');
const ts = require('typescript');

require.extensions['.ts'] = (module, filename) => {
  const source = fs.readFileSync(filename, 'utf8');
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }, fileName: filename });
  module._compile(output.outputText, filename);
};

const { adminPublicationRepository: publications } = require('../src/services/adminPublicationRepository.ts');
const { infoRepository: info } = require('../src/services/infoRepository.ts');
const { apiRequest } = require('../src/services/apiClient.ts');

async function verify() {
  await require('./admin-test-login.cjs')();
  assert((await publications.listForAdmin()).length >= 4);
  assert((await info.listForAdmin()).length >= 4);
  assert((await info.list()).some((section) => section.id === 'help' && section.actions.some((action) => action.route === 'Cats')));
  let publicationId;
  const sectionId = `teste-${randomUUID().slice(0, 8)}`;
  let sectionCreated = false;
  try {
    const publication = await publications.create({ title: 'Aviso temporário', body: 'Texto fictício', status: 'draft' });
    publicationId = publication.id;
    assert.equal(await publications.getPublished(publicationId), undefined);
    assert((await publications.listForAdmin()).some((item) => item.id === publicationId));
    await publications.update(publicationId, { title: 'Aviso publicado', body: 'Texto fictício', status: 'published' });
    assert.equal((await publications.getPublished(publicationId)).title, 'Aviso publicado');
    assert((await publications.listPublished()).some((item) => item.id === publicationId));
    const replaced = await apiRequest(`/admin/publications/${publicationId}`, { method: 'PUT', body: JSON.stringify({ title: 'Aviso substituído', body: 'Outro texto', status: 'draft' }) });
    assert.equal(replaced.status, 'draft');
    assert.equal(await publications.getPublished(publicationId), undefined);

    const section = await info.create({ id: sectionId, title: 'Seção temporária', body: 'Texto fictício', position: 10, published: false, actions: [{ label: 'Ver gatos', route: 'Cats' }] });
    sectionCreated = true;
    assert.equal(section.id, sectionId);
    assert.equal(await info.getById(sectionId), undefined);
    assert((await info.listForAdmin()).some((item) => item.id === sectionId));
    await assert.rejects(info.create({ id: sectionId, title: 'Duplicada', body: 'Texto', published: false }), (error) => error.status === 409);
    await info.updateDetails(sectionId, { title: 'Seção publicada', body: 'Texto atualizado', position: 11, published: true, actions: [{ label: 'Ver campanhas', route: 'Campaigns' }] });
    assert.equal((await info.getById(sectionId)).actions[0].route, 'Campaigns');
    assert((await info.list()).some((item) => item.id === sectionId));
    const replacedInfo = await apiRequest(`/admin/info-sections/${sectionId}`, { method: 'PUT', body: JSON.stringify({ id: sectionId, title: 'Seção final', body: 'Texto', position: 11, published: false, actions: [] }) });
    assert.equal(replacedInfo.published, false);
    assert.equal(await info.getById(sectionId), undefined);
  } finally {
    if (publicationId) await publications.remove(publicationId);
    if (sectionCreated) await info.remove(sectionId);
  }
  assert.equal(await publications.getForAdmin(publicationId), undefined);
  assert.equal(await info.getForAdmin(sectionId), undefined);
}

verify().then(() => console.log('Publicações e informações: seed, CRUD, PUT/PATCH e visibilidade OK'))
  .catch((error) => { console.error(error); process.exitCode = 1; });

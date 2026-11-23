const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const fs = require('node:fs');
const ts = require('typescript');

require.extensions['.ts'] = (module, filename) => {
  const source = fs.readFileSync(filename, 'utf8');
  const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }, fileName: filename,
  });
  module._compile(output.outputText, filename);
};

const { guideRepository } = require('../src/services/guideRepository.ts');
const { partnerRepository } = require('../src/services/partnerRepository.ts');

async function verify() {
  await require('./admin-test-login.cjs')();
  const suffix = randomUUID().slice(0, 8);
  let categoryId, articleId, partnerId;
  try {
    const category = await guideRepository.createCategory('Categoria temporária', { slug: `categoria-teste-${suffix}`, position: 7, published: false });
    categoryId = category.id;
    assert.equal(category.published, false);
    assert((await guideRepository.listCategoriesForAdmin()).some((item) => item.id === categoryId));
    assert(!(await guideRepository.listCategories()).some((item) => item.id === categoryId));

    const articleDraft = { categoryId, title: 'Artigo temporário', slug: `artigo-teste-${suffix}`, summary: 'Resumo', body: 'Conteúdo fictício', referencesText: '', published: false };
    const article = await guideRepository.createArticle(articleDraft);
    articleId = article.id;
    assert.equal(await guideRepository.getArticleById(articleId), undefined);
    assert((await guideRepository.listArticlesForAdmin()).some((item) => item.id === articleId));
    await assert.rejects(guideRepository.removeCategory(categoryId), (error) => error.status === 409);

    await guideRepository.updateArticle(articleId, { ...articleDraft, published: true });
    assert.equal(await guideRepository.getArticleById(articleId), undefined);
    await guideRepository.updateCategory(categoryId, category.name, { slug: category.slug, position: 7, published: true });
    assert.equal((await guideRepository.getArticleById(articleId)).title, articleDraft.title);
    assert((await guideRepository.listArticles()).some((item) => item.id === articleId));
    assert((await guideRepository.listCategories()).some((item) => item.id === categoryId));

    const partnerDraft = { name: 'Parceiro temporário', category: 'veterinary', description: 'Teste fictício', position: 5, published: false, socials: [{ platform: 'website', label: 'Site', url: 'https://example.org' }] };
    const partner = await partnerRepository.create(partnerDraft);
    partnerId = partner.id;
    assert.equal(await partnerRepository.getById(partnerId), undefined);
    assert((await partnerRepository.listForAdmin()).some((item) => item.id === partnerId));
    const publishedPartner = await partnerRepository.update(partnerId, { ...partnerDraft, published: true, name: 'Parceiro publicado' });
    assert.equal(publishedPartner.socials[0].url, 'https://example.org');
    assert.equal((await partnerRepository.getById(partnerId)).name, 'Parceiro publicado');
    assert((await partnerRepository.list()).some((item) => item.id === partnerId));
  } finally {
    if (partnerId) await partnerRepository.remove(partnerId);
    if (articleId) await guideRepository.removeArticle(articleId);
    if (categoryId) await guideRepository.removeCategory(categoryId);
  }
  assert.equal(await partnerRepository.getForAdminById(partnerId), undefined);
  assert.equal(await guideRepository.getArticleForAdminById(articleId), undefined);
  assert.equal(await guideRepository.getCategoryById(categoryId), undefined);
}

verify().then(() => console.log('Parceiros e Guia API: CRUD, visibilidade e vínculo OK'))
  .catch((error) => { console.error(error); process.exitCode = 1; });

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
const { adoptionRepository } = require('../src/services/adoptionRepository.ts');
const { receiptRepository } = require('../src/services/adminReceiptRepository.ts');
const { validateAdoptionForm } = require('../src/features/adoption/validation.ts');
const qrcode = require('qrcode-generator');
const { buildStaticPixPayload, ONG_PIX_KEY } = require('../src/features/campaigns/pixPayload.ts');

async function verify() {
  assert.equal(ONG_PIX_KEY, 'ajudagatosdacorte@gmail.com');
  assert.equal(
    buildStaticPixPayload('123e4567-e12b-12d1-a456-426655440000', 'Fulano de Tal', 'BRASILIA'),
    '00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***63041D3D',
  );
  const pixPayload = buildStaticPixPayload(ONG_PIX_KEY);
  assert(pixPayload.includes(`01${String(ONG_PIX_KEY.length).padStart(2, '0')}${ONG_PIX_KEY}`));
  assert.match(pixPayload, /6304[0-9A-F]{4}$/);
  const pixQr = qrcode(0, 'M');
  pixQr.addData(pixPayload);
  pixQr.make();
  assert(pixQr.getModuleCount() > 0);

  const originalFetch = global.fetch;
  global.fetch = async (_url, options) => {
    const payload = JSON.parse(options.body.get('payload_json'));
    assert.equal(payload.personName, 'Não guardar');
    return { ok: true, status: 201, json: async () => ({ protocol: 'TESTE-LOCAL', attachmentCount: 0 }) };
  };
  let medication;
  try {
    medication = await medicationRepository.submit({ personName: 'Não guardar', attachments: [] });
  } finally {
    global.fetch = originalFetch;
  }
  assert(!JSON.stringify(medication).includes('Não guardar'));

  const catId = '11111111-1111-4111-8111-111111111111';
  const validated = validateAdoptionForm({ name: 'Pessoa Exemplo', phone: '(11) 99999-0000', email: 'exemplo@example.com', city: 'São Paulo', housingType: 'apartment', hasOtherAnimals: false, adoptionReasons: 'Teste fictício', consentPrivacy: true }, catId);
  assert.equal(validated.valid, true);
  let posted;
  let patched;
  global.fetch = async (url, options = {}) => {
    const path = new URL(url).pathname;
    if (path.endsWith('/adoption-applications') && options.method === 'POST') {
      posted = JSON.parse(options.body);
      return { ok: true, status: 201, json: async () => ({ protocol: 'ADC-TESTE', catId }) };
    }
    if (path.endsWith('/admin/adoption-applications') && options.method !== 'PATCH') {
      return { ok: true, status: 200, json: async () => ({ items: [{ id: '22222222-2222-4222-8222-222222222222', protocol: 'ADC-TESTE', catId, applicantName: posted.applicantName, applicantPhone: posted.applicantPhone, applicantEmail: posted.applicantEmail, city: posted.city, answers: { housingType: posted.housingType, hasOtherAnimals: posted.hasOtherAnimals, adoptionReasons: posted.adoptionReasons }, consentPrivacy: true, status: 'submitted' }], total: 1 }) };
    }
    if (path.endsWith('/admin/cats')) {
      return { ok: true, status: 200, json: async () => ({ items: [{ id: catId, name: 'Gato Exemplo', sex: 'male', birthDate: null, approximateAgeMonths: 12, shortDescription: '', description: '', adoptionStatus: 'available', careStatus: 'healthy', castrated: true, vaccinated: true, fivFelvNegative: null, traits: [], coverPhoto: null }], total: 1 }) };
    }
    if (path.endsWith('/status') && options.method === 'PATCH') {
      patched = JSON.parse(options.body);
      return { ok: true, status: 200, json: async () => ({ status: patched.status }) };
    }
    throw new Error(`Rota inesperada: ${path}`);
  };
  try {
    const receipt = await adoptionRepository.submit(validated.input);
    assert.equal(receipt.protocol, 'ADC-TESTE');
    assert.equal(posted.applicantName, 'Pessoa Exemplo');
    assert.equal(posted.hasOtherAnimals, false);
    const [adminItem] = await receiptRepository.list('adoption');
    assert.equal(adminItem.summary, 'Pessoa Exemplo · Gato Exemplo');
    assert.equal(adminItem.sections[1].fields[1].value, '11999990000');
    assert.equal(adminItem.sections[2].fields[1].value, 'Não');
    await receiptRepository.updateStatus('adoption', receipt.protocol, 'in_review');
    assert.deepEqual(patched, { status: 'under_review' });
  } finally {
    global.fetch = originalFetch;
  }

  console.log('Formulários, fluxo de adoção pela API simulada, QR Pix e privacidade dos recibos: OK');
}

verify().catch((error) => { console.error(error); process.exitCode = 1; });

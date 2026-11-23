const { adminAuthRepository } = require('../src/services/adminAuthRepository.ts');

module.exports = async function adminTestLogin() {
  const email = process.env.GDC_TEST_ADMIN_EMAIL;
  const password = process.env.GDC_TEST_ADMIN_PASSWORD;
  if (!email || !password) throw new Error('Defina GDC_TEST_ADMIN_EMAIL e GDC_TEST_ADMIN_PASSWORD para executar testes de CRUD administrativo.');
  await adminAuthRepository.signIn({ email, password });
};

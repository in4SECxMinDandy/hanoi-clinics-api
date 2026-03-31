module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/tests/**/*.test.js'],
  coverageDirectory: 'coverage',
  collectCoverageFrom: [
    'api/**/*.js',
    '!api/index.js'
  ],
  verbose: true,
  forceExit: true,
  testTimeout: 10000
};

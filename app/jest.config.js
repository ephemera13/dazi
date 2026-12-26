module.exports = {
  preset: 'jest-expo',
  testTimeout: 15000,
  testMatch: ['**/__tests__/**/*.test.ts?(x)'],
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
};

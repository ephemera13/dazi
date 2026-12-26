module.exports = function (api) {
  const test = api.env('test');
  return {
    presets: test
      ? ['babel-preset-expo']
      : [['babel-preset-expo', { jsxImportSource: 'nativewind' }], 'nativewind/babel'],
  };
};

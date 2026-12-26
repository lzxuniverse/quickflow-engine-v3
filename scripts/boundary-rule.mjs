import path from 'node:path';

const graph = {
  core: [], tokens: ['core'], motion: ['core'], stage: ['core', 'tokens', 'motion'],
  'ui-sim': ['core', 'tokens', 'motion', 'stage'],
  'world-3d': ['core', 'tokens', 'motion', 'stage'],
  flows: ['core', 'tokens', 'motion', 'stage'],
  narrative: ['core', 'tokens', 'motion', 'stage'],
  telemetry: ['core', 'tokens', 'motion', 'stage'],
  composer: ['core', 'tokens', 'motion', 'stage'],
};
export default {
  meta: { type: 'problem', schema: [], messages: { boundary: '{{detail}}' } },
  create(context) {
    const filename = context.filename.replaceAll('\\', '/');
    const sourcePackage = /\/packages\/([^/]+)\/src\//.exec(filename)?.[1];
    if (!sourcePackage) return {};
    const hostAllowed = /\.(tsx)$/.test(filename);
    function check(node, value) {
      if (typeof value !== 'string') return;
      const report = (detail) => context.report({ node, messageId: 'boundary', data: { detail } });
      const targetPackage = /^@qf\/([^/]+)/.exec(value)?.[1];
      if (targetPackage && targetPackage !== sourcePackage && !graph[sourcePackage]?.includes(targetPackage)) report(`Forbidden dependency: ${sourcePackage} → ${targetPackage}`);
      if (value.startsWith('.')) {
        const target = path.resolve(path.dirname(filename), value).replaceAll('\\', '/');
        if (!target.startsWith(filename.split(`/packages/${sourcePackage}/src/`)[0] + `/packages/${sourcePackage}/src/`)) report('Relative imports may not escape package source; use allowed public exports.');
      }
      if (/^@qf\/[^/]+\/(src|dist|internal)(\/|$)/.test(value)) report('Private deep imports are forbidden.');
      if (/^(react|react-dom)(\/|$)/.test(value) && !hostAllowed) report('Pure entry cannot import a React runtime.');
      if (/^(remotion|@remotion\/|three$|@react-three\/)/.test(value)) report('Framework/3D adapter is outside this implemented package export.');
      if (!value.startsWith('.') && !targetPackage && !/^(react|react-dom)(\/|$)/.test(value)) report(`Undeclared package import: ${value}`);
    }
    return {
      ImportDeclaration(node) { check(node, node.source.value); },
      ExportNamedDeclaration(node) { if (node.source) check(node, node.source.value); },
      ExportAllDeclaration(node) { check(node, node.source.value); },
      ImportExpression(node) { check(node, node.source.value); },
      CallExpression(node) {
        if (node.callee.type === 'Identifier' && node.callee.name === 'require') check(node, node.arguments[0]?.value);
      },
    };
  },
};

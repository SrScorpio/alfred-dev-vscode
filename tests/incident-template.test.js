const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const repositoryRoot = path.resolve(__dirname, '..');

function readRepositoryFile(relativePath) {
  return fs.readFileSync(path.join(repositoryRoot, relativePath), 'utf8');
}

test('incident-response referencia explícitamente la plantilla de incidentes', () => {
  const skill = readRepositoryFile('skills/core/incident-response/SKILL.md');

  assert.match(skill, /docs\/project\/incidents\/YYYY-MM-DD-slug\.md/);
});

test('la plantilla de incidentes contiene responsable y fecha del postmortem', () => {
  const template = readRepositoryFile('docs/project/incidents/YYYY-MM-DD-slug.md');

  assert.match(template, /## Acciones correctivas/);
  assert.match(template, /Responsable/);
  assert.match(template, /Fecha/);
});

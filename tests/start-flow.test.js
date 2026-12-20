const assert = require('node:assert/strict');
const test = require('node:test');

const { runStartFlowCommand } = require('../out/commands/startFlow.js');

test('cancelar el QuickPick no abre el chat', async () => {
  const opened = [];

  await runStartFlowCommand({
    quickPick: async () => undefined,
    openChat: (prompt) => {
      opened.push(prompt);
    },
  });

  assert.deepEqual(opened, []);
});

test('seleccionar un flujo abre el chat con su prompt @alfred', async () => {
  const opened = [];

  await runStartFlowCommand({
    quickPick: async (items) => items.find((item) => item.id === 'quick'),
    openChat: (prompt) => {
      opened.push(prompt);
    },
  });

  assert.equal(opened.length, 1);
  assert.match(opened[0], /^@alfred /);
  assert.match(opened[0], /Quick/);
});

test('un rechazo del QuickPick se propaga y no abre el chat', async () => {
  const opened = [];
  const failure = new Error('selector no disponible');

  await assert.rejects(
    runStartFlowCommand({
      quickPick: async () => {
        throw failure;
      },
      openChat: (prompt) => {
        opened.push(prompt);
      },
    }),
    failure,
  );

  assert.deepEqual(opened, []);
});

test('si openChat falla tras informar la selección, el error se propaga', async () => {
  const informed = [];
  const failure = new Error('chat no disponible');

  await assert.rejects(
    runStartFlowCommand({
      quickPick: async (items) => items.find((item) => item.id === 'quick'),
      openChat: () => {
        throw failure;
      },
      showInformation: (message) => {
        informed.push(message);
      },
    }),
    failure,
  );

  assert.equal(informed.length, 1);
  assert.match(informed[0], /Flujo seleccionado:/);
});

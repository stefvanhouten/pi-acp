import test from 'node:test'
import assert from 'node:assert/strict'
import { toAvailableCommandsFromPiGetCommands } from '../../src/acp/pi-commands.js'

test('toAvailableCommandsFromPiGetCommands: hides extension commands by default and filters skill commands', () => {
  const data = {
    commands: [
      { name: 'x', description: 'X', source: 'extension' },
      { name: 'skill:foo', description: 'Foo', source: 'skill', location: 'user' },
      { name: 'y', source: 'prompt', location: 'project' }
    ]
  }

  const all = toAvailableCommandsFromPiGetCommands(data, { enableSkillCommands: true }).commands
  assert.deepEqual(all, [
    { name: 'skill:foo', description: 'Foo', _meta: { pi: { source: 'skill' } } },
    { name: 'y', description: '(prompt:project)', _meta: { pi: { source: 'prompt' } } }
  ])

  const includeExt = toAvailableCommandsFromPiGetCommands(data, {
    enableSkillCommands: true,
    includeExtensionCommands: true
  }).commands
  assert.deepEqual(includeExt, [
    { name: 'x', description: 'X', _meta: { pi: { source: 'extension' } } },
    { name: 'skill:foo', description: 'Foo', _meta: { pi: { source: 'skill' } } },
    { name: 'y', description: '(prompt:project)', _meta: { pi: { source: 'prompt' } } }
  ])

  const noSkills = toAvailableCommandsFromPiGetCommands(data, { enableSkillCommands: false }).commands
  assert.deepEqual(noSkills, [{ name: 'y', description: '(prompt:project)', _meta: { pi: { source: 'prompt' } } }])
})

test('toAvailableCommandsFromPiGetCommands: carries the source and file path in _meta.pi', () => {
  const data = {
    commands: [
      {
        name: 'review',
        description: 'Review staged changes',
        source: 'prompt',
        sourceInfo: { path: '/home/u/.pi/agent/prompts/review.md', source: 'local', scope: 'user' }
      }
    ]
  }

  assert.deepEqual(toAvailableCommandsFromPiGetCommands(data).commands, [
    {
      name: 'review',
      description: 'Review staged changes',
      _meta: { pi: { source: 'prompt', path: '/home/u/.pi/agent/prompts/review.md' } }
    }
  ])
})

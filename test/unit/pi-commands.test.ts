import test from 'node:test'
import assert from 'node:assert/strict'
import { parsePiCommands, toAvailableCommands } from '../../src/acp/pi-commands.js'

const data = {
  commands: [
    { name: 'x', description: 'X', source: 'extension', sourceInfo: { path: '/ext/x.ts' } },
    { name: 'mcp', description: 'MCP', source: 'extension', sourceInfo: { path: 'builtin:mcp' } },
    { name: 'skill:foo', description: 'Foo', source: 'skill', sourceInfo: { path: '/skills/foo/SKILL.md' } },
    { name: 'y', source: 'prompt', sourceInfo: { path: '/prompts/y.md' } },
    { name: 'skill:sdk', source: 'skill', sourceInfo: { path: '<inline:sdk>' } },
    { name: '  ', source: 'prompt' },
    null
  ]
}

test('parsePiCommands: keeps file paths, drops built-in sources and malformed entries', () => {
  assert.deepEqual(parsePiCommands(data), [
    { name: 'x', description: 'X', source: 'extension', path: '/ext/x.ts' },
    { name: 'mcp', description: 'MCP', source: 'extension' },
    { name: 'skill:foo', description: 'Foo', source: 'skill', path: '/skills/foo/SKILL.md' },
    { name: 'y', description: '', source: 'prompt', path: '/prompts/y.md' },
    { name: 'skill:sdk', description: '', source: 'skill' }
  ])
  assert.deepEqual(parsePiCommands(null), [])
  assert.deepEqual(parsePiCommands({ commands: 'nope' }), [])
})

test('toAvailableCommands: lists every pi command as taking optional arguments, tags its pi source and file, and hides skills when skill commands are off', () => {
  const commands = parsePiCommands(data)
  const input = { hint: 'optional arguments' }
  assert.deepEqual(toAvailableCommands(commands, { enableSkillCommands: true }), [
    { name: 'x', description: 'X', input, _meta: { pi: { source: 'extension', path: '/ext/x.ts' } } },
    { name: 'mcp', description: 'MCP', input, _meta: { pi: { source: 'extension' } } },
    { name: 'skill:foo', description: 'Foo', input, _meta: { pi: { source: 'skill', path: '/skills/foo/SKILL.md' } } },
    { name: 'y', description: '(prompt)', input, _meta: { pi: { source: 'prompt', path: '/prompts/y.md' } } },
    { name: 'skill:sdk', description: '(skill)', input, _meta: { pi: { source: 'skill' } } }
  ])
  assert.deepEqual(
    toAvailableCommands(commands, { enableSkillCommands: false }).map(c => c.name),
    ['x', 'mcp', 'y']
  )
})

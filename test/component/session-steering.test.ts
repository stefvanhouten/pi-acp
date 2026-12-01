import test from 'node:test'
import assert from 'node:assert/strict'
import { PiAcpSession } from '../../src/acp/session.js'
import { FakeAgentSideConnection, FakePiRpcProcess, asAgentConn } from '../helpers/fakes.js'

function makeSession(fileCommands: any[] = []) {
  const conn = new FakeAgentSideConnection()
  const proc = new FakePiRpcProcess()
  const session = new PiAcpSession({
    sessionId: 's1',
    cwd: process.cwd(),
    mcpServers: [],
    proc: proc as any,
    conn: asAgentConn(conn),
    fileCommands
  })
  return { conn, proc, session }
}

test('PiAcpSession: steer joins the running turn instead of queueing', async () => {
  const { proc, session } = makeSession()

  const first = session.prompt('one')
  const outcome = await session.steer('just the filenames', [{ type: 'image', data: 'x', mimeType: 'image/png' }])

  assert.equal(outcome, 'injected')
  assert.deepEqual(proc.steers, [
    { message: 'just the filenames', images: [{ type: 'image', data: 'x', mimeType: 'image/png' }] }
  ])
  assert.equal(proc.prompts.length, 1, 'steer must not start or queue a prompt')

  // The steer is absorbed by pi's running loop; the original turn settles once.
  proc.emit({ type: 'agent_start' })
  proc.emit({ type: 'agent_end' })
  proc.emit({ type: 'agent_settled' })
  assert.equal(await first, 'end_turn')
  assert.equal(proc.prompts.length, 1)
})

test('PiAcpSession: steer expands file slash commands', async () => {
  const { proc, session } = makeSession([{ name: 'hi', description: '', content: 'Say hi to $1', source: 'x' }])

  void session.prompt('one')
  await session.steer('/hi Bob')

  assert.equal(proc.steers[0]?.message, 'Say hi to Bob')
})

test('PiAcpSession: idle steer with promptRequired leaves the prompt to the client', async () => {
  const { proc, session } = makeSession()

  assert.equal(await session.steer('hello', [], { idleBehavior: 'promptRequired' }), 'promptRequired')
  assert.equal(proc.steers.length, 0)
  assert.equal(proc.prompts.length, 0)
})

test('PiAcpSession: idle steer without promptRequired starts a turn', async () => {
  const { proc, session } = makeSession()

  assert.equal(await session.steer('hello'), 'startedNewTurn')
  assert.equal(proc.steers.length, 0)
  assert.deepEqual(
    proc.prompts.map(p => p.message),
    ['hello']
  )
})

import type { AvailableCommand } from '@agentclientprotocol/sdk/unstable'

export type PiRpcCommandInfo = {
  name?: unknown
  description?: unknown
  source?: unknown
  location?: unknown
  path?: unknown
  sourceInfo?: { path?: unknown } | null
}

/**
 * Where pi got a command from, carried in the ACP command's `_meta.pi` so a
 * client can tell prompt templates from skills and extension commands and
 * read a template's file itself.
 */
export type PiCommandMeta = { source: string; path?: string }

function commandMeta(c: PiRpcCommandInfo, source: string): { pi: PiCommandMeta } | undefined {
  if (!source) return undefined
  const path = typeof c.sourceInfo?.path === 'string' ? c.sourceInfo.path : typeof c.path === 'string' ? c.path : ''
  return { pi: path ? { source, path } : { source } }
}

function describeFallback(c: PiRpcCommandInfo): string {
  const source = typeof c.source === 'string' ? c.source : ''
  const location = typeof c.location === 'string' ? c.location : ''

  const parts: string[] = []
  if (source) parts.push(source)
  if (location) parts.push(location)

  return parts.length ? `(${parts.join(':')})` : '(command)'
}

export function toAvailableCommandsFromPiGetCommands(
  data: unknown,
  opts?: { enableSkillCommands?: boolean; includeExtensionCommands?: boolean }
): {
  commands: AvailableCommand[]
  raw: PiRpcCommandInfo[]
} {
  const enableSkillCommands = opts?.enableSkillCommands ?? true
  const includeExtensionCommands = opts?.includeExtensionCommands ?? false

  const root: any = data
  const commandsRaw: PiRpcCommandInfo[] = Array.isArray(root?.commands)
    ? root.commands
    : Array.isArray(root?.data?.commands)
      ? root.data.commands
      : []

  const out: AvailableCommand[] = []

  for (const c of commandsRaw) {
    const name = typeof c?.name === 'string' ? c.name.trim() : ''
    if (!name) continue

    const source = typeof c?.source === 'string' ? c.source : ''
    if (!includeExtensionCommands && source === 'extension') continue

    if (!enableSkillCommands && name.startsWith('skill:')) continue

    const desc = typeof c?.description === 'string' ? c.description.trim() : ''

    const meta = commandMeta(c, source)
    out.push({
      name,
      description: desc || describeFallback(c),
      ...(meta && { _meta: meta })
    })
  }

  return { commands: out, raw: commandsRaw }
}

import type { ClientConn } from '../../src/acp/client-conn.js'
import type { PiRpcEvent, PiSessionStats } from '../../src/pi-rpc/process.js'

type SessionUpdateMsg = Parameters<ClientConn['sessionUpdate']>[0]

export class FakeAgentSideConnection {
  readonly updates: SessionUpdateMsg[] = []
  readonly permissionRequests: unknown[] = []
  nextPermissionResponse: { outcome: { outcome: 'selected'; optionId: string } | { outcome: 'cancelled' } } = {
    outcome: { outcome: 'selected', optionId: 'allow' }
  }

  capabilities: ClientConn['capabilities'] = null
  readonly elicitationRequests: unknown[] = []
  nextElicitationResponse: unknown = { action: 'cancel' }
  readonly extNotifications: Array<{ method: string; params: Record<string, unknown> }> = []

  async createElicitation(params: unknown): Promise<any> {
    this.elicitationRequests.push(params)
    return this.nextElicitationResponse
  }

  async extNotification(method: string, params: Record<string, unknown>): Promise<void> {
    this.extNotifications.push({ method, params })
  }

  async sessionUpdate(msg: SessionUpdateMsg): Promise<void> {
    this.updates.push(msg)
  }

  async requestPermission(
    params: unknown
  ): Promise<{ outcome: { outcome: 'selected'; optionId: string } | { outcome: 'cancelled' } }> {
    this.permissionRequests.push(params)
    return this.nextPermissionResponse
  }
}

export class FakePiRpcProcess {
  private handlers: Array<(ev: PiRpcEvent) => void> = []

  // spies
  readonly prompts: Array<{ message: string; attachments: unknown[] }> = []
  readonly steers: Array<{ message: string; images: unknown[] }> = []
  readonly extensionUiResponses: unknown[] = []
  abortCount = 0
  getSessionStatsCount = 0

  sessionStats: PiSessionStats = {}
  /** When set, `getSessionStats()` rejects with this error. */
  sessionStatsError: unknown = null

  onEvent(handler: (ev: PiRpcEvent) => void): () => void {
    this.handlers.push(handler)
    return () => {
      this.handlers = this.handlers.filter(h => h !== handler)
    }
  }

  emit(ev: PiRpcEvent) {
    for (const h of this.handlers) h(ev)
  }

  /** What `prompt()` reports pi did with the prompt. */
  promptDisposition: 'started' | 'queued' | 'handled' | undefined = undefined

  async prompt(message: string, attachments: unknown[] = []): Promise<'started' | 'queued' | 'handled' | undefined> {
    this.prompts.push({ message, attachments })
    return this.promptDisposition
  }

  async steer(message: string, images: unknown[] = []): Promise<'queued' | 'handled' | undefined> {
    this.steers.push({ message, images })
    return 'queued'
  }

  async abort(): Promise<void> {
    this.abortCount += 1
  }

  async sendExtensionUiResponse(response: unknown): Promise<void> {
    this.extensionUiResponses.push(response)
  }

  async getState(): Promise<any> {
    return {}
  }

  async getAvailableModels(): Promise<any> {
    return { models: [{ provider: 'test', id: 'model', name: 'model' }] }
  }

  async getAvailableThinkingLevels(): Promise<string[]> {
    return ['medium', 'high']
  }

  async getMessages(): Promise<any> {
    return { messages: [] }
  }

  async getSessionStats(): Promise<PiSessionStats> {
    this.getSessionStatsCount += 1
    if (this.sessionStatsError) throw this.sessionStatsError
    return this.sessionStats
  }
}

export function asAgentConn(conn: FakeAgentSideConnection): ClientConn {
  // We only implement the method(s) used by PiAcpSession in tests.
  return conn as unknown as ClientConn
}

import {
  methods,
  type AgentContext,
  type ClientCapabilities,
  type CreateElicitationRequest,
  type CreateElicitationResponse,
  type RequestPermissionRequest,
  type RequestPermissionResponse,
  type SessionNotification
} from '@agentclientprotocol/sdk/unstable'

/** The client-side ACP calls the agent and its sessions make. */
export interface ClientConn {
  sessionUpdate(params: SessionNotification): Promise<void>
  requestPermission(params: RequestPermissionRequest): Promise<RequestPermissionResponse>
  createElicitation(params: CreateElicitationRequest): Promise<CreateElicitationResponse>
  /** Send an ACP extension notification (a `_`-prefixed method). */
  extNotification(method: `_${string}`, params: Record<string, unknown>): Promise<void>
  /** What the client advertised in `initialize`; null until then. */
  capabilities: ClientCapabilities | null
}

export function clientConn(client: AgentContext): ClientConn {
  return {
    sessionUpdate: params => client.notify(methods.client.session.update, params),
    requestPermission: params => client.request(methods.client.session.requestPermission, params),
    createElicitation: params => client.request(methods.client.elicitation.create, params),
    extNotification: (method, params) => client.notify(method, params),
    capabilities: null
  }
}

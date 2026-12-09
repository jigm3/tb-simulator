/// <reference lib="webworker" />
import { handleRequest, type SimRequest } from './simCore.ts'

self.onmessage = (e: MessageEvent<SimRequest>) => {
  handleRequest(e.data, (msg) => (self as unknown as DedicatedWorkerGlobalScope).postMessage(msg))
}

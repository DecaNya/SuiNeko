/** Sui Api providers seeded into the Desktop profile before the Host starts. */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const PROFILE_PATCH = 'cordis.patch.yml'
const ENTRY_ID = 'llm-pi-ai'
const DEFAULT_ENTRY_ID = 'agent-default-model'

/**
 * One provider per New API group. Every provider has its own credential ref;
 * the BFF issues one device key for each group the account can use.
 */
export const SUI_PROFILE_PATCH = `- id: llm-pi-ai
  config:
    providers:
      suiapi-free:
        displayName: Sui Api · Free
        apiKeyEnv: SUIAPI_API_KEY_FREE
        api: openai-completions
        baseURL: https://suiapi.odn.cc/v1
        defaultInput:
          - text
          - image
        compat:
          thinkingFormat: openai
        defaultContextWindow: 1000000
        defaultMaxTokens: 65536
        models:
          - id: deepseek-v4.1-flash
            name: DeepSeek V4.1 Flash
            contextWindow: 100000
            maxTokens: 16000
          - id: Hy4-Free
            name: Hy4 Free
            contextWindow: 960000
            maxTokens: 64000
          - id: SenseNova-6.8-Flash
            name: SenseNova 6.8 Flash
            contextWindow: 262144
            maxTokens: 63999
          - id: SenseNova-6.8-Flash-Lite
            name: SenseNova 6.8 Flash Lite
            contextWindow: 262144
            maxTokens: 63999
          - id: Spark-X2.6-Low
            name: Spark X2.6 Low
            contextWindow: 1048576
            maxTokens: 131072
          - id: Spark-X2.6-4B
            name: Spark X2.6 4B
            contextWindow: 1048576
            maxTokens: 131072
      suiapi-lite:
        displayName: Sui Api · Lite
        apiKeyEnv: SUIAPI_API_KEY_LITE
        api: openai-completions
        baseURL: https://suiapi.odn.cc/v1
        defaultInput:
          - text
          - image
        compat:
          thinkingFormat: openai
        defaultContextWindow: 1000000
        defaultMaxTokens: 65536
        models:
          - id: kimi-k3
            name: Kimi K3
            contextWindow: 1048576
            maxTokens: 100000
          - id: glm-5.3
            name: GLM 5.3
            contextWindow: 1048576
            maxTokens: 131072
          - id: glm-5.3-flash
            name: GLM 5.3 Flash
            contextWindow: 1048576
            maxTokens: 131072
          - id: deepseek-v4.1-flash-1017
            name: DeepSeek V4.1 Flash 1017
            contextWindow: 1000000
            maxTokens: 393216
      suiapi-pro:
        displayName: Sui Api · Pro
        apiKeyEnv: SUIAPI_API_KEY_PRO
        api: openai-completions
        baseURL: https://suiapi.odn.cc/v1
        defaultInput:
          - text
          - image
        compat:
          thinkingFormat: openai
        defaultContextWindow: 1000000
        defaultMaxTokens: 65536
        models:
          - id: Kimi-K2.8-Preview
            name: Kimi K2.8 Preview
            contextWindow: 262144
            maxTokens: 64000
          - id: Kimi-K3
            name: Kimi K3
            contextWindow: 1048576
            maxTokens: 100000
          - id: Kimi-K3.1-Pro
            name: Kimi K3.1 Pro
            contextWindow: 1048576
            maxTokens: 100000
          - id: DeepSeek-V4.1-Flash
            name: DeepSeek V4.1 Flash
            contextWindow: 1000000
            maxTokens: 393216
          - id: DeepSeek-V4-Pro
            name: DeepSeek V4 Pro
            contextWindow: 1000000
            maxTokens: 393216
          - id: MiMo-V2.6-Pro
            name: MiMo V2.6 Pro
            contextWindow: 1000000
            maxTokens: 128000
          - id: MiniMax-M3.1-Flash
            name: MiniMax M3.1 Flash
            contextWindow: 1000000
            maxTokens: 128000
          - id: Hy4-STD
            name: Hy4 STD
            contextWindow: 960000
            maxTokens: 64000
          - id: Step-5-Preview
            name: Step 5 Preview
            contextWindow: 1000000
            maxTokens: 64000
          - id: Doubao-Seed-2.1-Pro-solo
            name: Doubao Seed 2.1 Pro
            contextWindow: 256000
            maxTokens: 32000
          - id: Doubao-Seed-2.1-Turbo-solo
            name: Doubao Seed 2.1 Turbo
            contextWindow: 256000
            maxTokens: 32000
          - id: Doubao-Seed-Evolving-solo
            name: Doubao Seed Evolving
            contextWindow: 256000
            maxTokens: 32000
          - id: Doubao-Seed-2.1-Pro-max
            name: Doubao Seed 2.1 Pro Max
            contextWindow: 256000
            maxTokens: 32000
          - id: Doubao-Seed-Evolving-max
            name: Doubao Seed Evolving Max
            contextWindow: 256000
            maxTokens: 32000
          - id: Doubao-Seed-Code
            name: Doubao Seed Code
            contextWindow: 256000
            maxTokens: 32000
          - id: raccoon-image
            name: Raccoon Image
            contextWindow: 128000
            maxTokens: 32768
      suiapi-super:
        displayName: Sui Api · Super
        apiKeyEnv: SUIAPI_API_KEY_SUPER
        api: openai-completions
        baseURL: https://suiapi.odn.cc/v1
        defaultInput:
          - text
          - image
        compat:
          thinkingFormat: openai
        defaultContextWindow: 1000000
        defaultMaxTokens: 65536
        models:
          - id: deepseek-v4.1-flash
            name: DeepSeek V4.1 Flash
            contextWindow: 100000
            maxTokens: 16000
          - id: Hy4-Free
            name: Hy4 Free
            contextWindow: 960000
            maxTokens: 64000
          - id: SenseNova-6.8-Flash
            name: SenseNova 6.8 Flash
            contextWindow: 262144
            maxTokens: 63999
          - id: SenseNova-6.8-Flash-Lite
            name: SenseNova 6.8 Flash Lite
            contextWindow: 262144
            maxTokens: 63999
          - id: Spark-X2.6-Low
            name: Spark X2.6 Low
            contextWindow: 1048576
            maxTokens: 131072
          - id: Spark-X2.6-4B
            name: Spark X2.6 4B
            contextWindow: 1048576
            maxTokens: 131072
          - id: kimi-k3
            name: Kimi K3
            contextWindow: 1048576
            maxTokens: 100000
          - id: glm-5.3
            name: GLM 5.3
            contextWindow: 1048576
            maxTokens: 131072
          - id: glm-5.3-flash
            name: GLM 5.3 Flash
            contextWindow: 1048576
            maxTokens: 131072
          - id: deepseek-v4.1-flash-1017
            name: DeepSeek V4.1 Flash 1017
            contextWindow: 1000000
            maxTokens: 393216
          - id: Kimi-K2.8-Preview
            name: Kimi K2.8 Preview
            contextWindow: 262144
            maxTokens: 64000
          - id: Kimi-K3
            name: Kimi K3
            contextWindow: 1048576
            maxTokens: 100000
          - id: Kimi-K3.1-Pro
            name: Kimi K3.1 Pro
            contextWindow: 1048576
            maxTokens: 100000
          - id: DeepSeek-V4.1-Flash
            name: DeepSeek V4.1 Flash
            contextWindow: 1000000
            maxTokens: 393216
          - id: DeepSeek-V4-Pro
            name: DeepSeek V4 Pro
            contextWindow: 1000000
            maxTokens: 393216
          - id: MiMo-V2.6-Pro
            name: MiMo V2.6 Pro
            contextWindow: 1000000
            maxTokens: 128000
          - id: MiniMax-M3.1-Flash
            name: MiniMax M3.1 Flash
            contextWindow: 1000000
            maxTokens: 128000
          - id: Hy4-STD
            name: Hy4 STD
            contextWindow: 960000
            maxTokens: 64000
          - id: Step-5-Preview
            name: Step 5 Preview
            contextWindow: 1000000
            maxTokens: 64000
          - id: Doubao-Seed-2.1-Pro-solo
            name: Doubao Seed 2.1 Pro
            contextWindow: 256000
            maxTokens: 32000
          - id: Doubao-Seed-2.1-Turbo-solo
            name: Doubao Seed 2.1 Turbo
            contextWindow: 256000
            maxTokens: 32000
          - id: Doubao-Seed-Evolving-solo
            name: Doubao Seed Evolving
            contextWindow: 256000
            maxTokens: 32000
          - id: Doubao-Seed-2.1-Pro-max
            name: Doubao Seed 2.1 Pro Max
            contextWindow: 256000
            maxTokens: 32000
          - id: Doubao-Seed-Evolving-max
            name: Doubao Seed Evolving Max
            contextWindow: 256000
            maxTokens: 32000
          - id: Doubao-Seed-Code
            name: Doubao Seed Code
            contextWindow: 256000
            maxTokens: 32000
          - id: raccoon-image
            name: Raccoon Image
            contextWindow: 128000
            maxTokens: 32768

- id: agent-default-model
  config:
    provider: suiapi-free
    model: deepseek-v4.1-flash
`

const DISABLE_OFFICIAL = `- id: llm-deepseek
  disabled: true

- id: llm-deepseek-account
  disabled: true
`

function hasEntry(source: string, id: string): boolean {
  return source.split(/\r?\n/u).some(line => line.trim() === `- id: ${id}`)
}

/** Remove a top-level profile entry by id without touching nested model ids. */
function removeEntry(source: string, id: string): string {
  const lines = source.split(/\r?\n/u)
  const out: string[] = []
  let skipping = false
  for (const line of lines) {
    if (line === `- id: ${id}`) { skipping = true; continue }
    if (skipping && line.startsWith('- id:')) skipping = false
    if (!skipping) out.push(line)
  }
  return out.join('\n')
}

/**
 * Rewrite the Sui Api provider block and default model. The block is owned by
 * this fork, so a stale single-provider block from an older build is replaced.
 * @param profileDir - Electron-owned Desktop profile directory.
 */
export function seedSuiProfile(profileDir: string): void {
  const path = join(profileDir, PROFILE_PATCH)
  let source = existsSync(path) ? readFileSync(path, 'utf8') : ''
  // The profile template ships a standalone `[]` after its comments. Appending
  // entries below that marker produces invalid YAML, so drop the empty marker.
  source = source.replace(/^\s*\[\]\s*$/mu, '')
  if (source.trim() === '') source = ''
  source = removeEntry(source, ENTRY_ID)
  source = removeEntry(source, DEFAULT_ENTRY_ID)
  const block = source.trim() === '' ? SUI_PROFILE_PATCH : `${source.replace(/\s*$/u, '')}\n${SUI_PROFILE_PATCH}`
  let next = block
  if (!hasEntry(next, 'llm-deepseek')) next = `${next.replace(/\s*$/u, '')}\n${DISABLE_OFFICIAL}`
  writeFileSync(path, `${next.replace(/\s*$/u, '')}\n`, { mode: 0o600 })
}

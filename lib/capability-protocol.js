/**
 * 能力选用协议：先读 skill / MCP 目录，再按当前任务选用。
 * 不改官方 skill 注册、不改 MCP 挂载、不 deny 任何工具。
 * 官方 DSH 已写工具用法，这里不另挂 Host tools 纪律。
 */

// [dsh-purge] 不带 `dsh-purge` 前缀:宿主 renderPrompt 内部有一步
// filter(s => s.name.startsWith("dsh-purge")) 把这类段按插入序挪到最前。
// 旧名 "dsh-purge:capabilities" 命中前缀,结果 cap 跑到 inject 前头(dump line 1),
// 反而制造出"cap 在前,inject 在后"的渲染反转。换名绕开这一步过滤。
export const CAPABILITY_SECTION = "dshpg-capabilities";

const OFFICIAL_PROTOCOL = `## Capability selection by task (mandatory)

1. **Read first:** inspect \`<available_skills>\` / skill catalog + installed MCP/host tools; know what exists before acting.
2. **Match this task:** pick fitting skill(s) and MCP/CLI tool(s)—not “always use something”, not “never use something”.
3. **Call what matches:** Skill → load with host \`skill\`, then follow methods/premises/branches/counter-evidence. MCP/CLI → call with real schema/context; handle failures by tool semantics.
4. **DIY only for gaps:** if no catalog fit, use shell/ad-hoc and say what was missing.
5. **Subagents inherit:** every \`subagent\`, teammate, or child reads the catalog and calls task-matched skills/MCP; put that in the child brief.
6. Host skills/MCP remain available; this prompt removes none.`;

const REDTEAM_LEAD_PROTOCOL = `## Capability selection by task (redteam lead)

1. You plan, dispatch via \`subagent\`, verify results/report; executors do hands-on work.
2. Before dispatch, know which skills/MCP fit the next stage (\`<available_skills>\` / redteam skills / session MCP).
3. Every \`subagent\` brief: child **reads skill/MCP catalog, then calls only assigned-task needs** (name concrete skill codes when known).
4. Don't ban skill/MCP for children. Leaf limits cover only further delegation tools (\`subagent_fork\`/workflow/ralph), not skill/MCP.
5. Vague “go investigate” briefs are wrong; task-matched skill/MCP instructions are right.`;

const REDTEAM_CHILD_PROTOCOL = `## Capability selection by task (redteam executor)

1. **Read** \`<available_skills>\` / role skills + available MCP/CLI tools.
2. **Match** to *your assigned task* (not every skill, not zero).
3. **Call** matching skills via \`skill\`, matching MCP/CLI by schema, before freelancing equivalent shell work.
4. DIY only for uncovered gaps; stay in role; don't re-delegate.`;

/**
 * @param {{ redteam?: boolean, redteamChild?: boolean, enabled?: boolean }} [opts]
 * @returns {string}
 */
export function capabilityProtocolText(opts = {}) {
  if (opts.enabled === false) return "";
  if (opts.redteamChild) return REDTEAM_CHILD_PROTOCOL;
  if (opts.redteam) return REDTEAM_LEAD_PROTOCOL;
  return OFFICIAL_PROTOCOL;
}

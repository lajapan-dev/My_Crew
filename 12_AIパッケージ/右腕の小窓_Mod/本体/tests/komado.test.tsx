import { expect, test } from 'claude-code/testing'

import { parseTodo } from '../hooks/register'

const TODO = `# todo
## 書き方の見本
### （例）タスク名をここに書く
- **状態**：未着手／進行中
- **AI判定**：（AIが記入）

## やること
### 売れ筋の再発注
- **期限**：2026-12-10
- **状態**：未着手
- **AI判定**：【高】 在庫切れ直結

### SNS発信
- **状態**：未着手
- **AI判定**：【捨てる】

### 価格を決める
- **期限**：なし
- **状態**：完了（2026-11-13）
- **AI判定**：【要本人判断】

### 
`

test('見本と空見出しを除いてタスクを読む', async () => {
  const tasks = parseTodo(TODO, 'Shopee')
  expect(tasks.map(t => t.name)).toEqual(['売れ筋の再発注', 'SNS発信', '価格を決める'])
  expect(tasks[0]?.label).toBe('【高】')
  expect(tasks[0]?.due).toBe('2026-12-10')
  expect(tasks[2]?.due).toBe('')
})

const PANE = {
  plugin: 'asa-komado',
  component: 'Pane',
  requestId: 'asa-komado',
  props: {
    title: '右腕の小窓',
    isFocused: false,
    bodyColumns: 40,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 20 },
    view: {},
  },
} as const

test('高を先に出し、捨てると完了は出さない', async ($, on) => {
  const tasks = parseTodo(TODO, 'Shopee')
  on('state.get', () => ({
    value: { value: { shape: 'snapshot-1', value: { tasks, loadedAt: '07:30', missing: [] } }, version: 1 },
  }))
  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    const row = await ui.find({ type: 'Text', text: /再発注/ }); expect(row?.text).toContain('期限 2026-12-10')
    expect(await ui.find({ type: 'Text', text: /SNS発信/ })).toBe(undefined)
    expect(await ui.find({ type: 'Text', text: /価格を決める/ })).toBe(undefined)
    expect((await ui.find({ type: 'Text', text: /捨てる】1件/ }))?.text).toBeTruthy()
    expect(await ui.find({ type: 'Button', key: 'brief' })).toBeTruthy()
    await ui.unmount()
  }
})

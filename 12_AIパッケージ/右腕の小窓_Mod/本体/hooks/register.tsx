import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Snapshot, Task } from '../types'

// 右腕の小窓：08_todo のやることを AI判定の順に並べ、
// 朝ブリーフをボタン1つで呼び出す。ファイルは読むだけで、書き換えない。

const PANE = 'asa-komado'
const TITLE = '右腕の小窓'

const FILES = [
  { path: '08_todo/todo_Shopee.md', area: 'Shopee' },
  { path: '08_todo/todo_AI研修.md', area: 'AI研修' },
  { path: '08_todo/todo_仕組み化.md', area: '仕組み化' },
] as const

// 並べる順。上ほど先に見る。
const ORDER = ['【高】', '【要本人判断】', '【中】', '【振れる】', '【仕組み化候補】', '【コンテンツ資産化】', '【低】', '未判定']

const EMPTY: Snapshot = { tasks: [], loadedAt: '', missing: [] }
const snapshot = atom({ plugin: 'asa-komado', key: 'snapshot' } as const, EMPTY, {
  shape: 'snapshot-1',
})

/** todoファイル1つを読み、### 見出しごとのタスクに分ける。 */
export const parseTodo = (text: string, area: string): Task[] => {
  const tasks: Task[] = []
  const blocks = text.split(/\n(?=### )/)
  for (const block of blocks) {
    if (!block.startsWith('### ')) continue
    const name = (block.split('\n')[0] ?? '').slice(4).trim()
    if (name === '' || name.startsWith('（例）')) continue
    const field = (key: string) => {
      const found = block.match(new RegExp(`\\*\\*${key}\\*\\*[：:]\\s*(.*)`))
      return (found?.[1] ?? '').trim()
    }
    const status = field('状態') || '未着手'
    const judged = field('AI判定').match(/【[^】]+】/)?.[0] ?? '未判定'
    const due = field('期限')
    tasks.push({
      name,
      area,
      label: judged,
      due: due === 'なし' || due.startsWith('YYYY') ? '' : due,
      status,
    })
  }
  return tasks
}

const isOpen = (task: Task) => !task.status.startsWith('完了')

const rank = (label: string) => {
  const at = ORDER.indexOf(label)
  return at === -1 ? ORDER.length : at
}

const clockText = (ms: number) => {
  const d = new Date(ms + 9 * 60 * 60 * 1000)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`
}

/** 3つのtodoファイルを読み直し、小窓とステータス表示を更新する。 */
async function reload($: EngineInterface): Promise<void> {
  const tasks: Task[] = []
  const missing: string[] = []
  for (const file of FILES) {
    try {
      tasks.push(...parseTodo(await $.fs.read(file.path), file.area))
    } catch {
      missing.push(file.path)
    }
  }
  const loadedAt = clockText(await $.clock.now())
  await update($, snapshot, () => ({ tasks, loadedAt, missing }))

  const open = tasks.filter(isOpen)
  const high = open.filter(t => t.label === '【高】').length
  $.ui.status(`右腕：未完了 ${open.length}件／【高】${high}件`)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const ran = await next(e)
    await $.command.register({
      name: 'komado',
      description: '右腕の小窓（やること一覧と朝ブリーフのボタン）を開く',
    })
    await reload($)
    void $.ui.open({ id: PANE, title: TITLE })
    return ran
  })

  on('command.run', { command: 'komado' }, async $ => {
    await reload($)
    await $.ui.open({ id: PANE, title: TITLE })
    return { text: '右腕の小窓を開きました。' }
  })

  // AIが todo を書き換えたら、小窓も読み直す。
  on('tool.call', async ($, e, next) => {
    const ran = await next(e)
    if ((e.tool === 'Write' || e.tool === 'Edit') && JSON.stringify(e).includes('08_todo')) {
      await reload($)
    }
    return ran
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Button, Text } = $.ui.resolve(e)
    const snap = await read($, snapshot)
    const open = snap.tasks.filter(isOpen)
    const dropped = open.filter(t => t.label === '【捨てる】').length
    const shown = open
      .filter(t => t.label !== '【捨てる】')
      .sort((a, b) => rank(a.label) - rank(b.label))
    const labels = [...new Set(shown.map(t => t.label))]
    const shikumi = open.find(t => t.area === '仕組み化')

    return (
      <Box flexDirection="column" gap={1}>
        <Box gap={1}>
          <Button
            key="brief"
            variant="primary"
            label="朝ブリーフを出す"
            onPress={() =>
              $.prompt.submit({
                text: '朝ブリーフ',
                asUser: true,
                consent: '右腕の小窓で「朝ブリーフを出す」を押した',
              })
            }
          />
          <Button key="reload" label="読み直す" onPress={() => reload($)} />
        </Box>

        <Text dimColor>
          {snap.loadedAt === ''
            ? 'まだ読み込んでいません'
            : `未完了 ${open.length}件（${snap.loadedAt} 読込）`}
        </Text>

        {shown.length === 0 && snap.loadedAt !== '' && (
          <Text dimColor>未完了のやることはありません。</Text>
        )}

        {labels.map(label => (
          <Box flexDirection="column">
            <Text bold>{label}</Text>
            {shown
              .filter(t => t.label === label)
              .map(t => (
                <Text>
                  ・{t.name}
                  <Text dimColor>
                    {' '}（{t.area}
                    {t.due === '' ? '' : `／期限 ${t.due}`}
                    {t.status === '未着手' ? '' : `／${t.status}`}）
                  </Text>
                </Text>
              ))}
          </Box>
        ))}

        {shikumi !== undefined && (
          <Box flexDirection="column">
            <Text bold>今週の仕組み化枠（候補）</Text>
            <Text>・{shikumi.name}</Text>
          </Box>
        )}

        {dropped > 0 && <Text dimColor>【捨てる】{dropped}件は表示していません</Text>}
        {snap.missing.length > 0 && (
          <Text dimColor>読めなかったファイル：{snap.missing.join('、')}</Text>
        )}
      </Box>
    )
  })
}

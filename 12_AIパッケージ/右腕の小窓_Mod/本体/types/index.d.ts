export type Task = {
  /** タスク名（todoファイルの ### 見出し） */
  name: string
  /** どの事業のtodoか：AI研修／Shopee／仕組み化 */
  area: string
  /** AI判定の最初のラベル（【高】など）。未判定は「未判定」 */
  label: string
  /** 期限。書かれていなければ空 */
  due: string
  /** 状態。書かれていなければ「未着手」 */
  status: string
}

export type Snapshot = {
  tasks: Task[]
  /** 読み込んだ時刻（日本時間 HH:MM）。まだなら空 */
  loadedAt: string
  /** 読めなかったファイルの名前 */
  missing: string[]
}

declare module 'claude-code' {
  interface PluginState {
    'asa-komado': { snapshot: Shaped<Snapshot> }
  }
}

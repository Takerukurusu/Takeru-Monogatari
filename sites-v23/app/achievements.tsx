"use client"
import SiteImage from "next/image"
import { useMemo, useState, type ReactNode } from "react"
import { Check, ChevronRight, Lock, Medal, Trophy } from "lucide-react"
import type { EventRow, Task, Baseline } from "./data"
import {
  RANKS,
  achievementStats,
  badgeStates,
  filterAchievements,
  isEquipped,
  kindOf,
  rankOf,
  recentUnlocks,
  seriesProgress,
} from "./achievement-logic"

// 6.1 suite, real wiring: achievement hall.
// Read-only view over the loaded records. Tapping any card or badge uses
// the page's existing open() editor, so every write still goes through
// the same save path and confirmation rules as before. Nothing here
// awards EXP or marks anything unlocked on its own.
type L = (c: string, j: string) => string

const KIND_LABELS: [string, string][] = [
  ["普通", "通常"],
  ["可装备称号", "装備可能"],
  ["系列", "シリーズ"],
  ["隐藏", "隠し"],
]

export function AchievementHall({
  records,
  all,
  paid,
  entries,
  settled,
  equipped,
  ja,
  l,
  title,
  txt,
  fmtDate,
  open,
  settledRow,baseline,
}: {
  baseline?:Baseline
  records: Task[]
  all: Task[]
  paid: ReadonlySet<string>
  entries: EventRow[]
  settled: Task[]
  equipped: string
  ja: boolean
  l: L
  title: (t: Task) => string
  txt: (t: Task, k: "note" | "next") => string
  fmtDate: (stamp: string) => string
  open: (t: Task) => void
  settledRow: (t: Task) => ReactNode
}) {
  const [filter, setFilter] = useState(-1)
  const badges = useMemo(() => badgeStates(all, paid,baseline), [all, paid,baseline])
  const stats = useMemo(
    () => achievementStats(records, badges, entries, settled),
    [records, badges, entries, settled],
  )
  const recent = useMemo(() => recentUnlocks(entries, 5), [entries])
  const shown = useMemo(() => filterAchievements(records, filter), [records, filter])
  const stateLabel = (t: Task) =>
    l(["未开始", "进行中", "已完成", "待确认"][t.status] || "未开始",
      ["未着手", "進行中", "クリア", "要確認"][t.status] || "未着手")

  return (
    <>
      <section className="achStats" aria-label={l("成就总览", "実績の概要")}>
        <div>
          <b>{stats.total}</b>
          <small>{l("图鉴收录", "図鑑収録")}</small>
        </div>
        <div>
          <b>
            {stats.badgesUnlocked}/{stats.badgesTotal}
          </b>
          <small>{l("隐藏徽章", "隠しバッジ")}</small>
        </div>
        <div>
          <b>
            {stats.seriesTotal ? `${stats.seriesDone}/${stats.seriesTotal}` : "—"}
          </b>
          <small>{l("系列进度", "シリーズ進捗")}</small>
        </div>
        <div>
          <b>{stats.settledCount}</b>
          <small>
            {l("已结算任务", "精算済み")}
            {stats.settledExp ? ` · +${stats.settledExp} EXP` : ""}
          </small>
        </div>
        <p className="achKinds">
          {KIND_LABELS.map(([c, j], i) => (
            <span key={i}>
              {l(c, j)} {stats.byKind[i]}
            </span>
          ))}
          {RANKS.filter((r) => stats.byRank[r]).map((r) => (
            <span key={r} className="rankBadge">
              {r} × {stats.byRank[r]}
            </span>
          ))}
          {stats.majorCount > 0 && (
            <span>
              {l("S/SS 结算", "S/SS 精算")} {stats.majorCount}
            </span>
          )}
        </p>
      </section>

      <section>
        <h3>
          <Trophy />
          {l("最近解锁", "最近の解放")}
        </h3>
        {recent.length ? (
          recent.map(({ task: t, stamp, award, rank }) => (
            <button type="button" className="line" key={t.id} onClick={() => open(t)}>
              <span className="grow">
                {rank ? `${rank} · ` : ""}
                {title(t)}
                <small>{fmtDate(stamp)}</small>
              </span>
              <em>+{award} EXP</em>
              <ChevronRight />
            </button>
          ))
        ) : (
          <small>
            {l(
              "站内尚无结算记录；历史成就已收录在下方图鉴中。",
              "サイト内での精算はまだありません。過去の実績は下の図鑑に収録済みです。",
            )}
          </small>
        )}
      </section>

      {stats.series.length > 0 && (
        <section>
          <h3>
            <Medal />
            {l("系列进度", "シリーズ進捗")}
          </h3>
          {stats.series.map(({ task: t, progress: p }) => (
            <button type="button" className="line achSeries" key={t.id} onClick={() => open(t)}>
              <span className="grow">
                {title(t)}
                <span className="track" aria-hidden="true">
                  <i style={{ width: p.pct + "%" }} />
                </span>
                <small>
                  {p.done} / {p.total} · {p.pct}%
                  {p.done >= p.total
                    ? l(" · 已集齐", " · コンプリート")
                    : l(` · 还差 ${p.total - p.done}`, ` · あと ${p.total - p.done}`)}
                </small>
              </span>
              <ChevronRight />
            </button>
          ))}
        </section>
      )}

      <div className="chips" role="group" aria-label={l("成就分类", "実績の分類")}>
        <button type="button" aria-pressed={filter < 0} className={filter < 0 ? "chosen" : ""} onClick={() => setFilter(-1)}>
          {l("全部", "すべて")} {stats.total}
        </button>
        {KIND_LABELS.map(([c, j], i) => (
          <button
            type="button"
            aria-pressed={filter === i}
            key={i}
            className={filter === i ? "chosen" : ""}
            onClick={() => setFilter(i)}
          >
            {l(c, j)} {stats.byKind[i]}
          </button>
        ))}
      </div>

      {shown.map((t) => {
        const rank = rankOf(t)
        const progress = seriesProgress(t)
        const worn = isEquipped(t, equipped)
        return (
          <section key={t.id} className="record achCard">
            <button type="button" className="line" onClick={() => open(t)}>
              <Trophy />
              <strong className="grow">
                {title(t)}
                {ja && t.title !== title(t) && <small>{t.title}</small>}
              </strong>
              {worn && (
                <em className="achWorn">
                  <Check />
                  {l("装备中", "装備中")}
                </em>
              )}
              <ChevronRight />
            </button>
            <p>{txt(t, "note").replaceAll("｜", " · ")}</p>
            {progress && (
              <>
                <div className="track" aria-hidden="true">
                  <i style={{ width: progress.pct + "%" }} />
                </div>
                <small>
                  {progress.done} / {progress.total} · {progress.pct}%
                </small>
              </>
            )}
            <p className="achMeta">
              <span>{l(...KIND_LABELS[kindOf(t)])}</span>
              {rank && <span className="rankBadge">RANK {rank}</span>}
              {t.date && <span>{t.date}</span>}
            </p>
          </section>
        )
      })}
      {!shown.length && (
        <section>
          <small>{l("这一类还没有收录。", "この分類はまだ収録がありません。")}</small>
        </section>
      )}

      <section>
        <h3>
          <Lock />
          {l("隐藏成就", "隠し実績")}
          <em>
            {stats.badgesUnlocked}/{stats.badgesTotal}
          </em>
        </h3>
        {badges.map((b) => (
          <button type="button"
            className="line"
            key={b.id}
            disabled={!b.quest}
            onClick={() => b.quest && open(b.quest)}
          >
            {b.id === "s5" ? (
              baseline?.profilePresentation?<SiteImage unoptimized width={48} height={48} loading="lazy" src="/rourou.webp" alt={l(b.name,b.jName)}/>:<span className="lockedArt" role="img" aria-label={ja?"架空の記念カード":"示例纪念卡"}>◇</span>
            ) : b.unlocked ? (
              <Trophy />
            ) : (
              <Lock />
            )}
            <span className="grow">
              {b.unlocked ? l(b.name, b.jName) : "？？？"}
              <small>{l(b.desc, b.jDesc)}</small>
              {!b.unlocked && b.quest && (
                <small>
                  {l("关联任务", "対応クエスト")} · {stateLabel(b.quest)}
                  {b.quest.due ? ` · ${b.quest.due}${l(" 截止", " 期限")}` : ""}
                </small>
              )}
            </span>
            <em>{b.unlocked ? l("已解锁", "解放済み") : l("未解锁", "未解放")}</em>
          </button>
        ))}
        <small>
          {l(
            "纪念徽章，随实际任务进度解锁，不另发经验。点徽章打开关联任务。",
            "記念バッジ。対応するクエストの完了で解放。追加EXPなし。タップで対応クエストを開きます。",
          )}
        </small>
      </section>

      <h3>
        {l("已结算任务", "精算済みクエスト")}
        <em>{settled.length}</em>
      </h3>
      {settled.map(settledRow)}
      {!settled.length && (
        <section>
          <small>{l("暂无已结算任务。", "精算済みクエストはまだありません。")}</small>
        </section>
      )}
    </>
  )
}

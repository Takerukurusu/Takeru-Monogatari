"use client"
import { useEffect, useMemo, useRef, useState } from "react"
import { ChevronLeft, ChevronRight, Search, X } from "lucide-react"
import type { Task } from "./data"
import { searchRecords } from "./search-logic"
import { monthGrid, shiftMonth } from "./calendar-logic"

// 6.1 suite, real wiring: global search + month calendar.
// Both are read-only views over the loaded records. Picking a result uses
// the page's existing open() editor, so every write still goes through
// the same save path and confirmation rules as tapping the record itself.
type L = (c: string, j: string) => string

export function GlobalSearch({
  records,
  ja,
  l,
  title,
  sectionLabel,
  open,
  close,
}: {
  records: Task[]
  ja: boolean
  l: L
  title: (t: Task) => string
  sectionLabel: (t: Task) => string
  open: (t: Task) => void
  close: () => void
}) {
  const [q, setQ] = useState("")
  const [selectedIndex, setActive] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const exact = useMemo(() => searchRecords(records, q), [records, q])
  const [suggestions, setSuggestions] = useState<{query:string,source:Task[],rows:typeof exact}>()
  useEffect(() => {
    const term = q.trim()
    if (exact.length || term.length < 3 || term.length > 32 || /[\s\d０-９]/u.test(term)) return
    let active = true
    const timer = setTimeout(() => {
      import("./title-suggestions").then(({suggest}) => {
        if (active) setSuggestions({query:q,source:records,rows:suggest(records,term)})
      }).catch(() => {}) // Exact search remains available offline.
    }, 180)
    return () => { active = false; clearTimeout(timer) }
  }, [q,records,exact])
  const hits = !exact.length && suggestions?.query === q && suggestions.source === records ? suggestions.rows : exact
  useEffect(() => {
    input.current?.focus()
  }, [])
  const active = Math.max(0, Math.min(selectedIndex, hits.length - 1))
  const pick = (t: Task) => {
    close()
    open(t)
  }
  return (
    <div className="searchShade" onClick={close}>
      <section
        className="searchBox"
        role="dialog"
        aria-modal="true"
        aria-label={l("全局搜索", "全体検索")}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault()
            close()
          }
        }}
      >
        <h3>
          <Search />
          {l("全局搜索", "全体検索")}
          <button
            type="button"
            aria-label={l("关闭搜索", "検索を閉じる")}
            style={{ marginLeft: "auto" }}
            onClick={close}
          >
            <X />
          </button>
        </h3>
        <input
          ref={input}
          type="search"
          role="combobox"
          aria-autocomplete="list"
          aria-controls="global-search-results"
          value={q}
          placeholder={l(
            "任务 / 成就 / 车库 / 档案… 中日文、编号、日期",
            "クエスト・実績・ガレージ・記録… 日中両言語・番号・日付",
          )}
          aria-label={l("搜索全部记录", "全記録を検索")}
          aria-expanded={hits.length > 0}
          aria-activedescendant={hits.length ? "search-hit-" + active : undefined}
          onChange={(e) => { setQ(e.target.value); setActive(0) }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault()
              setActive(Math.max(0, Math.min(hits.length - 1, active + 1)))
            } else if (e.key === "ArrowUp") {
              e.preventDefault()
              setActive(Math.max(0, active - 1))
            } else if (e.key === "Enter" && hits[active]) {
              e.preventDefault()
              pick(hits[active].task)
            }
          }}
        />
        {!q.trim() && (
          <small>
            {l(
              "搜全部记录，不只任务；多个词用空格分开，全部命中才显示。金额不在结果里显示。",
              "クエスト以外も検索。複数語は空白区切りで全て一致したもののみ。金額は表示しません。",
            )}
          </small>
        )}
        {!exact.length && hits.length > 0 && <small role="status">{l("相近标题", "近いタイトル")}</small>}
        {q.trim() && !hits.length && (
          <small role="status">{l("没有找到匹配的记录", "一致する記録はありません")}</small>
        )}
        <div id="global-search-results" role="listbox" aria-label={l("搜索结果", "検索結果")}>
          {hits.map(({ task: t }, i) => (
            <button
              type="button"
              key={t.id}
              id={"search-hit-" + i}
              role="option"
              aria-selected={i === active}
              className={"line searchHit" + (i === active ? " on" : "")}
              onMouseEnter={() => setActive(i)}
              onClick={() => pick(t)}
            >
              <span className="grow">
                <strong>{title(t)}</strong>
                {ja && t.title !== title(t) && <small>{t.title}</small>}
                <small>
                  {[
                    sectionLabel(t),
                    t.code,
                    t.due ? t.due + l(" 截止", " 期限") : t.date,
                    t.arch ? l("已归档", "保管済み") : "",
                    t.section === 0 && t.status === 2 ? l("已完成", "クリア") : "",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </small>
              </span>
              <ChevronRight />
            </button>
          ))}
        </div>
        {hits.length >= 30 && (
          <small>{l("只显示最相关的 30 条，缩小关键词继续找。", "関連上位30件のみ表示。語を絞ってください。")}</small>
        )}
      </section>
    </div>
  )
}

export type CalItem = { t: Task; d: string; due: boolean }

export function MonthCalendar({
  items,
  today,
  l,
  title,
  open,
}: {
  items: CalItem[]
  today: string
  l: L
  title: (t: Task) => string
  open: (t: Task) => void
}) {
  const [month, setMonth] = useState(today.slice(0, 7))
  const [day, setDay] = useState(today)
  const weeks = useMemo(
    () =>
      monthGrid(
        month,
        today,
        items.map((e) => ({ date: e.d, done: e.t.status === 2 || e.t.arch })),
      ),
    [month, today, items],
  )
  const dayItems = items
    .filter((e) => e.d === day)
    .sort((a, b) => Number(b.due) - Number(a.due) || a.t.title.localeCompare(b.t.title))
  const weekdays = l("一 二 三 四 五 六 日", "月 火 水 木 金 土 日").split(" ")
  return (
    <section className="monthCal" aria-label={l("月历日程", "月間カレンダー")}>
      <div className="between">
        <button type="button" aria-label={l("上个月", "前月")} onClick={() => setMonth(shiftMonth(month, -1))}>
          <ChevronLeft />
        </button>
        <strong>
          {month.slice(0, 4)} · {Number(month.slice(5, 7))}
          {l(" 月", "月")}
        </strong>
        <button
          type="button"
          className="add"
          onClick={() => {
            setMonth(today.slice(0, 7))
            setDay(today)
          }}
        >
          {l("今天", "今日")}
        </button>
        <button type="button" aria-label={l("下个月", "翌月")} onClick={() => setMonth(shiftMonth(month, 1))}>
          <ChevronRight />
        </button>
      </div>
      <div className="calGrid calHead" aria-hidden="true">
        {weekdays.map((w) => (
          <span key={w}>{w}</span>
        ))}
      </div>
      {weeks.map((week) => (
        <div className="calGrid" key={week[0].date}>
          {week.map((c) => (
            <button
              type="button"
              key={c.date}
              className={
                "calDay" +
                (c.inMonth ? "" : " out") +
                (c.isToday ? " today" : "") +
                (c.date === day ? " on" : "") +
                (c.overdue ? " overdue" : "")
              }
              aria-label={
                c.date +
                (c.count ? l(`，${c.count} 项日程`, `、予定 ${c.count} 件`) : l("，无日程", "、予定なし")) +
                (c.overdue ? l(`，${c.overdue} 项逾期`, `、超過 ${c.overdue} 件`) : "")
              }
              aria-pressed={c.date === day}
              onClick={() => {
                setDay(c.date)
                if (!c.inMonth) setMonth(c.date.slice(0, 7))
              }}
            >
              <span>{c.day}</span>
              {c.count > 0 && (
                <small aria-hidden="true">
                  {"●".repeat(Math.min(3, c.count))}
                  {c.count > 3 ? c.count : ""}
                </small>
              )}
            </button>
          ))}
        </div>
      ))}
      <h3>
        {day}
        {day === today && l(" · 今天", " · 今日")}
        <em>
          {dayItems.length} {l("项", "件")}
        </em>
      </h3>
      {dayItems.map((e) => (
        <button type="button" className="line" key={e.t.id + e.d + (e.due ? "d" : "")} onClick={() => open(e.t)}>
          <span className="grow">
            {title(e.t)}
            <small>
              {[e.due ? l("截止", "期限") : l("日程", "予定"), e.t.code].filter(Boolean).join(" · ")}
            </small>
          </span>
          <em>
            {e.t.status === 2
              ? l("已完成", "クリア")
              : e.d < today
                ? l("逾期", "超過")
                : e.d === today
                  ? l("今天", "本日")
                  : ""}
          </em>
        </button>
      ))}
      {!dayItems.length && <small>{l("这一天没有日程", "この日の予定はありません")}</small>}
    </section>
  )
}

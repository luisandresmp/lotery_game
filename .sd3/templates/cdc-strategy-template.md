# CDC / Incremental Strategy

**Created**: [DATE]
**Status**: Draft
**Project**: [PROJECT]

> One section per source. Each section answers: *how do new rows
> reach our pipeline, how are deletes detected, and how do we
> reconcile that we processed every record?*

---

## Strategy summary

| Source | Strategy | Cadence | Watermark | Deletes | Reconciliation |
|---|---|---|---|---|---|
| `[source-id]` | [full-reload \| append-only \| merge-upsert \| scd2 \| streaming-cdc] | [daily / hourly / continuous] | [column or N/A] | [hard / soft / tombstone / not handled] | [count / hash / merkle / none] |

---

## `[source-id]`

### Strategy

[ Pick one and justify in 2-3 sentences:

- **Full reload** — re-read everything every time. Use when source is
  small, has no reliable change marker, or when freshness windows
  permit it.
- **Append-only** — new rows have monotonic IDs or timestamps, no
  updates. Use for event streams, logs.
- **Merge-upsert** — natural-key merge of new rows over existing.
  Use when source provides changed-since-X feed but no deletes.
- **SCD Type 2** — preserve history with `valid_from` / `valid_to`
  columns. Use when downstream needs "as-of" queries.
- **Streaming CDC** — connect to source's binlog / change-feed (Debezium,
  GoldenGate, Snowflake Streams). Use when source is OLTP and freshness
  is sub-minute. ]

### Watermark

| Field | Value |
|---|---|
| Watermark column | [column name, OR `N/A` for full-reload / streaming] |
| Watermark type | [timestamp / sequence-id / version-number] |
| Watermark source | [emitted by source / inferred from arrival time] |
| Watermark guarantee | [monotonic non-decreasing / monotonic increasing / best-effort] |
| Initial watermark | [seed value for first run] |

### Deletion handling

| Field | Value |
|---|---|
| How deletes are detected | [hard delete in source / soft delete via flag / tombstone records / not detectable] |
| Action on delete | [propagate hard / mark `deleted_at` / set `valid_to` / quarantine and alert] |
| Replay safety | [idempotent / requires re-replay from N hours back / not replayable] |

### Reconciliation

| Field | Value |
|---|---|
| Reconciliation feed | [path / endpoint / `none`] |
| Frequency | [matches data feed / daily / weekly / `none`] |
| Comparison method | [row count / column-sum / hash / merkle root] |
| Tolerance | [0.01% / configurable / strict] |
| Action on mismatch | [block / warn / quarantine batch] |

### Late-arriving data

| Field | Value |
|---|---|
| Acceptance window | [N hours / N days — how far back records can arrive] |
| Reprocessing trigger | [auto on arrival / manual / scheduled sweep] |
| Impact on downstream | [auto-recompute affected partitions / next scheduled run / manual intervention] |

### Conflict guardrails

[Document any failure modes the agent must protect against, e.g.:]

- Watermark column declared but source can produce out-of-order rows
  → use late-arriving acceptance window above
- "Append-only" strategy + source can update old rows → escalate to
  the data architect; this is a contract violation
- Merge-upsert chosen but no natural key exists → block and require
  surrogate key strategy from `/sd3-architect-model`

---

## Per-source rationale

| Source | Why this strategy | Alternatives rejected | Open questions |
|---|---|---|---|
| `[source-id]` | [1-2 sentences] | [list] | [list] |

---

## Cross-cutting decisions

### Source-of-truth precedence

[When two sources can claim the same logical entity (e.g., CRM customer
and ERP customer), which one wins on conflict? Document the precedence
rule:]

- [Source A] > [Source B] for [domain, e.g., "address fields"]
- [Source A] = [Source B] for [domain] (use most-recent timestamp)

### Replay window

[The maximum window over which the pipeline can re-process all
sources end-to-end. Driven by the most-restrictive source's backfill
window. The data steward will use this for DQ retention defaults.]

- **Replay window**: [N days / "from inception"]

### Idempotency

[Confirm or deny:]

- [ ] Every transformation rule downstream is idempotent (re-running
      with the same inputs produces the same outputs). If false,
      list the exceptions and their containment strategy.

---

**Next**: After CDC strategy is signed off, the data steward authors
contracts (`/sd3-data-steward-contracts`) using these
strategy decisions to choose contract `incrementalStrategy` fields.

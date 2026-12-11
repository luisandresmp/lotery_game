# Source: [SOURCE NAME]

**ID**: `[source-id]`
**Owner team**: [TEAM]
**Owner contact**: [EMAIL OR SLACK CHANNEL]
**Created**: [DATE]
**Status**: Draft

---

## Frontmatter (machine-readable)

```yaml
id: [source-id]
type: source
owner: [team-or-email]
inputs: []                # sources have no upstream SD3 inputs by definition
outputs:
  - bronze.[source_id]    # the raw landing target this source feeds
classification: [pii | non-pii | mixed]
created: [DATE]
```

> The empty `inputs:` list is intentional — sources are the **boundary of
> SD3's lineage**. Their upstream is the operational system, which is
> outside the SD3-managed graph.

---

## Format & Access *(mandatory)*

| Field | Value |
|---|---|
| Format | [CSV / Parquet / JSON / Avro / REST API / SOAP / database table / queue / file drop] |
| Encoding | [UTF-8 / Latin-1 / Windows-1252 / N/A] |
| Compression | [gzip / zstd / none] |
| Access method | [SFTP / S3 / Azure Blob / GCS / JDBC / HTTP / Kafka / on-prem CIFS] |
| Connection identifier | [Connection string alias, secret name, or vault path — never paste credentials here] |
| Authentication | [service account / OAuth2 / API key / IAM role / mTLS] |

## Frequency & Volumetry *(mandatory)*

| Field | Value |
|---|---|
| Update frequency | [continuous / hourly / daily / weekly / monthly / on-demand] |
| Arrival window | [HH:MM — HH:MM TZ — when new data is expected to land] |
| Typical row count | [X rows per delivery] |
| Typical size | [X MB / GB per delivery] |
| Peak row count | [worst-observed delivery] |
| Peak size | [worst-observed delivery size] |
| Growth rate | [% per quarter — informs future capacity planning] |

## Partitioning *(mandatory if applicable)*

| Field | Value |
|---|---|
| Partition column(s) | [e.g., `event_date`, `region`, `tenant_id`] |
| Partition format | [Hive `col=value` / S3 prefix / native — match the actual layout] |
| Late-arriving data | [How late records are handled — accept up to N days, reprocess window, etc.] |

## Schema (high-level) *(mandatory)*

> Concrete column-level schema lives in the data contract
> (`/sd3-data-steward-contracts`). This section is the
> high-level summary architects need at this phase.

| Column | Type | Required | Notes |
|---|---|---|---|
| [column_name] | [string / int / decimal / timestamp / boolean] | [Y / N] | [Cardinality, range, semantic meaning] |

**Estimated column count**: [N]
**Primary key (natural)**: [column or composite]
**Foreign keys to other sources**: [list, or "none"]

## SLA *(mandatory)*

| Field | Value |
|---|---|
| Availability commitment | [99.5 % / 99.9 % / not contracted] |
| Freshness commitment | [Data is at most N minutes/hours old when read] |
| Backfill window | [How far back the source can replay if reprocessing is needed] |
| Operational support hours | [9-5 local / 24x7 / business hours only] |
| Escalation | [PagerDuty service, Slack channel, ticket queue] |

## Known issues *(optional)*

[List any known data-quality issues, anomalies, or caveats — duplicates,
ID drift, encoding bugs, undocumented codes, retention gaps. The data
steward will encode the durable ones as DQ rules later; this section is
the archaeology.]

- [Issue: description, frequency, detection method, current workaround]

## Backfill approach *(mandatory)*

[How the source can be re-read for historical reprocessing. Options:]

- **API-replayable**: [endpoint + date range parameters]
- **File-archive**: [archive location + retention period]
- **Snapshot table**: [source-side snapshot table + retention]
- **None**: [explain implication — once-only delivery; reprocessing requires
  full reload from current state]

## Connection metadata *(reference only — do NOT store secrets)*

```yaml
# Example connection metadata stored in vault / secret manager.
# Reference by alias from .sd3/secrets-policy.md, never inline.
connection_alias: [vault://sd3/sources/<source-id>]
required_secrets:
  - name: [SECRET_NAME]
    purpose: [authentication / signing / encryption]
```

## Reconciliation reference *(optional)*

[If the source publishes a reconciliation feed (counts, hashes, control
totals), describe how to read it. The data steward will use this to
generate reconciliation DQ rules.]

- Reconciliation feed: [path / endpoint]
- Frequency: [matches the data feed / lagged / separate]
- Format: [counts only / row-level hash / Merkle root]

---

**Next**: After all source files exist, run `/sd3-architect-model`
to design the layered model on top of these inputs.

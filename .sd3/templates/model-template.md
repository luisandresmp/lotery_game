# Layered Model: [PROJECT]

**Created**: [DATE]
**Pattern**: [medallion / data-vault / kimball / lakehouse / event-driven]
**Active stack-pack**: [databricks-python / fabric-python / snowflake-dbt / pandas]
**Status**: Draft

> The pattern preset (e.g. `sd3-pattern-medallion`) provides the DDL
> templates. This document captures the **decisions** the architect
> made when instantiating those templates against the project's
> sources and outputs. DDL files live under `model/<layer>/`.

---

## Entities

### Bronze layer (raw landing)

| Entity | Source | Natural key | Grain | Notes |
|---|---|---|---|---|
| `bronze.<entity>` | [`sources/<src>.md`] | [column or composite] | One row per [source delivery / event / record] | [partitioning, retention] |

### Silver layer (cleansed, conformed)

| Entity | Upstream Bronze | Natural key | Grain | SCD | Notes |
|---|---|---|---|---|---|
| `silver.<entity>` | [`bronze.<entity>`] | [column or composite] | [grain description] | [Type-1 / Type-2 / hybrid / N/A] | [hash strategy, late-arriving handling] |

### Gold layer (consumer-ready)

| Output | Type | Sources | Grain | Refresh |
|---|---|---|---|---|
| `gold.<output>` | [fact / dimension / mart / KPI] | [silver.* sources] | [grain description] | [strategy from cdc-strategy.md] |

---

## Surrogate keys

| Layer | Strategy | Function | Notes |
|---|---|---|---|
| Silver | [hash / sequence / GUID] | [`SHA-256` / `MD5` / `IDENTITY` / `UUID()`] | [reproducibility guarantees] |
| Gold | [hash / sequence] | [function] | [join-stability constraints] |

> **Reproducibility**: hash-based keys must be deterministic across
> runs. Document the column ordering and null-handling explicitly
> (e.g. `SHA-256(coalesce(customer_id, '') || '|' || coalesce(version, ''))`).

---

## SCD strategy

[Per silver entity, document the chosen strategy. Strategies must
match what `cdc-strategy.md` declared:]

| Entity | SCD type | Tracked attributes | Effective columns | Notes |
|---|---|---|---|---|
| `silver.<entity>` | [Type-1 / Type-2 / Type-2 hybrid / N/A] | [list] | `valid_from`, `valid_to`, `is_current` | [late-arriving correction policy] |

---

## Layer transitions

[For each silver→gold materialisation, document the join graph and
aggregation grain. The data steward will implement these as
`rules/aggregation/*.md` later.]

| Output | Inputs (silver.*) | Join keys | Aggregation grain | Filter |
|---|---|---|---|---|
| `gold.<output>` | [list] | [keys] | [grain] | [WHERE clause / business filter] |

---

## DDL files

[List the generated DDL files. The agent renders these from the
active pattern preset's Jinja templates during this phase.]

```
model/
├── bronze/
│   └── <entity>.sql       # CREATE TABLE bronze.<entity> ...
├── silver/
│   ├── <entity>.sql       # CREATE TABLE silver.<entity> ...
│   └── quarantine/
│       └── <entity>.sql   # CREATE TABLE silver_quarantine.<entity> ...
└── gold/
    └── <output>.sql       # CREATE TABLE gold.<output> ...
```

> **DDL is generated, not authored**: never hand-edit the .sql files.
> If a column needs to change, update this `model.md` and re-run
> `/sd3-architect-model`.

---

## Naming convention

[Honour the constitution's naming conventions. If the constitution
hasn't fixed them, document the project-local convention here.]

| Element | Pattern | Example |
|---|---|---|
| Catalog / database | `<client>_<env>` | `acme_prod` |
| Schema | layer name | `bronze` / `silver` / `gold` |
| Table | snake_case singular for dim, plural for fact | `dim_customer`, `fct_orders` |
| Column | snake_case | `order_id`, `customer_email_masked` |
| Surrogate key | `<entity>_key` | `customer_key` |
| Effective columns | `valid_from`, `valid_to`, `is_current` | — |
| Audit columns | `_loaded_at`, `_source_file`, `_record_hash` | — |

---

## Pattern-specific considerations

### Medallion *(if pattern == medallion)*

- Bronze NEVER joined; mirrors source schema + audit columns
- Silver does conform (rename, type, mask, dedupe) — one silver per
  bronze unless explicitly merged
- Gold may aggregate or denormalise; uses silver.* only, never
  bronze.*
- Quarantine sibling table for every silver entity that does
  validation

### Data Vault *(if pattern == data-vault)*

- Hubs (`hub_*`), Links (`link_*`), Satellites (`sat_*`) per
  entity
- All keys are hash-based (SHA-256) — record the salt
- Effectivity satellites split from descriptive satellites
- Point-in-time table strategy

### Kimball *(if pattern == kimball)*

- Conformed dimensions across business processes
- Fact-grain declaration mandatory per fact
- Late-arriving dimension policy explicit
- Slowly-changing dimensions per Kimball's 7 types

### Lakehouse *(if pattern == lakehouse)*

- Delta / Iceberg / Hudi-specific features (time-travel, OPTIMIZE,
  Z-ORDER)
- Schema evolution policy explicit
- File-size targets per layer

---

**Next**: With the model signed off, run
`/sd3-data-steward-contracts` to author the formal ODCS
contracts that lock the schema in stone.

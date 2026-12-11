# Project Brief: [PROJECT NAME]

**Client**: [CLIENT]
**Created**: [DATE]
**Business Owner**: [BUSINESS OWNER NAME AND ROLE]
**Data Owner**: [DATA OWNER NAME AND ROLE]
**Status**: Draft

---

## Frontmatter (machine-readable)

```yaml
client: [CLIENT]
project: [PROJECT NAME]
created: [DATE]
business_owner:
  name: [BUSINESS OWNER NAME]
  email: [BUSINESS OWNER EMAIL]
data_owner:
  name: [DATA OWNER NAME]
  email: [DATA OWNER EMAIL]
annexes_active: []   # filled by /sd3.analyst.brief based on detected concerns
```

---

## Business need *(mandatory)*

[1-3 paragraphs describing what business problem this project solves and
who benefits. Written in business language, not technical. The
`/sd3.analyst.specify` step will translate this into requirements; here
we only capture the WHY.]

## Scope *(mandatory)*

### In scope

- [Bullet list of what is explicitly included in this engagement]

### Out of scope

- [Bullet list of what is explicitly NOT in scope, to anchor expectations
  and prevent silent scope creep]

## Success criteria *(mandatory)*

[Measurable outcomes that define success. Each criterion must be
quantitative or quantitatively-verifiable. Examples:]

- `[Output asset]` available by `[time]` daily
- Reconciliation between source and target ≥ `[threshold]`
- PII masked in `[layer]` for `[compliance basis]`
- Time-to-insight reduced from `[current]` to `[target]`

## Sources (high level) *(mandatory)*

[Identify each upstream system the project will read from. ONE LINE PER
SOURCE — technical details (format, frequency, volumetry) come later
in `/sd3.architect.sources`.]

| Source | Owner team | Why we need it |
|---|---|---|
| [System name] | [Owning team / contact] | [What data/business question it serves] |

## Consumers (high level) *(mandatory if downstream consumers exist)*

[Who reads the output. Could be BI tools, ML models, downstream pipelines,
or operational systems.]

| Consumer | Type | Owner team |
|---|---|---|
| [Consumer name] | [BI / ML / pipeline / operational] | [Owning team] |

## Constraints *(optional)*

- **Regulatory**: [GDPR, HIPAA, BCBS 239, SOX, etc. — list and link to the
  active annex]
- **Performance**: [Hard non-functional limits — refresh windows,
  concurrency, query SLAs]
- **Operational**: [On-call expectations, change-window restrictions]

## Stakeholders *(optional)*

| Role | Name | Decision authority |
|---|---|---|
| Business Owner | [Name] | [What they sign off on] |
| Data Owner | [Name] | [What they sign off on] |
| Tech Lead | [Name] | [What they sign off on] |
| Compliance Officer | [Name, if applicable] | [Compliance/legal sign-off] |

## Annexes

[Annex files live under `brief/annexes/<name>.md`. Activate one only
when the corresponding concern is real for this project. The
`/sd3.analyst.brief` command detects most automatically.]

- `pii-policy.md` — when sources contain PII (auto-detected from
  source descriptions)
- `sla-requirements.md` — when the brief mentions hard refresh windows
  or freshness commitments
- `compliance-gdpr.md` — EU data, GDPR scope explicit
- `compliance-bcbs239.md` — banking risk reporting
- `data-residency.md` — when sources/outputs have geographic constraints
- `retention-policy.md` — when retention windows differ from defaults

## Sign-off *(mandatory before /sd3.architect.constitution)*

- [ ] Business Owner has reviewed and signed off
- [ ] Data Owner has reviewed and signed off
- [ ] Tech Lead has reviewed and signed off
- [ ] Compliance Officer has reviewed and signed off (if applicable)

---

**Next**: Run `/sd3.architect.constitution` to lock in project principles
based on this brief and any active annexes.

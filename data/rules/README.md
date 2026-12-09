# Reporting rules

The initial bundle mirrors the claim ledger and its verification report. The ledger ID is the rule ID. Only report passes supply an actionable value. Other rows retain their own cited URL, excerpt and original date when present. A required evidence field uses JSON null when the ledger has no evidence. The verification command runs locally and validates the same schema used by the loader.

Callers pass today's India calendar date and any known transaction date and case scope to the loader. A dated rule needs a matching transaction date. The start is inclusive and the end is exclusive. The loader also rejects transaction dates later than today. Pass condition identifiers only after establishing that they apply to the case. A portal source link is informational. To open a reporting destination, resolve its verified route separately.

For an inconclusive recheck on an already-published verified rule, set its lifecycle to review-pending and retain the original evidence and date. Confirmed withdrawal, correction or explicit expiry suppresses the old rule and its source-link action. Publish replacement content with independent verification. The requirements and ADRs specify no age-based threshold for stale rules. A disconnected installation uses its last installed bundle and locally evaluable dates.

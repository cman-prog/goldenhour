# Official source watch dry run

Draft — review before sending

Local Playwright run completed on 15 December 2026 at 12:44 India time (`2026-12-15T07:14:42.744Z`). It checked 12 URLs for 30 excerpts. Eleven URLs were present, one could not be checked, and zero were changed. The 29 matches record text seen by the watcher.

| Source | Result | Rules | Reason |
| --- | --- | --- | --- |
| [NCRP home](https://cybercrime.gov.in/) | `present` | GH-01, GH-07a | — |
| [NCRP FAQ](https://cybercrime.gov.in/faq) | `present` | GH-07, GH-08, GH-08a, GH-25, GH-25a, GH-26 | — |
| [I4C FAQ](https://i4c.mha.gov.in/FAQ.aspx) | `present` | GH-09, GH-17 | — |
| [I4C NCRP guidance](https://i4c.mha.gov.in/ncrp.aspx) | `present` | GH-01a, GH-04, GH-06 | — |
| [Ernakulam Rural Cyber Police](https://ps.keralapolice.gov.in/ernakulamruralcyber-ps/notifications/National-Cyber-Crime-Reporting-Helpline-No-1930-3338) | `present` | GH-05a | — |
| [DoT Chakshu](https://sancharsaathi.gov.in/sfc/) | `present` | GH-27 | — |
| [NPCI complaint register](https://www.npci.org.in/complaint-register) | `present` | GH-12b | — |
| [RBI commercial-bank amendment](https://www.rbi.org.in/Scripts/BS_CircularIndexDisplay.aspx?Id=13543) | `present` | GH-15e | — |
| [RBI payments-bank amendment](https://www.rbi.org.in/Scripts/BS_CircularIndexDisplay.aspx?Id=13545) | `present` | GH-15f | — |
| [RBI payments-bank directions](https://www.rbi.org.in/Scripts/BS_ViewMasDirections.aspx?id=13089) | `present` | GH-03a, GH-12a, GH-15a, GH-15c, GH-16a | — |
| [RBI commercial-bank directions](https://www.rbi.org.in/scripts/BS_ViewMasDirections.aspx?id=13140) | `present` | GH-03, GH-11a, GH-12, GH-15, GH-15b, GH-16 | — |
| [NPCI MyUPI](https://www.upihelp.npci.org.in/) | `could-not-check` | GH-13 | Read-only renderer blocked POST /api/ |

The read-only renderer prevented MyUPI from making a POST to its generic page-data endpoint. GH-13 needs a manual check of the FAQ.

For the deliberate break, I replaced the GH-01a excerpt in a temporary inventory copy. I4C guidance returned `changed`. I restored the copy byte for byte and reran the check, which returned `present`.

A mock of the workflow issue step recorded one issue creation followed by an update to the same issue. The dry run sent no GitHub issue requests.

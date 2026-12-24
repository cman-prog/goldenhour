# Independent extraction eval split

| Directory | Case IDs | Use |
| --- | --- | --- |
| `evals/independent/` | Odd suffixes, 001 to 019 | Tuning and regression checks. |
| `evals/independent-reserve/` | Even suffixes, 002 to 020 | One final measurement after the parser is frozen. |

Until that final measurement, do not open, review, edit, score, or otherwise use the reserve cases. Keep them out of development evals and parser tuning.

The original baseline scored all 20 cases before the split and reported individual misses. The reserve has that prior exposure. Keep its inputs and prior misses out of tuning so the final measurement evaluates cases that were withheld from subsequent development.

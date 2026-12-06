# Assignment 3 report: plan and brief for every writer (6 Dec 2026, due 23:59 GMT+7 today)

Lead: Opus 5.5 (plans, reviews, fact-checks, builds the final PDF). Writers are subagents; at most two run at once.
Output: `docs/report/main.pdf` → submitted as `HCMC_COS30049.1_4_Assignment3_Report.pdf`.

## Goal and rubric
The brief's deliverable list (`docs/brief/assignment3_description.md`, section 3) and the rubric:
- **Formatting & referencing (1 pt):** cover (title, group name and ID, names and IDs, tutor), consistent layout, every
  outside source cited in the text and listed in **Harvard** (author-date) style.
- **Architecture & implementation (2 pts):** front end, back end, AI integration explained in detail, **technology
  choices justified**, clear diagrams/flowcharts.
- **API endpoint documentation (2 pts):** every endpoint documented: method, path, parameters, JSON request and
  response structure, **examples**; well organised.
- Brief also asks for: preprocessing, postprocessing, error handling, validation, key design decisions, an introduction.
- **Body (sections 1–6) at most 8 pages.** Cover, contents, bibliography and appendix do not count.

## Page budget (body = 8 pages)
| § | File | Pages | Writer |
|---|---|---|---|
| 1 Introduction | `sections/01-introduction.tex` | 0.5 | Cook A |
| 2 System architecture | `sections/02-architecture.tex` | 1.5 (incl. architecture figure) | Cook A |
| 3 Front-end implementation | `sections/03-frontend.tex` | 1.75 (incl. ≤2 screenshots) | Cook A |
| 4 Back-end implementation + API docs | `sections/04-backend.tex` | 2.25 | Cook B |
| 5 AI model integration | `sections/05-ai-integration.tex` | 1.25 | Cook B |
| 6 Conclusion | `sections/06-conclusion.tex` | 0.75 | Cook D |

## Order of work
| Wave | Task | Model / effort | Depends on |
|---|---|---|---|
| 0 | Skeleton, cover, plan (this file) | Lead (Opus) | — ✅ |
| 1 | **Cook A**: §1, §2, §3 | Sonnet, high | 0 |
| 1 | **Cook B**: §4 (incl. API documentation), §5 | Sonnet, high | 0 |
| 2 | **Cook C**: refresh the screenshots the report uses (UI changed 1 Dec) and re-run the test suites for current counts | Haiku | 1 (knows which screenshots) |
| 2 | **Cook D**: §6, appendices (full endpoint list, error statuses, modifications, testing summary with teammates' Appendices G and H, AI-use acknowledgement), merged Harvard bibliography | Sonnet, medium | 1 |
| 3 | Lead review: facts vs code, page count, banned words, citations ↔ bibliography, layout; final PDF | Lead (Opus) | 2 |

## Sources you must use (teammates' work: use it, keep their content and evidence, fix their errors)
Original files are in `~/Downloads`; plain-text copies are in `/private/tmp/claude-501/s/580528990402/scratchpad/text/`.
- `asm3 data,uxui+intro,con.txt`: a teammate's draft of §1 Introduction, §3.1 data visualisation / §3.2 UI-UX, §6 Conclusion.
  **Known errors to fix:** it uses the banned word "suspicious" and an old limitation line (the line is now
  "Flagged as unusual for this address, not proof of wrongdoing."); §3.2 repeats §3.1 word for word; "478 kb of Plotly is
  loaded on the first page … 150 kb over the 150 kb budget" is wrong (Plotly loads lazily, on demand; first-screen JS is
  about 148 of 150 kB gzip; check `docs/report-material/measured/` and `docs/report-material/measurements.md`).
- `COS30049_Sections_2_3_Working_Draft_with_Screenshots (1).txt` (Minh Khang Nguyen): evidence-backed scaffold for §2 and
  §3 (architecture, request flow, caching, Axios client, validation, debounce, lazy Plotly, responsiveness, figure choices).
- `Person C – Backend Implementation & API Documentation.txt`: draft of §4 (FastAPI setup, REST design, validation and
  errors, code structure, API documentation of 4 endpoints in full + list of 20, testing summary 14/14) and appendix
  tables (error statuses, how to run, modifications Mod-x, libraries, full endpoint list E1–E20). Two refs already
  (Fielding, Nottingham and Reschke 2022; Ramírez n.d.).
- `docs/report/appendix/appendix-g-backend-api-testing.pdf` (8 back-end tests) and
  `appendix-h-integration-testing.pdf` (6 front-end↔back-end tests): included whole in the appendix by Cook D.
- `main_v2.txt`: our Assignment 2 report (recap source for §5; its LaTeX is `../COS30049A2/report/main_v2.tex` and
  `sections/`; its bibliography `sections/09-references.tex` has verified Harvard entries you may reuse).
- **Not ours, do not use:** `Simulated User Test Report f050a1e.pdf` (it tests another project, "Beyond the Road Toll").

Repository evidence: `docs/report-material/` (`report-outline.md` has topic prompts and evidence pointers per section;
`api-reference.md/.tex`; `decisions.md`; `design-notes.md`; `measurements.md`; `figures/`), `backend/MODIFICATIONS.md`,
`backend/openapi.json`, `backend/app/`, `frontend/src/`, `README.md`, `docs/plan/sections/*.tex`.
**Verify every number and claim against the code or a measurement file.** Teammates' drafts and older notes can be stale
(e.g. the UI was restyled on 26 Nov and the charts on 1 Dec).

## Rules
- **Never use**: fraud, criminal, illicit, guilty, suspicious (any form). Say "unusual", "flag", "worth a look".
- The limitation line is exactly `\limitation` (macro in `main.tex`).
- The flag threshold is A2's tuned 5.0, served by the API (E2); never quote 3.5 as the threshold.
- Plain, clear British/Australian English, "we" for the team, short sentences, no hype. Justify each technology choice.
- **Harvard author-date** in the text: (Ramírez n.d.), (Fielding, Nottingham and Reschke 2022), (Chandola, Banerjee and
  Kumar 2009). Cite only real, checkable sources (official documentation, RFCs, peer-reviewed papers). Do not cite
  internal project notes as publications; refer to repository files by path if needed. Do not invent sources.
- Each cook writes its full Harvard entries in its own file `sections/refs-<cook>.tex` (one `\item` each, A2 format),
  never in `90-references.tex` (Cook D merges).
- Only edit your own section files. Do not touch `main.tex`, `00-cover.tex`, or other cooks' files. No git commands that
  change the tree (no commit, stash, checkout, reset).
- Build with your own job name so parallel builds do not clash, e.g. from `docs/report/`:
  `latexmk -pdf -interaction=nonstopmode -jobname=cookA main.tex`. Fix every LaTeX error and overfull box > 5pt.
- Figures: `\includegraphics` from `figures/` (architecture, whatif-flow, request-lifecycle PDFs) or screenshots by file
  name from `docs/screenshots/` (graphicspath is set). Scale to fit the page budget. Caption every figure and table;
  the diagrams are the team's own (say "Source: the team's own diagram").

# Report: held-back items for the user (from the blind marking, 6 Dec 2026)

Blind mark (Opus, PDF + brief + rubric only): **4.5 / 5** on the report criteria
(Formatting 0.5/1, Architecture & Implementation 2/2, API documentation 2/2 at the lower edge).
Claude fixes the report-text items (see "Being fixed by Claude" below). These need a person, so remind the user:

## Needs the user / the team (held back on 6 Dec at the user's request)
1. **Video link on the cover** — `docs/report/main.tex` → `\VIDEOLINK` still shows "[video link to be added]" in red.
   Put the unlisted YouTube URL there (test it in a logged-out window), or "submitted as MP4 on Canvas (<filename>)".
   Also create `group-name-video-link.txt` with the same link. The brief: an inaccessible video zeroes most components.
   *Marker: the single most valuable change.*
2. ✅ **Done (user, 6 Dec): written permission obtained, covered in the submitted report.** ~~Tutor's AI permission in writing~~ — Appendix I says the tutor allowed AI in person on 12 Nov. The brief forbids
   AI-generated content, and Appendix I admits generated code and report text → academic-integrity risk. Get an email
   from the tutor stating the scope, quote it with its date in Appendix I (or attach it). Do not weaken the disclosure.
3. **Each member's own contribution** — add a paragraph to Appendix I naming what each member personally designed,
   wrote, decided, tested and verified (it is read against the Contribution Form; the log rows are all Cao Tri Tran).
   Every member must be able to explain the core logic (show it in the video's "key technical decisions" part).
4. **Teammates' Appendix G / H PDFs** (included unchanged) — ask the authors to fix:
   typos "Correctlly" (G pp. 25, 27, 29), "labled", "a insufficient" (p. 29), "inputed" (p. 27), "Adress" (H p. 32),
   "Demonstrate the the" (pp. 38, 42), "0.000 5BTC" (p. 33), "a unsupported" (pp. 37–38); B3 is headed "Response of a
   successful address lookup" but is the invalid-address test; B1's ID reads "I1"; T3's name says "timeline" for the
   transaction-detail test; the "Expected" cells are screenshots of the actual result (write a one-line expected outcome);
   odd phrases "the uploaded project's video test plan…", "The repository's reference data…", "as documented in my T6";
   B6 expects "502 from the backend" when the back end is stopped (that 502 comes from the Vite dev proxy).
   Then replace `docs/report/appendix/*.pdf` and rebuild. (Printed page numbers of the report.)
5. **Confirm**: the tutor's name ("Arthur Hoang" used; Khang's draft says "Hoang (Arthur) Nguyen"); that Appendix G was
   made with Swagger UI; that the team reviewed the report (Appendix I says so).
6. **Push** the report commits to the team repo (`assgn3`) — ask first.
7. **Submission file names**: brief example `session-xx-group-1-AssignmentName.pdf`; ours is
   `HCMC_COS30049.1_4_Assignment3_Report.pdf`. Check the README/test counts in the ZIP match the report (815 / 833).

## Fixed by Claude (6 Dec, done: commit after da589ee)
- Request/response detail for the 16 endpoints not documented in full (Appendix A); drop the api-reference.md pointer.
- Simpler readable architecture diagram in §2 (detailed one to the appendix); cropped legible screenshots incl. a
  validation message; appendix figures referenced; Appendix C stub fixed; Table 2/3 duplication reduced.
- Text: amount string vs number; "20 JSON operations"; "one meaning" wording; `--port`/`--check` dashes; start-up time
  consistency; "50 MB in total"; async overclaim; browser-test date; budget sentence; internal codes (Mod-x, S-09,
  D-A3-11, commit hashes, repo paths) explained or removed; E/V/G ID scheme introduced once; jargon glossed (plants,
  parity, warm/cold, flag line); cite A1/A2 reports, Esplora, Base58Check, test tools, SQLite; Lai/Pedregosa entries;
  conclusion shows practical value with the running example (3 of 377 flagged); pointer to Appendix I from §1.

## Second blind marking (6 Dec, report a791d08): 4.5 / 5 (Formatting 0.5, Architecture 2, API docs 2 secure)
Formatting held at 0.5 by the cover video placeholder and the Word-pasted Appendices G/H. Open items found:
- Body text (Claude can fix if wanted): threshold contradiction (settings.json bundled vs "front end holds no threshold");
  E8 example reason order (F4 decides 5.9755, F1 listed first); cache "28 entries" vs 9 methods; §3.3 vs §4.2 time rules;
  E8 278 ms vs E9 205 ms unexplained; leftover codes ("text150m" in E12 example, "milestone 3 record", "Mod-10 not built",
  codes inside Figure 4); define "A2" and "Predictor"; Figure 5 before Figure 4; Table 1 splits a sentence; Figure 2
  crops cut mid-word; repetitions (limitation line ×4 in body, 503 starting/down, middleware list, 250 ms, 400 vs 422);
  cite the 21,000,000 BTC cap; reference entries for the AI tools; Pedregosa vs Lai author style; one sentence tying the
  topic to the brief's focus area; a "challenges" line in the conclusion.
- Teammates (App. G/H), beyond the typos above: T4 address given as JSON body (it is a path parameter); T6 404 message
  differs from E4's; T3 shows old "extended back to reach 20" wording; B6 "502 from the backend" contradicts Table 4
  (that 502 is the Vite proxy); add a dated note "recorded 15–17 Nov on an earlier build"; author to confirm the phrases
  "the uploaded project's video test plan" and "The repository's reference data…" are their own wording.

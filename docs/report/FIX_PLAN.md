# Report fix plan after two blind markings (6 Dec 2026)

Both markings: 4.5 / 5 (Formatting 0.5, Architecture 2, API 2). Formatting is held at 0.5 by the cover placeholder and
the pasted Appendices G/H. Items checked against the code on 6 Dec are marked ✔ (real) or ✘ (marker wrong, reword only).

## Phase 0 — the user decides (5 min, first)
- U0 Can Canvas take a resubmission before 23:59 GMT+7 today? If yes, phases 1–4 matter for marks; if no, they only
  keep the stored copy correct.

## Must be done by the user / team
| # | Item | Why | Task |
|---|---|---|---|
| U1 | Video link on the cover | Brief: inaccessible video zeroes most of the 45 marks; the placeholder costs Formatting | Give the unlisted YouTube link (or "submitted on Canvas as <file>.mp4"); create `group-name-video-link.txt`; test in a private window |
| U2 | Each member's own contribution (Appendix I) | Both markers: integrity risk, read against the Contribution Form | Send 1–3 lines per member: what each designed, wrote, decided, tested |
| U3 | Tutor email quote | Stored copy lacks what you put in the submitted copy | Send the quote (date + scope) so the stored copy matches |
| U4 | Appendices G/H (teammates' PDFs) | Formatting point; credibility | Authors fix: typos ("Correctlly" ×3, "labled", "inputed", "Adress", "the the" ×2, "0.000 5BTC", "a unsupported", "a insufficient"); B1 ID "I1"; T3 name says timeline; B3 heading says successful lookup; T4 address shown as a JSON body (it is a path parameter); "Expected" rows are screenshots of the actual result → one-line expected outcome; first person "my T6"; dated note "recorded 15–17 Nov 2026 on an earlier build"; B6: the 502 comes from the Vite dev proxy, not the back end, and show the on-screen error panel; confirm "the uploaded project's video test plan" / "The repository's reference data…" are their own words |
| U5 | Confirmations | Accuracy | Tutor's name (Arthur Hoang?); App G made with Swagger UI; the team has reviewed the report |
| U6 | Push | Team repo is public | Approve pushing the report commits |
| U7 | Submission files | Naming deductions; ZIP must match | File name pattern; README in the ZIP shows the same test counts (815 / 833) |

## Claude can fix (in order)
### Phase 1 — two Sonnet agents in parallel (~30 min) — ✅ done 6 Dec (with Phase 2)
**Agent A — body text and references (sections 01–06, 90-references); body must stay ≤ 8 pages**
1. ✔ Threshold contradiction: the browser does *not* bundle the threshold (`frontend/src/lib/settings.ts`); §2.4 must say
   the bundled copy holds limits and wording only, threshold always from the API (E2).
2. E8 example: reasons order (score 5.9755 is decided by F4, F1 listed first) — re-check live output and show the
   deciding feature, or state the ordering rule.
3. ✘ Cache: 28 results in total across methods (LRU sized to the addresses), not per method → reword "holds the 28
   most recently used (method, address) results".
4. ✔ Time rules: lower bound is enforced by the history rule (422), the upper bound (five years) by validation (400) →
   align §3.3 and §4.2/E8.
5. E8 278 ms vs E9 205 ms: give the reason (verify) or present the two as separate measurements.
6. Define "A2" and "Predictor" on first use; "extended back to reach 20 earlier transactions".
7. Trim repetitions (limitation line ×4 in body → 2; 503 starting/down; middleware list; 250 ms/never a float; 400 vs 422).
8. Soften or evidence: "cannot drift", "cover every endpoint and status code", "colour never carries meaning alone",
   "nothing scrolls sideways" (cite the 390 px screenshot check).
9. One sentence tying the project to the brief's focus area; a two-line "main challenge" in the conclusion
   (batched curve 12 s → 0.2 s).
10. References: cite the 21,000,000 BTC cap; entries for Claude Code (Anthropic) and Antigravity (Google) used in App I;
    make Pedregosa/Lai author style consistent.

**Agent B — figures and appendix (figures/, fig-architecture-detailed, 95-appendix)**
1. ✔ Figure 1: remove "flag threshold" from the settings.json box; move the arrow off the "Service tier" label.
2. Figure 2: re-crop so no text is cut mid-word.
3. Figure 4 (detailed architecture): landscape/full width, remove or explain D-A3-11, S-09, S-05; Figure 4 before 5.
4. Appendix A: explain or drop "text150m"; E18 event example (schema); types/allowed values for key enum fields;
   no mid-token line breaks in listings; full validation messages instead of "Must be ...".
5. Appendix D: explain "Mod-10 planned, not built" and the unnumbered (config)/(http) rows.
6. New last appendix "J Screens": G1–G6 from `docs/screenshots/` (two per row, captions) — after I, so G/H keep letters.

### Phase 2 — lead (Opus) (~15 min)
Merge, rebuild, body ≤ 8 pages, citations both ways, banned words, visual pass of every changed page; commit locally.

### Phase 3 — optional third blind marking (Opus, ~6 min)

### Phase 4 — when U1–U4 arrive
Drop in the link, contribution paragraph, quote and the teammates' new PDFs; rebuild; final PDF; commit; push after U6.

# Learning experience redesign

Owner: Codex, sole agent.

Request: analyze W3Schools Python and implement a coherent beginner learning experience.

Reference review: https://www.w3schools.com/python/default.asp, python_syntax.asp, python_variables.asp, python_functions.asp. Useful patterns: short named topics; small editable examples beside explanations; explicit syntax rules and mistakes; practice attached to the concept. Original wording, examples and quizzes will be authored for SyntaxLab.

Plan: replace repetitive early quizzes with topic-specific prediction/debugging questions; expand foundational explanations and small tasks; teach strings before control flow; editable inline examples; section navigation for notes; separate Quiz and Lab; preserve passed quiz review before advancing; readable expected/actual output; update seed and upgrade migration preserving IDs/progress/private answers; validate all code/content, SQL, UI rendering, TypeScript and build.

## Reference findings and decisions

W3Schools starts with an immediately runnable example, breaks syntax and variables into small named concepts, and separates creating, calling and returning from a function. SyntaxLab instead had mostly one-paragraph early notes, repeated generic questions, static examples, a combined quiz/lab destination, and JSON-escaped expected output. Adopted the teaching patterns with original text and examples rather than copying the reference. The full W3Schools reference catalog is not mirrored: SyntaxLab remains an 18-lesson guided Python-to-OOP course.

## Implementation milestones

- Rewrote nine foundational lessons into 37 short explanation/example/change units plus readiness sections. Topics include program/output, quotes, comments, assignment, names, types/casting, indexing/formatting/text methods, operators, booleans/indentation/branches, lists/for/range/running totals/while, mutation/copy/tuples/sets and dictionaries. Strings now precede conditions and loops.
- Replaced all 45 early questions with unique topic-specific questions and plausible misconceptions, including executable prediction questions. Notes examples use values different from assessed tasks. Every starter requires completion.
- Added plain-English learning bridges and step-by-step lab preparation to the nine later function-through-OOP lessons while retaining their working examples and tests.
- Reader shows one named topic at a time with direct topic selection and previous/next controls. Python examples are editable, runnable, copyable and resettable. Runnable blocks also work in unsectioned Markdown.
- Separate Learn/Video/Quiz/Lab/Compare navigation; Lab stays quiz-gated. Quiz shows one question at a time, readable code, visible radio controls and server-graded explanations. A pass keeps explanations visible until explicit Continue to Lab. Updated buddy targets for the separate Quiz tab.
- Labs show starter guidance, actual multiline expected output and readable expected/actual mismatches. Replaced runtime jargon with plain labels. Existing server grading, quiz secrecy and submit_solution XP flow retained.
- Generated 0019_learning_experience.sql and updated fresh-install seed; IDs, progress and saved code retained. Changed tasks may require Reset for an existing old draft; documented in README. No live migration/deployment performed.

## Verification

Passed: npm run test:learning (authored expected outputs, executable quiz predictions, 45 unique questions, nonpassing starters, actual worker output/function harness and actual React SSR rendering); npm run test:curriculum (all 18 examples/reference solutions and both capstones); npm run test:seeder (deterministic generation and malformed-input rejection); npm run test:sql (actual PostgreSQL 0009→0010→0019 content, repeat execution, ID/progress retention and hostile quoting); npm run test:buddy (sequential progression/RLS); TypeScript and production build.

Browser fixture bundled from real components, but interaction/visual verification could not run: local Chrome failed with setsockopt Operation not permitted; CUA reported browser access host unavailable. No browser interaction or layout pass is claimed. Actual authenticated Supabase flow, visual/mobile review and deployment remain pending. Attribution: all work performed by Codex; no subagents used.

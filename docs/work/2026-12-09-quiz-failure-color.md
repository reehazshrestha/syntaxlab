# Failed quiz feedback colors

Owner: Codex (sole agent).

Plan: Make the failed-attempt result state and its retry action consistently red, while preserving the successful pass styling.

Progress: The first red wash was too transparent against the green-accented panel. Failed results now carry `data-result="failed"`; a high-specificity, unlayered rule applies a 48% rust surface and red border, and keeps the retry button red. Passed results retain their green style.

Verification: Confirmed the prior utility was generated but visually too subtle; inspected the explicit failed-state selector and its contrast colors. Build and tests were not run.

Delivery: local fix updated; deployment was not requested.

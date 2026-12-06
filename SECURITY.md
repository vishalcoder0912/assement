# Security and dependency verification

The initial upgrade from NestJS 10 to 11 passed compilation, lint, 21 API tests and the high-severity production audit gate in run 46885948573. The audit showed one moderate production csv-parse advisory (GHSA-8cw4-87c7-c6xx) and the web audit failed due to PostCSS advisories including GHSA-r28c-9q8g-f849 and GHSA-fxqj-rqcc-2cmp. The latest change upgrades csv-parse to the patched 7.x line and overrides PostCSS to >=8.5.23 within major 8. CI now fails on moderate or higher production dependency findings. Inspect the new run to establish actual remediation.

Development dependency findings are tracked separately by npm install; they must not be represented as zero total vulnerabilities. CI uploads the resolved package lock and production audit report per package, but lockfiles are not yet committed. Commit the generated locks for reproducible installs after verifying the new audit.

Report security problems privately to the repository owner. Do not use the shared demo account to store sensitive or private data. Production requires a unique JWT secret and HTTPS frontend origin. The UI uses session storage for JWTs; a stricter production design should migrate to HttpOnly secure cookies and appropriate CSRF controls. Rate limiting is per-process, not shared across horizontally scaled services.

Advisories:
- https://github.com/advisories/GHSA-8cw4-87c7-c6xx
- https://github.com/advisories/GHSA-r28c-9q8g-f849
- https://github.com/advisories/GHSA-fxqj-rqcc-2cmp

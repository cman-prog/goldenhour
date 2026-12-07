# Trigger tests — privacy and safety audit

## Should trigger

1. Audit the release candidate for screenshot leaks through caches, logs, or network requests.
2. Check whether all safety-critical Hindi strings are reviewed and prohibited advice is blocked.
3. Review the app's privacy boundaries and report reproducible risks before release.

## Should not trigger

1. Add a button to the empty-case screen.
2. Fix one TypeScript error in the date formatter.
3. Write a unit test for a pure amount parser with no privacy or safety review requested.

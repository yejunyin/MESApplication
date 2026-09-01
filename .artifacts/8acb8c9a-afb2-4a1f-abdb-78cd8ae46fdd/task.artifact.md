# TODO List - Smooth Update & Cleanup

- [x] **Phase 1: Cleanup Logic**
    - [x] Implement cleanup in `MainActivity.onCreate` to remove stale APKs
- [x] **Phase 2: Install Logic Enhancement**
    - [x] Implement permission check for Unknown Sources (Android 8.0+)
    - [x] Refine `installApk` to trigger the system prompt immediately
- [x] **Phase 3: Verification**
    - [x] Verify build
    - [x] Manual test of the update prompt flow
    - [x] Verify file cleanup after update

# Security Summary

SMIT Edu enforces strict student/teacher isolation across Firestore, client views, and notification channels:

1. **Firestore Role & Write Isolation (`firestore.rules`)**:
   - **Students (`/students/{docId}`)**: Self-registered students must create profiles with `status == 'active'`, valid email matching `request.auth.token.email`, and immutable `uid`. Profile updates forbid tampering with `uid`, `email`, `studentId`, `batchId`, `batchName`, `course`, or `status`.
   - **Submissions (`/submissions/{docId}`)**: Student submissions are pinned to `studentUid == request.auth.uid`, enforce `evaluationStatus == 'pending_review'` and `checked == false`, and block student creation or modification of instructor-only fields (`marks`, `feedback`, `evaluatedAt`, `evaluatedBy`, `checked`) as well as cross-student `studentId` hijacking.
   - **Form Responses (`/form_responses/{docId}`)**: Public or signed-in form submissions enforce `respondentUid` binding when present, cap `answers` at 60 keys, and block client injection of `convertedAssignmentId` on creation.
   - **Notifications (`/notifications/{docId}`)**: Student reads (`get`/`list`) are strictly scoped to class-wide (`recipientRole == 'all'`) or personal (`recipientUid == request.auth.uid`) items. Student writes are limited to teacher-bound `'submission' | 'form'` alerts where `read == false && actorUid == request.auth.uid`, and status updates are constrained to marking `'read'` on owned or `'all'` notices.
2. **External URL Sanitization (`src/utils/academicLogic.ts` & `ShareableFormView.tsx`)**:
   - Every student submission URL, form `file_upload` link, and assignment link is validated with `isSafeExternalUrl()` (`http:` / `https:` only, rejecting `javascript:` or `data:` payloads).
3. **Strict Admin Gate (`/admin` & `App.tsx`)**:
   - Non-teacher accounts cannot render the Teacher/Admin workspace; `/admin` verifies role claims strictly against Firestore teacher/staff allowlists.

## PoC Verification

- **Anti-Self-Grading Check**: Creating or updating a `/submissions/{id}` document as a student containing `marks`, `feedback`, `evaluatedBy`, or `checked: true` is rejected by Firestore rules (`!('marks' in data)` and `diff.unchangedKeys` checks).
- **Scoped Notification Read/Write Check**: Querying `/notifications` as a student only succeeds on `recipientRole == 'all'` or `recipientUid == request.auth.uid`; attempting to read another student's `recipientUid` document or spoof `actorUid` fails Firestore security evaluation.
- **Form Injection Check**: Submitting `/form_responses` with `convertedAssignmentId` or non-HTTP `file_upload` links is blocked both client-side (`isSafeExternalUrl`) and server-side in `firestore.rules`.

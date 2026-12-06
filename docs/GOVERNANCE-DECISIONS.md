# Resolutions, voting and attendance

## Resolution lifecycle
A secretary, owner or admin creates a draft resolution against a meeting in the active organization. An authorized manager opens voting with a future close timestamp. Only active organization members whose role is `director` may cast one immutable vote (`for`, `against`, or `abstain`) while the voting window is open. A manager closes voting and the API records a deterministic tally and outcome.

The quorum threshold is a percentage of active director memberships at close time. Quorum requires at least the ceiling of eligible directors multiplied by the configured threshold. Approval percentage is calculated from decisive votes only (for + against); abstentions count toward quorum but not the approval denominator. A resolution with no quorum receives `no_quorum`; otherwise it is `approved` when the configured approval threshold is met, and `rejected` otherwise. The tally and thresholds are retained on the resolution and audit event.

## Attendance
Managers can record invited, present, absent, excused or remote attendance for an active member of the same organization and meeting. Attendance records are unique per organization, meeting and member. Attendance is operational recordkeeping and does not itself establish legal quorum.

## API
- `GET /api/v1/resolutions?page=&limit=&status=`
- `POST /api/v1/resolutions`
- `POST /api/v1/resolutions/:id/open` with `closesAt`
- `POST /api/v1/resolutions/:id/votes` with `choice`
- `POST /api/v1/resolutions/:id/close`
- `GET /api/v1/meetings/:meetingId/attendance`
- `PUT /api/v1/meetings/:meetingId/attendance/:userId` with `status`

Every endpoint requires a valid access token and an active membership in the selected organization. Organization scope is derived from the verified membership, never trusted from a request body. Manager actions require owner/admin/secretary. Voting requires the director role. Duplicate votes are rejected by a unique compound index.

## Limitations
This is a deterministic application workflow, not legal advice or a jurisdiction-specific corporate law engine. It does not implement weighted shares, proxy voting, delegated authority, electronic signatures, meeting notice requirements, abstention rules mandated by a company's charter, cryptographic ballot secrecy, independent scrutineering, or tamper-proof audit storage. Administrators can see operational tallies. Attendance records do not calculate statutory quorum. Use synthetic information only.

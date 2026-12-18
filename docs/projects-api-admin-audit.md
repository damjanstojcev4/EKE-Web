# Projects API and Admin audit — 2026-11-29

Initial audit, recorded before implementation. Implemented means the field already travels through storage, API and the indicated UI; Partial identifies validation or usability gaps.

| Field | Backend | Admin Panel | Public Details | Action Needed |
|---|---|---|---|---|
| Project Title | Implemented | Implemented | Implemented | Retain blank validation |
| Programme | Implemented | Implemented | Implemented | Retain optional text |
| Project Status | Partial | Partial | Partial | Keep legacy ON_GOING/PAST wire/storage values; label Ongoing/Completed |
| Start Date | Partial | Partial | Implemented | Require on writes and in form; reject invalid dates |
| End Date | Implemented | Implemented | Implemented | Keep nullable and date ordering |
| EU Grant | Implemented | Partial | Partial | Remove mandatory legacy budget input; retain existing grant/currency representation and budget compatibility |
| Countries Covered | Implemented | Partial | Implemented | Clarify existing comma-separated multiple-value convention |
| Key Action | Implemented | Implemented | Implemented | Retain optional text |
| Action Type | Implemented | Implemented | Implemented | Retain optional text |
| Website | Implemented | Partial | Implemented | Use URL input |
| Topics | Implemented | Partial | Partial | Clarify comma-separated values; filter empty topics |
| Summary | Partial | Partial | Implemented | Require nonblank description; eliminate duplicate mandatory quick summary |
| Summary Photo | Implemented | Implemented | Partial | Prefer actual summary photo over legacy project logo |
| Background | Partial | Missing | Partial | Reuse contentJson heading/paragraph blocks; add required text editor and validation |
| Objectives | Partial | Missing | Partial | Same existing block representation |
| Implementation | Partial | Missing | Partial | Same existing block representation |
| Partners / Logos | Partial | Partial | Implemented | Replace manual JSON with upload/preview/remove/replace/order controls; enforce max 8 |
| PDF | Implemented | Implemented | Partial | Hide download panel when absent; verify replacement/removal/retrieval |

## Relevant existing sources

- Backend: `Backend/ece-website/src/main/java/com/ece/ece_website/entity/Project.java`, `entity/ProjectStatus.java`, `repository/ProjectRepository.java`, `dto/ProjectDetailsRequest.java`, `dto/ProjectResponseDTO.java`, `dto/ProjectMapper.java`, `controller/ProjectController.java`, `service/ProjectService.java`, `service/ContentValidation.java`, `config/WebConfig.java` and existing upload security configuration.
- Admin: `Frontend/ece-website/src/app/admin/AdminDashboard.tsx`, `SupportingMedia.tsx`, `src/lib/admin-api.ts`.
- Public: `Frontend/ece-website/src/components/project-details/PublicProject.tsx`, `ProjectRoute.tsx`, `src/lib/api/projects.ts` and the existing ArticleContent renderer.
- Persistence: `deploy/staging/migrations/003-project-details.sql`; existing nullable columns, contentJson and ordered JSON partner references support the entire specified field list without new columns.
- Existing tests: backend `FullIntegrationApiTests.java`, `FullMigrationTests.java`; frontend `tests/project-details.spec.ts`.

Existing uploads use managed image/PDF directories, authenticated project write endpoints, file extension/MIME/size restrictions, and public resource retrieval. The project upload path needs content verification as extension/MIME alone can accept disguised bytes. References are detached on removal to preserve shared and legacy files. No production or staging access is needed.

## Field-to-source mapping

All persisted fields are in `entity/Project.java`, mapped through `dto/ProjectMapper.java` and `dto/ProjectResponseDTO.java`, and written by `controller/ProjectController.java`. All existing Admin fields are in `AdminDashboard.tsx`; all public fields are in `PublicProject.tsx`.

| Required field | Existing property / representation |
|---|---|
| Project Title | `title` |
| Programme | `programme` |
| Project Status | `status`: `ON_GOING` / `PAST` |
| Start Date / End Date | `startDate` / nullable `endDate` |
| EU Grant | `grantValue` + `currency`; legacy `budget` retained |
| Countries Covered | `countries`, comma-separated text |
| Key Action / Action Type | `keyAction` / `actionType` |
| Website | `website` |
| Topics | `topics`, comma-separated text |
| Summary | `description`; legacy `quickSummary` retained |
| Summary Photo | `imageFilePath` → response `image` |
| Background / Objectives / Implementation | Named heading and text blocks in `contentJson` |
| Partners / Logos | Ordered `partnerMediaJson`; legacy `partners` names retained |
| PDF | `pdfFilePath` → response `pdfUrl` |

The supplied `C:\Users\Damjan\Downloads\Project Details.png` was inspected as the UI reference. Final implementation and test results are in `projects-api-admin-report.md`.

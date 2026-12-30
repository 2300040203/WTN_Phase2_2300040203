# Wipro Full Stack Phase 2 Submission

This repository is the final Wipro daily submission structure for the College LMS project.

## College LMS Capstone

The complete existing College LMS project is preserved under `Capstone-Project/`. It contains the original application, configuration, database schema, tests, documentation, Wipro evidence, screenshots, demo media, and Postman evidence.

The existing project README is preserved at `Capstone-Project/README.md`. The original repository history remains on `main`; this integration branch adds the Wipro submission structure without replacing existing history.

## Submission structure

```text
College-LMS-Performance-Analytic/
├── Day-01-Spring-REST/
├── Day-02-Spring-Data-JPA/
├── Day-03-JPA-Advanced/
├── Day-04-Exception-Handling/
├── Day-05-Spring-Testing/
├── Day-15-React-Components/
├── Day-24-TypeScript/
├── Day-25-Angular-CLI/
├── Capstone-Project/
│   ├── apps/
│   ├── docs/
│   ├── prisma/
│   ├── tests/
│   ├── package.json
│   ├── pnpm-workspace.yaml
│   ├── docker-compose.yml
│   └── README.md
└── README.md
```

## Evidence boundary

The repository contains genuine Spring platform source for REST controllers, Spring Data JPA repositories, JPA entities/relationships, exception handlers, and Spring tests. Topic-mapped source is present in the Spring day folders. No day/date evidence was found, so the README files do not claim that any source was completed on a particular Wipro day.

The repository contains genuine React component and TypeScript work under the capstone frontend. No separate day/date evidence was found, so Day-15 and Day-24 contain relationship README files only and do not copy capstone React or TypeScript source into daily folders.

No Angular CLI project or `angular.json` was found, so Day-25 is pending the corresponding Angular CLI practical submission.

Existing Wipro screenshots, demo video, Postman evidence, and Wipro reports remain under `Capstone-Project/docs/wipro-submission/` and `Capstone-Project/postman/`. They are preserved as capstone evidence and are not assigned to a day without evidence.

## Capstone execution

Use `Capstone-Project/README.md` for the original project setup and execution instructions. The complete original workspace remains under `Capstone-Project/`; internal application directories and relative paths are preserved.

## Repository safety

- Existing GitHub history is preserved.
- Existing remote files are moved under `Capstone-Project/` rather than deleted.
- The existing project README is preserved at `Capstone-Project/README.md`.
- Generated `apps/web/tsconfig.tsbuildinfo` is removed from the current commit; its existing history remains.
- No force push is used.
- No real `.env`, credentials, API keys, node_modules, target, build, dist, coverage, or generated files are committed.

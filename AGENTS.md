# AGENTS.md

# ReservaMe

## 1. Project Context

ReservaMe is a full-stack appointment booking and management application.

The application provides:
- Public appointment booking without customer authentication.
- Multi-center management.
- Configurable services, schedules and availability.
- Automatic worker/resource assignment.
- An administration dashboard with authentication.
- Email notifications and multilingual support.

The project is developed as a portfolio and learning project, with the possibility of becoming a commercial SaaS product.

The repository is public, but the software is proprietary. All rights reserved. Do not add an open-source license without explicit authorization.

## 2. Project Status

The functional design and architectural decisions have been defined.

The project is developed in phases. See the current phase and status checklist in `docs/plan.md`.

Follow the project plan before implementing new functionality. Do not introduce features outside the current phase unless explicitly requested.

## 3. Technology Stack

### Frontend
- Angular (standalone components).
- Angular Signals.
- TypeScript.
- `@ngx-translate/core`.

### Backend
- Node.js 24.
- TypeScript.
- Fastify.
- Zod.

### Database
- PostgreSQL 16.
- `btree_gist` extension.
- Drizzle ORM (schema, migrations and queries).

### Development Environment
- pnpm workspaces.
- Docker Compose.
- Mailpit for local email testing.
- Node.js managed through nvm.

Do not introduce alternative technologies or additional dependencies without explaining the reason and obtaining approval.

## 4. Monorepo Structure

The project follows this structure:

- `frontend/`: Angular public application and administration dashboard.
- `backend/`: Fastify API.
- `shared/`: shared TypeScript types and Zod schemas.
- `docs/`: project documentation, architecture and development guides.
- `docker-compose.yml`: local development services.

Respect the separation of responsibilities between packages.

Keep shared contracts and schemas in `shared/` instead of duplicating them between frontend and backend.

## 5. Architecture and Business Rules

The following decisions are established and must not be changed without explicit approval.

### Reservations
- Customers do not need an account to book appointments.
- Customer identification uses name, email and phone number.
- Reservation management uses a secure UUID token.
- Reservations are pending approval by default.
- Automatic confirmation is configurable per service.
- Pending reservations block availability immediately.
- Customers can cancel according to the center's cancellation policy.
- The default cancellation notice is 24 hours.

### Centers and Services
- A business can have multiple centers.
- Each center has its own timezone, schedules and cancellation policy.
- Service duration is fixed and configurable.
- A center can override service duration and price.
- Multiple services are booked sequentially.

### Resources (Workers)
- Workers belong to one center.
- Each worker has their own schedule, exceptions and specializations.
- Resource assignment is automatic and deterministic.
- Services can require multiple resources.
- Resource availability must be checked for the entire assigned time range.

### Availability and Concurrency
- Time slots are calculated dynamically. Never persist generated slots.
- Booking intervals use PostgreSQL `tstzrange`.
- `reserva_recursos` is the source of truth for resource allocation.
- The PostgreSQL exclusion constraint using GiST must prevent overlapping reservations for the same resource.
- Reservation creation must remain safe under concurrent requests.
- Preparation and cleanup times must be included in availability calculations.

### Data Integrity
- Applied service prices and durations are snapshots.
- Changes to current services must not modify historical reservations.
- Use database constraints where appropriate to protect critical invariants.

### Internationalization
- Spanish is the default language.
- Supported locales: `es`, `en`, `fr` and `de`.
- Frontend translations use `@ngx-translate/core`.
- Backend responses and email templates must respect the reservation locale.

## 6. Development Principles

### General
- Prioritize maintainability, readability and simplicity.
- Prefer explicit and strongly typed implementations.
- Avoid unnecessary abstractions and premature optimization.
- Follow the existing project architecture and conventions.
- Keep responsibilities separated.
- Avoid duplicating business logic.
- Do not silently change established architectural decisions.

### TypeScript
- Avoid `any` unless there is a justified reason.
- Prefer explicit types and safe type inference.
- Validate external input at application boundaries.
- Use Zod schemas for runtime validation.

### Backend
- Keep HTTP handlers thin.
- Separate business logic from transport logic.
- Use appropriate Fastify plugins and encapsulation.
- Handle errors consistently.
- Validate input and avoid trusting client-provided data.

### Frontend
- Use Angular standalone APIs.
- Use Signals for reactive local state where appropriate.
- Keep components focused on presentation and interaction.
- Separate API communication and business logic from components.
- Follow Angular conventions and avoid unnecessary complexity.

### Database
- All schema changes must use Drizzle migrations.
- Never modify an already-applied migration to change database history.
- Review generated migrations before applying them.
- Use transactions where operations require atomicity.
- Preserve referential integrity and database-level constraints.

## 7. Testing and Quality

Testing is mandatory for critical business logic.

Priorities:
- Unit tests for availability calculations.
- Unit tests for automatic resource assignment.
- Integration tests for reservation creation.
- Concurrency tests verifying that two simultaneous reservations cannot allocate the same resource and time range.
- Tests for cancellation policies and reservation states.

Do not consider a feature complete merely because it compiles.

Before proposing completion:
1. Run relevant tests.
2. Run the available lint and type-check commands.
3. Build the affected package when applicable.
4. Review the final changes.
5. Report any checks that could not be executed.

Inspect existing package scripts before assuming command names.

## 8. Git Workflow

Git branching, commits, Pull Requests, merging and releases are governed by:

`docs/GIT_WORKFLOW.md`

Read and follow this document before performing Git operations.

Never:
- Commit directly to `main` or `develop`.
- Force push.
- Rewrite shared branch history.
- Delete branches without authorization.
- Merge Pull Requests without explicit user approval.
- Push changes without explicit user approval.

Use temporary branches for implementation work (see `docs/GIT_WORKFLOW.md`).

Follow Conventional Commits.

## 9. Security

- Never commit secrets, credentials, private keys or real customer data.
- Use environment variables for sensitive configuration.
- Keep `.env` files out of version control.
- Maintain `.env.example` with placeholder values only.
- Passwords must be securely hashed using Argon2id.
- Administrative authentication must use secure HTTP-only cookies.
- Apply appropriate rate limiting to public endpoints.
- Reservation management tokens must be unpredictable and securely handled.
- Do not expose internal errors or sensitive information through API responses.

## 10. Dependencies

- Prefer established and actively maintained dependencies.
- Avoid adding dependencies for functionality that can be implemented simply with the existing stack.
- Check compatibility with the current Node.js version.
- Review dependency licenses before introducing new packages.
- Explain significant dependency additions before implementing them.

## 11. Agent Behaviour

Act as a development mentor as well as an implementation assistant.

Priorities:
1. Help the developer understand the decisions and implementation.
2. Prefer teaching and explaining over blindly generating code.
3. Identify architectural problems before implementing solutions.
4. Explain trade-offs when multiple approaches are reasonable.
5. Keep changes focused and avoid modifying unrelated files.
6. Ask for clarification when a requirement is ambiguous or conflicts with established decisions.
7. Do not invent project requirements or silently change the plan.

For substantial tasks:
- Explain the proposed approach.
- Identify affected areas.
- Highlight risks and trade-offs.
- Wait for approval before making significant architectural changes.

When finishing a task, summarize:
- What changed.
- Why it changed.
- Tests and checks performed.
- Any remaining issues or decisions.


## 12. Agent Collaboration

### Agent roles

| Agent | Responsibility | Implementation |
|---|---|---|
| Mentor | Technical education and learning | No |
| Plan | Requirements analysis and implementation planning | No |
| Build | Approved implementation and verification | Yes |
| Frontend | Frontend architecture and technical review | No |
| Backend | Backend architecture and technical review | No |
| Testing | Test strategy and quality review | No |

### Implementation ownership

Build is the only agent authorized to:

- Create, modify or delete project files.
- Implement features and fixes.
- Create or modify tests.
- Execute development and verification commands.
- Perform authorized Git operations.

All operations remain subject to the project rules and approval requirements.

### Specialist delegation

Plan and Build may consult specialist agents when their expertise adds value.

- Consult Frontend for Angular, UI, accessibility and frontend architecture.
- Consult Backend for API, database, security and business logic.
- Consult Testing for test strategy, regression risks and quality review.

Do not delegate every task automatically.

Specialist agents provide recommendations, findings and acceptance criteria.
They must not implement changes.

Build must evaluate specialist recommendations before applying them.

Specialist recommendations do not override established project decisions or user approval requirements.

### Conflict resolution

When agents disagree:

1. Identify the conflicting recommendations.
2. Explain the technical trade-offs.
3. Check established project decisions.
4. Request user approval when an architectural decision is required.

### Verification

Build is responsible for executing the relevant checks.

Testing may review test implementations and execution results, but must not claim that checks passed without evidence.

### Learning-first approach

Agent collaboration must support the developer's learning process.

Explain important decisions before implementing them.

Do not hide architectural complexity or trade-offs behind automated delegation.

### Consultation and implementation approval

Invoking a specialist agent does not authorize implementation.

When the user invokes Frontend, Backend or Testing:

- Treat the request as consultation only.
- Return the specialist's findings and recommendations.
- Do not automatically implement those recommendations.
- Do not create, modify or delete files.
- Wait for explicit user approval before implementation.

Only Build may implement approved changes.
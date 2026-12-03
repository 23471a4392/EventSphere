# Contributing to EventSphere

Thank you for contributing to EventSphere! Please review the architecture and database schema before submitting changes.

## Development Workflow

1. Check [DEVELOPMENT_TASKS.md](./DEVELOPMENT_TASKS.md) for open or unassigned tasks and confirm task dependencies.
2. Create a focused feature branch:
   ```bash
   git checkout -b feat/short-task-description
   ```
3. Keep frontend and backend changes modular:
   - Backend schemas in `backend/app/schemas/`
   - Route handlers in `backend/app/routers/`
   - Shared UI components in `frontend/src/components/`
4. Follow the EventSphere Design System:
   - Use Warm Ivory (`#F7F1E8`), Deep Burgundy (`#641E35`), Champagne Gold (`#C9A66B`), Forest Green (`#28483B`), and Charcoal (`#24201F`).
   - Avoid generic blue-and-white styling.
5. Run backend `pytest`, frontend `npm run build`, and `npm test` before opening a Pull Request.
6. Update [CONTRIBUTOR_PROGRESS.md](./CONTRIBUTOR_PROGRESS.md) honestly when your work is complete and verified.

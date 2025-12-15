// src/server/root.ts  (add driver)
import { router } from "./trpc";
import { organisationRouter } from "./routers/organisation";
import { driverRouter } from "./routers/driver";
import { vehicleRouter } from "./routers/vehicle";
import { assignmentRouter } from "./routers/assignment";
import { fineRouter } from "./routers/fine";
import { taskRouter } from "./routers/task";


export const appRouter = router({
  organisation: organisationRouter,
  driver: driverRouter,
  vehicle: vehicleRouter,
  assignment: assignmentRouter,
  fine: fineRouter,
  task: taskRouter,
});

export type AppRouter = typeof appRouter;

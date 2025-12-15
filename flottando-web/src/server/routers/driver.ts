import { z } from "zod";
import { router, publicProcedure } from "../trpc";

const API = "http://127.0.0.1:8000";

export const driverRouter = router({
  // ✅ LIST ALL DRIVERS (NEW)
  listAll: publicProcedure.query(async () => {
    const res = await fetch(`${API}/driver/list/all`);
    return res.json();
  }),

  listByOrganisation: publicProcedure
    .input(z.number())
    .query(async ({ input }) => {
      const res = await fetch(`${API}/organisation/${input}/drivers`);
      return res.json();
    }),

  create: publicProcedure
    .input(
      z.object({
        name: z.string(),
        region: z.string().optional(),
        phone: z.string().optional(),
        experienceYears: z.number().optional(),
        startingDate: z.string().optional(),
        managerName: z.string().optional(),
        managerPhone: z.string().optional(),
        resume_id: z.number().optional(),
        contract_id: z.number().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const res = await fetch(`${API}/driver/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      return res.json();
    }),

  // ✅ ADD DRIVER TO ORG (NEW)
  addToOrganisation: publicProcedure
    .input(
      z.object({
        organisationId: z.number(),
        driverId: z.number(),
      })
    )
    .mutation(async ({ input }) => {
      const res = await fetch(
        `${API}/organisation/${input.organisationId}/driver/add/${input.driverId}`,
        { method: "POST" }
      );
      return res.json();
    }),

  update: publicProcedure
    .input(
      z.object({
        id: z.number(),
        data: z.record(z.string(), z.unknown()),
      })
    )
    .mutation(async ({ input }) => {
      const res = await fetch(`${API}/driver/update/${input.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input.data),
      });
      return res.json();
    }),

  remove: publicProcedure
    .input(z.number())
    .mutation(async ({ input }) => {
      const res = await fetch(`${API}/driver/delete/${input}`, {
        method: "DELETE",
      });
      return res.json();
    }),
});

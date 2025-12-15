import { z } from "zod";
import { router, publicProcedure } from "../trpc";

const API = "http://127.0.0.1:8000";

export const assignmentRouter = router({
  listAll: publicProcedure.query(async () => {
    const res = await fetch(`${API}/assignment/list/all`);
    return res.json();
  }),

  getById: publicProcedure.input(z.number()).query(async ({ input }) => {
    const res = await fetch(`${API}/assignment/${input}`);
    return res.json();
  }),

  listByDriver: publicProcedure.input(z.number()).query(async ({ input }) => {
    const res = await fetch(`${API}/driver/${input}/assignments`);
    return res.json();
  }),

  listByVehicle: publicProcedure.input(z.number()).query(async ({ input }) => {
    const res = await fetch(`${API}/vehicle/${input}/assignments`);
    return res.json();
  }),

  create: publicProcedure
    .input(
      z.object({
        driver_id: z.number(),
        vehicle_id: z.number(),
        details: z.string().optional(),
        assignmentDate: z.string().optional(),
        status: z.enum(["Open", "Closed"]).optional(),
      })
    )
    .mutation(async ({ input }) => {
      const res = await fetch(`${API}/assignment/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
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
      const res = await fetch(`${API}/assignment/update/${input.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input.data),
      });
      return res.json();
    }),

  remove: publicProcedure.input(z.number()).mutation(async ({ input }) => {
    const res = await fetch(`${API}/assignment/delete/${input}`, {
      method: "DELETE",
    });
    return res.json();
  }),
});

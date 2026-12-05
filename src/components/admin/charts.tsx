"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export type MonthlyPoint = { month: string; label: string; value: number };

export function RegistrationsChart({ data }: { data: MonthlyPoint[] }) {
  const empty = data.every((d) => d.value === 0);
  return (
    <div className="h-64 w-full">
      {empty ? (
        <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
          No registrations in the last 6 months.
        </div>
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }} barCategoryGap="28%">
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 12, fill: "#526477" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 12, fill: "#526477" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: "rgba(0,87,184,0.06)" }}
              contentStyle={{
                borderRadius: 10,
                border: "1px solid #dce4ec",
                fontSize: 13,
                boxShadow: "0 4px 12px rgba(16,43,70,0.08)",
              }}
            />
            <Bar dataKey="value" name="Registrations" fill="#0057b8" radius={[6, 6, 0, 0]} maxBarSize={42} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}

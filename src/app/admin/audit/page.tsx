import { redirect } from "next/navigation";

import {
  deleteAuditPresetAction,
  saveAuditPresetAction,
} from "@/actions/audit-preset-actions";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requireRole } from "@/lib/auth/authorization";
import { connectToDatabase } from "@/lib/mongodb";
import AuditLog from "@/models/AuditLog";
import AuditPreset from "@/models/AuditPreset";

type AuditPageProps = {
  searchParams: Promise<{
    page?: string;
    event?: string;
    status?: "success" | "failure" | "rate_limited" | "";
    requestId?: string;
    actorEmail?: string;
    fromHours?: string;
  }>;
};

function statusVariant(status: string): "default" | "secondary" | "destructive" {
  if (status === "success") {
    return "default";
  }

  if (status === "rate_limited") {
    return "secondary";
  }

  return "destructive";
}

export default async function AdminAuditPage({ searchParams }: AuditPageProps) {
  let userId = "";

  try {
    const user = await requireRole(["admin"]);
    userId = user.id;
  } catch {
    redirect("/admin");
  }

  const {
    page: pageRaw,
    event = "",
    status = "",
    requestId = "",
    actorEmail = "",
    fromHours = "",
  } = await searchParams;

  const page = Math.max(1, Number(pageRaw ?? "1"));
  const limit = 20;

  const filter: Record<string, unknown> = {};

  if (event.trim()) {
    filter.event = { $regex: event.trim(), $options: "i" };
  }

  if (status.trim()) {
    filter.status = status;
  }

  if (requestId.trim()) {
    filter.requestId = { $regex: requestId.trim(), $options: "i" };
  }

  if (actorEmail.trim()) {
    filter.actorEmail = { $regex: actorEmail.trim(), $options: "i" };
  }

  const hours = Number(fromHours || "0");
  if (Number.isFinite(hours) && hours > 0) {
    filter.$expr = {
      $gte: [
        "$createdAt",
        {
          $dateSubtract: {
            startDate: "$$NOW",
            unit: "hour",
            amount: hours,
          },
        },
      ],
    };
  }

  const queryForLinks =
    `event=${encodeURIComponent(event)}` +
    `&status=${encodeURIComponent(status)}` +
    `&requestId=${encodeURIComponent(requestId)}` +
    `&actorEmail=${encodeURIComponent(actorEmail)}` +
    `&fromHours=${encodeURIComponent(fromHours)}`;

  await connectToDatabase();

  const [logs, total, presets] = await Promise.all([
    AuditLog.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    AuditLog.countDocuments(filter),
    AuditPreset.find({ ownerId: userId })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean(),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <section className="space-y-4">
      <div>
        <h1 className="text-3xl font-semibold text-zinc-900">Audit Logs</h1>
        <p className="mt-1 text-zinc-600">Security and system event timeline.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-4 flex flex-wrap gap-2 text-sm">
            <a className="rounded-lg border border-zinc-200 px-3 py-1.5" href="?status=failure&fromHours=24">
              Failures (24h)
            </a>
            <a className="rounded-lg border border-zinc-200 px-3 py-1.5" href="?status=rate_limited&fromHours=24">
              Rate limited (24h)
            </a>
            <a className="rounded-lg border border-zinc-200 px-3 py-1.5" href="?event=auth.login&fromHours=24">
              Login events (24h)
            </a>
            <a className="rounded-lg border border-zinc-200 px-3 py-1.5" href="?event=ai.generate_article&fromHours=24">
              AI events (24h)
            </a>
            <a className="rounded-lg border border-zinc-200 px-3 py-1.5" href="?">
              Reset
            </a>
          </div>

          <form className="grid gap-3 md:grid-cols-6">
            <input
              name="event"
              defaultValue={event}
              placeholder="Event"
              className="h-9 rounded-lg border border-zinc-200 px-3 text-sm"
            />
            <select
              name="status"
              defaultValue={status}
              className="h-9 rounded-lg border border-zinc-200 px-3 text-sm"
            >
              <option value="">All statuses</option>
              <option value="success">Success</option>
              <option value="failure">Failure</option>
              <option value="rate_limited">Rate limited</option>
            </select>
            <input
              name="requestId"
              defaultValue={requestId}
              placeholder="Request ID"
              className="h-9 rounded-lg border border-zinc-200 px-3 text-sm"
            />
            <input
              name="actorEmail"
              defaultValue={actorEmail}
              placeholder="Actor email"
              className="h-9 rounded-lg border border-zinc-200 px-3 text-sm"
            />
            <input
              name="fromHours"
              defaultValue={fromHours}
              placeholder="From hours (e.g. 24)"
              className="h-9 rounded-lg border border-zinc-200 px-3 text-sm"
            />
            <button className="h-9 rounded-lg bg-zinc-900 px-3 text-sm font-medium text-white">
              Apply
            </button>
          </form>

          <div className="mt-3">
            <div className="flex flex-wrap gap-2">
              <a
                className="inline-flex rounded-lg border border-zinc-200 px-3 py-1.5 text-sm"
                href={`/api/admin/audit/export?${queryForLinks}`}
              >
                Export CSV
              </a>
              <a
                className="inline-flex rounded-lg border border-zinc-200 px-3 py-1.5 text-sm"
                href={`/api/admin/audit/export?${queryForLinks}&status=failure`}
              >
                Export Failures CSV
              </a>
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-zinc-200 p-3">
            <p className="mb-3 text-sm font-medium text-zinc-800">Save current filter as preset</p>
            <form action={saveAuditPresetAction} className="flex flex-wrap items-center gap-2">
              <input
                name="name"
                required
                minLength={2}
                placeholder="Preset name"
                className="h-9 rounded-lg border border-zinc-200 px-3 text-sm"
              />
              <input type="hidden" name="event" value={event} />
              <input type="hidden" name="status" value={status} />
              <input type="hidden" name="requestId" value={requestId} />
              <input type="hidden" name="actorEmail" value={actorEmail} />
              <input type="hidden" name="fromHours" value={fromHours} />
              <button className="h-9 rounded-lg bg-zinc-900 px-3 text-sm font-medium text-white">
                Save preset
              </button>
            </form>
          </div>

          <div className="mt-4 rounded-xl border border-zinc-200 p-3">
            <p className="mb-3 text-sm font-medium text-zinc-800">Saved presets</p>
            {presets.length === 0 ? (
              <p className="text-sm text-zinc-600">No presets yet.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {presets.map((preset) => {
                  const presetQuery =
                    `event=${encodeURIComponent(preset.event || "")}` +
                    `&status=${encodeURIComponent(preset.status || "")}` +
                    `&requestId=${encodeURIComponent(preset.requestId || "")}` +
                    `&actorEmail=${encodeURIComponent(preset.actorEmail || "")}` +
                    `&fromHours=${encodeURIComponent(String(preset.fromHours || ""))}`;

                  return (
                    <div key={preset._id.toString()} className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 px-2 py-1">
                      <a className="text-sm text-zinc-800 hover:underline" href={`?${presetQuery}`}>
                        {preset.name}
                      </a>
                      <form action={deleteAuditPresetAction}>
                        <input type="hidden" name="presetId" value={preset._id.toString()} />
                        <button className="text-xs text-red-600" type="submit">
                          Delete
                        </button>
                      </form>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Events</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Time</TableHead>
                <TableHead>Event</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>Request ID</TableHead>
                <TableHead>IP</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.map((log) => (
                <TableRow key={log._id.toString()}>
                  <TableCell>{new Date(log.createdAt).toLocaleString()}</TableCell>
                  <TableCell>{log.event}</TableCell>
                  <TableCell>
                    <Badge variant={statusVariant(log.status)}>{log.status}</Badge>
                  </TableCell>
                  <TableCell>{log.actorEmail || "-"}</TableCell>
                  <TableCell>{log.requestId || "-"}</TableCell>
                  <TableCell>{log.ip || "-"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <div className="mt-4 flex items-center justify-between">
            <p className="text-sm text-zinc-600">
              Page {page} of {totalPages}
            </p>
            <div className="flex items-center gap-2 text-sm">
              <a
                className="rounded-lg border border-zinc-200 px-3 py-1.5"
                href={`?page=${Math.max(1, page - 1)}&${queryForLinks}`}
              >
                Prev
              </a>
              <a
                className="rounded-lg border border-zinc-200 px-3 py-1.5"
                href={`?page=${Math.min(totalPages, page + 1)}&${queryForLinks}`}
              >
                Next
              </a>
            </div>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}

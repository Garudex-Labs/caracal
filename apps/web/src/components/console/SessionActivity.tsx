/*
Copyright (C) 2026 Garudex Labs.  All Rights Reserved.
Caracal, a product of Garudex Labs

Session activity from the durable audit log.
*/
import { Link } from "@tanstack/react-router";
import { Badge, Skeleton } from "@/components/ui";
import { auditDecisionTone, auditEventContext, auditEventLabel } from "@/lib/auditPresentation";
import { relativeTime } from "@/lib/time";
import { useSessionActivity } from "@/platform/api/hooks";
import { appLink } from "@/platform/nav/appLink";

// Authoritative record of what the session actually did: the durable audit events correlated
// by the wire `agent_session_id` field, newest first. This is the
// core of the session audit - it answers "what happened" beyond the current lifecycle state.
export function SessionActivity({ zoneId, sessionId }: { zoneId: string; sessionId: string }) {
  const activity = useSessionActivity(zoneId, sessionId);
  const events = activity.data?.rows ?? [];

  return (
    <section className="border-t border-border pt-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Activity
        </h3>
        <Link
          to={appLink("/audit")}
          search={{ sessionId }}
          className="text-xs text-muted-foreground hover:text-foreground hover:underline"
        >
          Open in Audit
        </Link>
      </div>
      {activity.isLoading ? (
        <Skeleton className="mt-3 h-16 w-full" />
      ) : events.length === 0 ? (
        <p className="mt-3 text-xs text-muted-foreground">
          No recorded activity yet. Exchanges and authority decisions appear here as the session
          acts.
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {events.map((event) => {
            const context = auditEventContext(event);
            const latency = event.metadata_json?.latency_ms;
            return (
              <li
                key={event.id}
                className="flex items-start justify-between gap-3 border border-border bg-muted/10 px-3 py-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-foreground">
                      {auditEventLabel(event.event_type, event.decision)}
                    </span>
                    {event.decision ? (
                      <Badge tone={auditDecisionTone(event.decision)}>{event.decision}</Badge>
                    ) : null}
                  </div>
                  {context ? (
                    <div className="mt-0.5 truncate font-mono text-[10px] text-muted-foreground">
                      {context}
                    </div>
                  ) : null}
                </div>
                <div className="shrink-0 text-right text-[10px] text-muted-foreground">
                  <div>{relativeTime(event.occurred_at)}</div>
                  {typeof latency === "number" ? <div>{latency}ms</div> : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

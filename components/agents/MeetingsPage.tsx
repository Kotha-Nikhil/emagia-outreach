"use client";

import { useState, useEffect } from "react";
import {
  getCalendlyStatus,
  getCalendlyEventTypes,
  getUpcomingMeetings,
  getPastMeetings,
  getMeetingStats,
  type CalendlyStatus,
  type CalendlyEvent,
  type CalendlyEventType,
  type MeetingStats,
} from "@/lib/api/agents";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";

const css = {
  bgPrimary: "var(--bg-primary)",
  bgSecondary: "var(--bg-secondary)",
  bgTertiary: "var(--bg-tertiary)",
  bgElevated: "var(--bg-elevated)",
  borderSubtle: "var(--border-subtle)",
  borderDefault: "var(--border-default)",
  textPrimary: "var(--text-primary)",
  textSecondary: "var(--text-secondary)",
  textTertiary: "var(--text-tertiary)",
  accentPrimary: "var(--accent-primary)",
  accentSubtle: "var(--accent-subtle)",
  success: "var(--success)",
  warning: "var(--warning)",
  danger: "var(--danger)",
  info: "var(--info)",
  gradientAccent: "var(--gradient-accent)",
  fontMono: "var(--font-mono)",
};

function StatBlock({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div
      style={{
        flex: 1,
        minWidth: 140,
        padding: "18px 20px",
        borderRadius: 14,
        background: `${color}08`,
        border: `1px solid ${color}20`,
      }}
    >
      <div
        style={{
          fontSize: 30,
          fontWeight: 700,
          fontFamily: css.fontMono,
          color,
          lineHeight: 1,
        }}
      >
        {value}
      </div>
      <div style={{ fontSize: 12, color: css.textTertiary, marginTop: 6 }}>{label}</div>
    </div>
  );
}

function SkeletonCard() {
  return (
    <div
      style={{
        background: css.bgSecondary,
        border: `1px solid ${css.borderDefault}`,
        borderRadius: 12,
        padding: 18,
        display: "flex",
        gap: 16,
        animation: "pulse 1.5s ease-in-out infinite",
      }}
    >
      <div
        style={{
          width: 48,
          height: 48,
          borderRadius: 10,
          background: css.bgTertiary,
          flexShrink: 0,
        }}
      />
      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ height: 14, width: "60%", borderRadius: 4, background: css.bgTertiary }} />
        <div style={{ height: 12, width: "40%", borderRadius: 4, background: css.bgTertiary }} />
        <div style={{ height: 12, width: "30%", borderRadius: 4, background: css.bgTertiary }} />
      </div>
    </div>
  );
}

function MeetingCard({
  meeting,
  isPast,
}: {
  meeting: CalendlyEvent;
  isPast: boolean;
}) {
  const startDate = new Date(meeting.start_time);
  const endDate = new Date(meeting.end_time);
  const today = new Date();
  const meetingIsToday = startDate.toDateString() === today.toDateString();

  const formatTime = (d: Date) =>
    d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

  const formatDate = (d: Date) =>
    d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });

  const durationMin = Math.round((endDate.getTime() - startDate.getTime()) / 60000);

  return (
    <div
      style={{
        background: css.bgSecondary,
        border: `1px solid ${meetingIsToday ? "rgba(99,102,241,0.3)" : css.borderDefault}`,
        borderRadius: 12,
        padding: 18,
        display: "flex",
        gap: 16,
        transition: "border-color 0.15s",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = "var(--accent-primary)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = meetingIsToday
          ? "rgba(99,102,241,0.3)"
          : "var(--border-default)";
      }}
    >
      {/* Date block */}
      <div
        style={{
          width: 52,
          height: 52,
          borderRadius: 10,
          background: meetingIsToday ? "rgba(99,102,241,0.12)" : css.bgTertiary,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          border: meetingIsToday ? "1px solid rgba(99,102,241,0.2)" : "none",
        }}
      >
        <span
          style={{
            fontSize: 10,
            fontWeight: 600,
            color: meetingIsToday ? css.info : css.textTertiary,
            textTransform: "uppercase",
          }}
        >
          {startDate.toLocaleDateString("en-US", { month: "short" })}
        </span>
        <span
          style={{
            fontSize: 18,
            fontWeight: 700,
            fontFamily: css.fontMono,
            color: meetingIsToday ? css.info : css.textPrimary,
            lineHeight: 1,
          }}
        >
          {startDate.getDate()}
        </span>
      </div>

      {/* Content */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <h4
            style={{
              margin: 0,
              fontSize: 14,
              fontWeight: 600,
              color: css.textPrimary,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {meeting.name}
          </h4>
          <span
            style={{
              fontSize: 11,
              fontWeight: 500,
              padding: "2px 8px",
              borderRadius: 999,
              background:
                meeting.status === "active"
                  ? "rgba(16,185,129,0.1)"
                  : "rgba(100,116,139,0.12)",
              color: meeting.status === "active" ? css.success : css.textTertiary,
            }}
          >
            {meeting.status}
          </span>
          {meetingIsToday && (
            <span
              style={{
                fontSize: 11,
                fontWeight: 500,
                padding: "2px 8px",
                borderRadius: 999,
                background: "rgba(99,102,241,0.1)",
                color: css.info,
              }}
            >
              Today
            </span>
          )}
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            marginTop: 6,
            fontSize: 12,
            color: css.textTertiary,
          }}
        >
          <span style={{ fontFamily: css.fontMono }}>
            {formatTime(startDate)} - {formatTime(endDate)}
          </span>
          <span>{formatDate(startDate)}</span>
          <span
            style={{
              padding: "1px 6px",
              borderRadius: 4,
              background: css.bgTertiary,
              fontSize: 11,
            }}
          >
            {durationMin}m
          </span>
        </div>

        {/* Attendees */}
        {meeting.invitee_name && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              marginTop: 8,
              fontSize: 12,
              color: css.textSecondary,
            }}
          >
            <span
              style={{
                width: 22,
                height: 22,
                borderRadius: 999,
                background: css.accentSubtle,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 10,
                fontWeight: 600,
                color: css.accentPrimary,
                flexShrink: 0,
              }}
            >
              {meeting.invitee_name.charAt(0).toUpperCase()}
            </span>
            <span>{meeting.invitee_name}</span>
            {meeting.invitee_email && (
              <span style={{ color: css.textTertiary }}>{meeting.invitee_email}</span>
            )}
            {meeting.invitee_company && (
              <span
                style={{
                  padding: "1px 8px",
                  borderRadius: 999,
                  background: css.accentSubtle,
                  color: css.accentPrimary,
                  fontSize: 11,
                }}
              >
                {meeting.invitee_company}
              </span>
            )}
          </div>
        )}

        {meeting.location && (
          <div style={{ fontSize: 12, color: css.textTertiary, marginTop: 6 }}>
            {meeting.location}
          </div>
        )}
      </div>

      {/* Actions */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-end",
          gap: 6,
          flexShrink: 0,
        }}
      >
        {meeting.location && meeting.location.startsWith("http") && (
          <a
            href={meeting.location}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              padding: "6px 14px",
              borderRadius: 8,
              background: css.gradientAccent,
              color: "#fff",
              fontSize: 12,
              fontWeight: 600,
              textDecoration: "none",
            }}
          >
            Join
          </a>
        )}
        {!isPast && meeting.reschedule_url && (
          <a
            href={meeting.reschedule_url}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              fontSize: 11,
              color: css.textTertiary,
              textDecoration: "none",
            }}
          >
            Reschedule
          </a>
        )}
        {!isPast && meeting.cancel_url && (
          <a
            href={meeting.cancel_url}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              fontSize: 11,
              color: css.textTertiary,
              textDecoration: "none",
            }}
          >
            Cancel
          </a>
        )}
      </div>
    </div>
  );
}

export default function MeetingsPage() {
  const [calendlyStatus, setCalendlyStatus] = useState<CalendlyStatus | null>(null);
  const [eventTypes, setEventTypes] = useState<CalendlyEventType[]>([]);
  const [upcomingMeetings, setUpcomingMeetings] = useState<CalendlyEvent[]>([]);
  const [pastMeetings, setPastMeetings] = useState<CalendlyEvent[]>([]);
  const [stats, setStats] = useState<MeetingStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeView, setActiveView] = useState<"upcoming" | "past">("upcoming");

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [status, types, upcoming, past, meetingStats] = await Promise.all([
        getCalendlyStatus(),
        getCalendlyEventTypes(),
        getUpcomingMeetings(30),
        getPastMeetings(30),
        getMeetingStats(),
      ]);
      setCalendlyStatus(status);
      setEventTypes(types);
      setUpcomingMeetings(upcoming);
      setPastMeetings(past);
      setStats(meetingStats);
    } catch (e) {
      console.error("Failed to load Calendly data:", e);
    } finally {
      setLoading(false);
    }
  };

  const meetings = activeView === "upcoming" ? upcomingMeetings : pastMeetings;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <h1
            style={{
              fontSize: 28,
              fontWeight: 700,
              background: "linear-gradient(135deg, #6366F1, #8B5CF6)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              margin: 0,
            }}
          >
            Meetings
          </h1>
          <p style={{ color: css.textTertiary, fontSize: 14, marginTop: 4 }}>
            Track all your Calendly meetings in one place
          </p>
        </div>
        {calendlyStatus?.connected && calendlyStatus.user && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "8px 16px",
              background: "rgba(99,102,241,0.08)",
              borderRadius: 10,
              border: "1px solid rgba(99,102,241,0.15)",
            }}
          >
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: 999,
                background: css.info,
                boxShadow: "0 0 6px rgba(99,102,241,0.5)",
              }}
            />
            <span style={{ fontSize: 13, fontWeight: 500, color: css.info }}>
              {calendlyStatus.user.name}
            </span>
            <a
              href={calendlyStatus.user.scheduling_url}
              target="_blank"
              rel="noopener noreferrer"
              style={{ fontSize: 12, color: css.textTertiary, textDecoration: "none" }}
            >
              Booking Page
            </a>
          </div>
        )}
      </div>

      {/* Stats Bar */}
      {stats && (
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <StatBlock label="Meetings Today" value={stats.today_count} color="#6366F1" />
          <StatBlock label="This Week" value={stats.this_week_count} color="#3B82F6" />
          <StatBlock label="Total Upcoming" value={stats.upcoming_count} color="#10B981" />
          <StatBlock label="Completed" value={stats.past_30_days_count} color="#F59E0B" />
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {[1, 2, 3].map((i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      )}

      {/* Not Connected State */}
      {!calendlyStatus?.connected && !loading && (
        <div
          style={{
            borderRadius: 16,
            border: `2px dashed rgba(99,102,241,0.25)`,
            background: "rgba(99,102,241,0.03)",
            padding: "48px 24px",
            textAlign: "center",
          }}
        >
          <svg
            width="64"
            height="64"
            viewBox="0 0 64 64"
            fill="none"
            style={{ margin: "0 auto 16px", opacity: 0.3 }}
          >
            <rect
              x="8"
              y="10"
              width="48"
              height="44"
              rx="6"
              stroke="var(--info)"
              strokeWidth="2"
            />
            <path d="M8 22h48" stroke="var(--info)" strokeWidth="2" />
            <circle cx="20" cy="16" r="2" fill="var(--info)" />
            <circle cx="32" cy="16" r="2" fill="var(--info)" />
            <circle cx="44" cy="16" r="2" fill="var(--info)" />
          </svg>
          <h3 style={{ fontSize: 18, fontWeight: 600, color: css.textPrimary, margin: 0 }}>
            Connect Calendly
          </h3>
          <p style={{ color: css.textTertiary, fontSize: 13, marginTop: 8, maxWidth: 380, margin: "8px auto 0" }}>
            Add your Calendly credentials to your{" "}
            <code
              style={{
                background: css.bgTertiary,
                padding: "2px 6px",
                borderRadius: 4,
                color: css.info,
                fontSize: 12,
              }}
            >
              .env
            </code>{" "}
            file
          </p>
          <div
            style={{
              marginTop: 24,
              textAlign: "left",
              maxWidth: 480,
              marginLeft: "auto",
              marginRight: "auto",
              background: css.bgSecondary,
              borderRadius: 10,
              padding: 16,
              fontFamily: css.fontMono,
              fontSize: 12,
              border: `1px solid ${css.borderDefault}`,
              color: css.textTertiary,
              lineHeight: 1.8,
            }}
          >
            <div>CALENDLY_ACCESS_TOKEN=your_token</div>
            <div>CALENDLY_USER_URI=https://api.calendly.com/users/...</div>
          </div>
        </div>
      )}

      {calendlyStatus?.connected && !loading && (
        <>
          {/* Event Types / Booking Links */}
          {eventTypes.length > 0 && (
            <div
              style={{
                background: css.bgSecondary,
                border: `1px solid ${css.borderDefault}`,
                borderRadius: 14,
                padding: 20,
              }}
            >
              <h3
                style={{
                  fontSize: 14,
                  fontWeight: 600,
                  color: css.textPrimary,
                  margin: "0 0 14px 0",
                }}
              >
                Booking Links
              </h3>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
                  gap: 10,
                }}
              >
                {eventTypes.map((et) => (
                  <a
                    key={et.uri}
                    href={et.scheduling_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      padding: "12px 14px",
                      borderRadius: 10,
                      background: css.bgTertiary,
                      border: `1px solid ${css.borderDefault}`,
                      textDecoration: "none",
                      transition: "border-color 0.15s",
                    }}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.borderColor = "rgba(99,102,241,0.4)")
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.borderColor = "var(--border-default)")
                    }
                  >
                    <span
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: 999,
                        background: et.color || "#8b5cf6",
                        flexShrink: 0,
                      }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: 13,
                          fontWeight: 500,
                          color: css.textPrimary,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {et.name}
                      </div>
                      <div style={{ fontSize: 11, color: css.textTertiary }}>
                        {et.duration_minutes} min
                      </div>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* View Tabs + Refresh */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div
              style={{
                display: "flex",
                gap: 2,
                background: css.bgTertiary,
                borderRadius: 10,
                padding: 3,
              }}
            >
              {(
                [
                  { key: "upcoming", label: `Upcoming (${upcomingMeetings.length})` },
                  { key: "past", label: `Past (${pastMeetings.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveView(tab.key)}
                  style={{
                    padding: "8px 20px",
                    borderRadius: 8,
                    border: "none",
                    fontSize: 13,
                    fontWeight: 500,
                    cursor: "pointer",
                    transition: "all 0.15s",
                    background: activeView === tab.key ? css.bgElevated : "transparent",
                    color: activeView === tab.key ? css.textPrimary : css.textTertiary,
                    boxShadow:
                      activeView === tab.key ? "0 1px 3px rgba(0,0,0,0.3)" : "none",
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <Button variant="ghost" size="sm" onClick={loadData} disabled={loading}>
              {loading ? "Loading..." : "Refresh"}
            </Button>
          </div>

          {/* Meeting Cards */}
          {meetings.length === 0 ? (
            <EmptyState
              title={activeView === "upcoming" ? "No Upcoming Meetings" : "No Past Meetings"}
              description={
                activeView === "upcoming"
                  ? "You have no upcoming meetings scheduled."
                  : "No past meetings found in the last 30 days."
              }
            />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {meetings.map((meeting) => (
                <MeetingCard
                  key={meeting.uri}
                  meeting={meeting}
                  isPast={activeView === "past"}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

from ..models import Meeting


def _fmt_time(seconds: float) -> str:
    total = max(0, int(seconds))
    m, s = divmod(total, 60)
    h, m = divmod(m, 60)
    if h > 0:
        return f"{h:02d}:{m:02d}:{s:02d}"
    return f"{m:02d}:{s:02d}"


def export_meeting_markdown(meeting: Meeting) -> str:
    lines = [
        f"# {meeting.title}",
        "",
        f"- **Date:** {meeting.meeting_date.strftime('%Y-%m-%d %H:%M UTC')}",
        f"- **Duration:** {_fmt_time(meeting.duration_seconds)}",
        f"- **Platform:** {meeting.platform.replace('_', ' ').title()}",
        f"- **Participants:** {', '.join(p.name for p in meeting.participants) or meeting.host_name}",
        "",
        "## AI Summary",
        meeting.summary_overview or "No summary available.",
        "",
    ]

    if meeting.summary_bullets:
        lines.append("### Key Takeaways")
        for b in meeting.summary_bullets:
            lines.append(f"- {b}")
        lines.append("")

    if meeting.action_items:
        lines.append("## Action Items")
        for item in meeting.action_items:
            mark = "x" if item.is_completed else " "
            due = f" (Due: {item.due_date})" if item.due_date else ""
            lines.append(f"- [{mark}] **{item.assignee}**: {item.text}{due}")
        lines.append("")

    if meeting.chapters:
        lines.append("## Outline / Chapters")
        for ch in meeting.chapters:
            lines.append(f"- **[{_fmt_time(ch.start_time)}] {ch.title}**: {ch.summary}")
        lines.append("")

    lines.append("## Full Transcript")
    lines.append("")
    for seg in meeting.segments:
        lines.append(f"**[{_fmt_time(seg.start_time)}] {seg.speaker_name}:** {seg.text}")
        lines.append("")

    return "\n".join(lines)


def export_meeting_text(meeting: Meeting) -> str:
    lines = [
        meeting.title.upper(),
        "=" * len(meeting.title),
        f"Date: {meeting.meeting_date.strftime('%Y-%m-%d %H:%M UTC')}",
        f"Duration: {_fmt_time(meeting.duration_seconds)}",
        f"Participants: {', '.join(p.name for p in meeting.participants) or meeting.host_name}",
        "",
        "SUMMARY",
        "-------",
        meeting.summary_overview or "No summary available.",
        "",
    ]

    if meeting.action_items:
        lines.append("ACTION ITEMS")
        lines.append("------------")
        for item in meeting.action_items:
            status = "[DONE]" if item.is_completed else "[OPEN]"
            lines.append(f"{status} {item.assignee}: {item.text}")
        lines.append("")

    lines.append("TRANSCRIPT")
    lines.append("----------")
    for seg in meeting.segments:
        lines.append(f"[{_fmt_time(seg.start_time)}] {seg.speaker_name}: {seg.text}")

    return "\n".join(lines)

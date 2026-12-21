package io.github.aldepe.portfolio.domain.resume;

import java.util.Objects;
import java.util.Optional;

/**
 * A period of time with a start and an optional end.
 * No end means it is still going on.
 */
public record DateRange(ResumeDate start, ResumeDate end) {

    public DateRange {
        Objects.requireNonNull(start, "start is required");
        if (end != null && end.compareTo(start) < 0) {
            throw new IllegalArgumentException("End " + end + " is before start " + start);
        }
    }

    public static DateRange since(ResumeDate start) {
        return new DateRange(start, null);
    }

    public Optional<ResumeDate> endDate() {
        return Optional.ofNullable(end);
    }

    public boolean isOngoing() {
        return end == null;
    }
}

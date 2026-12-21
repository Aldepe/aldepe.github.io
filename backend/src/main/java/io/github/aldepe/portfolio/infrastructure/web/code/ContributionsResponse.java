package io.github.aldepe.portfolio.infrastructure.web.code;

import io.github.aldepe.portfolio.domain.code.ContributionCalendar;
import io.github.aldepe.portfolio.domain.code.ContributionDay;
import io.github.aldepe.portfolio.domain.code.Streak;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.List;

/**
 * The calendar plus the numbers worked out from it. Fields are null when there is
 * no activity to base them on.
 */
public record ContributionsResponse(
        int total,
        DayResponse bestDay,
        StreakResponse longestStreak,
        DayOfWeek favoriteWeekday,
        List<DayResponse> days) {

    public record DayResponse(LocalDate date, int count) {

        static DayResponse from(ContributionDay day) {
            return new DayResponse(day.date(), day.count());
        }
    }

    public record StreakResponse(LocalDate start, LocalDate end, int days) {

        static StreakResponse from(Streak streak) {
            return new StreakResponse(streak.start(), streak.end(), streak.days());
        }
    }

    static ContributionsResponse from(ContributionCalendar calendar) {
        return new ContributionsResponse(
                calendar.total(),
                calendar.bestDay().map(DayResponse::from).orElse(null),
                calendar.longestStreak().map(StreakResponse::from).orElse(null),
                calendar.favoriteWeekday().orElse(null),
                calendar.days().stream().map(DayResponse::from).toList());
    }
}

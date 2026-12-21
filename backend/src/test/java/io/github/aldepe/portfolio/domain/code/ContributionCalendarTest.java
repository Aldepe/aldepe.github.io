package io.github.aldepe.portfolio.domain.code;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;

class ContributionCalendarTest {

    // 2026-12-07 is a Monday.
    private static final LocalDate MONDAY = LocalDate.of(2026, 12, 7);

    @Test
    void addsUpTheTotal() {
        assertThat(calendar(1, 0, 3, 2).total()).isEqualTo(6);
    }

    @Test
    void findsTheBestDayPreferringTheMostRecentOnTies() {
        assertThat(calendar(5, 0, 5, 1).bestDay()).contains(new ContributionDay(MONDAY.plusDays(2), 5));
    }

    @Test
    void findsTheLongestStreak() {
        ContributionCalendar calendar = calendar(1, 1, 0, 2, 3, 4, 0, 1);

        assertThat(calendar.longestStreak())
                .contains(new Streak(MONDAY.plusDays(3), MONDAY.plusDays(5), 3));
    }

    @Test
    void aStreakCanEndOnTheLastDay() {
        assertThat(calendar(0, 1, 1).longestStreak()).contains(new Streak(MONDAY.plusDays(1), MONDAY.plusDays(2), 2));
    }

    @Test
    void missingDaysBreakAStreak() {
        ContributionCalendar calendar = new ContributionCalendar(List.of(
                new ContributionDay(MONDAY, 1),
                new ContributionDay(MONDAY.plusDays(2), 1)));

        assertThat(calendar.longestStreak()).map(Streak::days).contains(1);
    }

    @Test
    void picksTheFavoriteWeekday() {
        // Two weeks: Wednesdays add up to 6, Mondays to 4.
        ContributionCalendar calendar = calendar(2, 0, 3, 0, 0, 0, 0, 2, 0, 3);

        assertThat(calendar.favoriteWeekday()).contains(DayOfWeek.WEDNESDAY);
    }

    @Test
    void anEmptyCalendarHasNoHighlights() {
        ContributionCalendar calendar = calendar(0, 0, 0);

        assertThat(calendar.bestDay()).isEmpty();
        assertThat(calendar.longestStreak()).isEmpty();
        assertThat(calendar.favoriteWeekday()).isEmpty();
    }

    private static ContributionCalendar calendar(int... counts) {
        List<ContributionDay> days = new ArrayList<>();
        for (int i = 0; i < counts.length; i++) {
            days.add(new ContributionDay(MONDAY.plusDays(i), counts[i]));
        }
        return new ContributionCalendar(days);
    }
}

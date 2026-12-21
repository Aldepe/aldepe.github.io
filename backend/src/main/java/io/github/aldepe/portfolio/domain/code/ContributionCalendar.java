package io.github.aldepe.portfolio.domain.code;

import java.time.DayOfWeek;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Contributions per day over a period, plus a few numbers worked out from them.
 */
public record ContributionCalendar(List<ContributionDay> days) {

    public ContributionCalendar {
        days = days == null ? List.of()
                : days.stream().sorted(Comparator.comparing(ContributionDay::date)).toList();
    }

    public int total() {
        return days.stream().mapToInt(ContributionDay::count).sum();
    }

    /**
     * The day with most contributions. If several tie, the most recent one.
     */
    public Optional<ContributionDay> bestDay() {
        return days.stream()
                .filter(ContributionDay::isActive)
                .max(Comparator.comparingInt(ContributionDay::count).thenComparing(ContributionDay::date));
    }

    /**
     * The longest run of active days. If several have the same length, the most recent one.
     */
    public Optional<Streak> longestStreak() {
        Streak best = null;
        ContributionDay runStart = null;
        ContributionDay previous = null;
        for (ContributionDay day : days) {
            boolean continuesRun = runStart != null && previous.date().plusDays(1).equals(day.date());
            if (!day.isActive()) {
                runStart = null;
            } else if (!continuesRun) {
                runStart = day;
            }
            if (runStart != null) {
                Streak current = new Streak(runStart.date(), day.date(),
                        (int) (day.date().toEpochDay() - runStart.date().toEpochDay()) + 1);
                if (best == null || current.days() >= best.days()) {
                    best = current;
                }
            }
            previous = day;
        }
        return Optional.ofNullable(best);
    }

    /**
     * The day of the week with most contributions in total. Ties go to the earlier day.
     */
    public Optional<DayOfWeek> favoriteWeekday() {
        Map<DayOfWeek, Integer> totals = new EnumMap<>(DayOfWeek.class);
        days.forEach(day -> totals.merge(day.date().getDayOfWeek(), day.count(), Integer::sum));
        return totals.entrySet().stream()
                .filter(entry -> entry.getValue() > 0)
                .max(Map.Entry.<DayOfWeek, Integer>comparingByValue()
                        .thenComparing(Map.Entry.comparingByKey(Comparator.reverseOrder())))
                .map(Map.Entry::getKey);
    }
}

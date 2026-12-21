package io.github.aldepe.portfolio.domain.resume;

import java.util.Comparator;

/**
 * A date as it appears in a CV: just a year, or a year and a month.
 * A year alone is treated as January when comparing dates.
 */
public record ResumeDate(int year, Integer month) implements Comparable<ResumeDate> {

    private static final Comparator<ResumeDate> ORDER = Comparator
            .comparingInt(ResumeDate::year)
            .thenComparingInt(date -> date.month() == null ? 1 : date.month());

    public ResumeDate {
        if (year < 1900 || year > 2999) {
            throw new IllegalArgumentException("Year out of range: " + year);
        }
        if (month != null && (month < 1 || month > 12)) {
            throw new IllegalArgumentException("Month out of range: " + month);
        }
    }

    public static ResumeDate ofYear(int year) {
        return new ResumeDate(year, null);
    }

    public static ResumeDate of(int year, int month) {
        return new ResumeDate(year, month);
    }

    public boolean hasMonth() {
        return month != null;
    }

    @Override
    public int compareTo(ResumeDate other) {
        return ORDER.compare(this, other);
    }
}

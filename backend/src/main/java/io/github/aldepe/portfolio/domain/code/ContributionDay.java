package io.github.aldepe.portfolio.domain.code;

import java.time.LocalDate;
import java.util.Objects;

public record ContributionDay(LocalDate date, int count) {

    public ContributionDay {
        Objects.requireNonNull(date, "date is required");
        if (count < 0) {
            throw new IllegalArgumentException("Contribution count cannot be negative: " + count);
        }
    }

    public boolean isActive() {
        return count > 0;
    }
}

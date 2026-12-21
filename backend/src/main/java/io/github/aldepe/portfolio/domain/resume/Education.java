package io.github.aldepe.portfolio.domain.resume;

import java.util.Objects;

public record Education(String institution, String area, String studyType, DateRange period) {

    public Education {
        Objects.requireNonNull(institution, "institution is required");
        Objects.requireNonNull(period, "period is required");
    }
}

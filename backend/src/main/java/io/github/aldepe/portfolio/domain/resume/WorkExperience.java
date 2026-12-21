package io.github.aldepe.portfolio.domain.resume;

import java.util.List;
import java.util.Objects;

/**
 * A job. The context is the client or project the work was done for, if any.
 */
public record WorkExperience(
        String company,
        String position,
        String context,
        DateRange period,
        List<String> highlights) {

    public WorkExperience {
        Objects.requireNonNull(company, "company is required");
        Objects.requireNonNull(position, "position is required");
        Objects.requireNonNull(period, "period is required");
        highlights = highlights == null ? List.of() : List.copyOf(highlights);
    }
}

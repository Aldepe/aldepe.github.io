package io.github.aldepe.portfolio.domain.code;

import java.time.LocalDate;

/**
 * Days in a row with at least one contribution.
 */
public record Streak(LocalDate start, LocalDate end, int days) {
}

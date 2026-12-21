package io.github.aldepe.portfolio.domain.resume;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class DateRangeTest {

    @Test
    void rangeWithoutEndIsOngoing() {
        DateRange range = DateRange.since(ResumeDate.of(2026, 6));

        assertThat(range.isOngoing()).isTrue();
        assertThat(range.endDate()).isEmpty();
    }

    @Test
    void rejectsEndBeforeStart() {
        assertThatThrownBy(() -> new DateRange(ResumeDate.ofYear(2024), ResumeDate.ofYear(2023)))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void acceptsSameStartAndEnd() {
        DateRange range = new DateRange(ResumeDate.ofYear(2024), ResumeDate.ofYear(2024));

        assertThat(range.isOngoing()).isFalse();
    }
}

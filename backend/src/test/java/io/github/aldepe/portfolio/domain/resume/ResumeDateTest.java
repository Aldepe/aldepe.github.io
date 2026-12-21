package io.github.aldepe.portfolio.domain.resume;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class ResumeDateTest {

    @Test
    void ordersByYearAndThenByMonth() {
        assertThat(ResumeDate.of(2023, 5)).isLessThan(ResumeDate.of(2023, 6));
        assertThat(ResumeDate.of(2022, 12)).isLessThan(ResumeDate.ofYear(2023));
    }

    @Test
    void treatsYearAloneAsJanuary() {
        assertThat(ResumeDate.ofYear(2023)).isEqualByComparingTo(ResumeDate.of(2023, 1));
    }

    @Test
    void rejectsInvalidMonth() {
        assertThatThrownBy(() -> ResumeDate.of(2023, 13))
                .isInstanceOf(IllegalArgumentException.class);
    }
}

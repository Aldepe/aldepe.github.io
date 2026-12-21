package io.github.aldepe.portfolio.domain.code;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Map;
import org.junit.jupiter.api.Test;

class LanguageBreakdownTest {

    @Test
    void addsUpBytesFromSeveralRepositories() {
        LanguageBreakdown breakdown = new LanguageBreakdown()
                .add(Map.of("Java", 600L, "HTML", 100L))
                .add(Map.of("Java", 200L, "Python", 100L));

        assertThat(breakdown.shares(0)).containsExactly(
                new LanguageShare("Java", 800, 80.0),
                new LanguageShare("HTML", 100, 10.0),
                new LanguageShare("Python", 100, 10.0));
    }

    @Test
    void groupsSmallLanguagesAsOther() {
        LanguageBreakdown breakdown = new LanguageBreakdown()
                .add(Map.of("Java", 970L, "Shell", 20L, "Dockerfile", 10L));

        assertThat(breakdown.shares(5)).containsExactly(
                new LanguageShare("Java", 970, 97.0),
                new LanguageShare(LanguageBreakdown.OTHER, 30, 3.0));
    }

    @Test
    void emptyBreakdownHasNoShares() {
        assertThat(new LanguageBreakdown().shares(1)).isEmpty();
    }
}

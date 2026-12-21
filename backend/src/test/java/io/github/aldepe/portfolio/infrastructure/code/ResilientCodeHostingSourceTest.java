package io.github.aldepe.portfolio.infrastructure.code;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import io.github.aldepe.portfolio.application.code.port.CodeHostingSource;
import io.github.aldepe.portfolio.application.code.port.CodeHostingUnavailableException;
import io.github.aldepe.portfolio.domain.code.CodeCommit;
import io.github.aldepe.portfolio.domain.code.CodeRepository;
import io.github.aldepe.portfolio.domain.code.ContributionCalendar;
import io.github.resilience4j.circuitbreaker.CallNotPermittedException;
import io.github.resilience4j.circuitbreaker.CircuitBreaker;
import io.github.resilience4j.circuitbreaker.CircuitBreakerConfig;
import io.github.resilience4j.retry.Retry;
import io.github.resilience4j.retry.RetryConfig;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;

class ResilientCodeHostingSourceTest {

    private final FlakySource source = new FlakySource();

    private final CircuitBreaker circuitBreaker = CircuitBreaker.of("test", CircuitBreakerConfig.custom()
            .slidingWindowSize(4)
            .minimumNumberOfCalls(4)
            .failureRateThreshold(50)
            .waitDurationInOpenState(Duration.ofMinutes(1))
            .build());

    private final Retry retry = Retry.of("test", RetryConfig.custom()
            .maxAttempts(3)
            .waitDuration(Duration.ofMillis(1))
            .build());

    private final ResilientCodeHostingSource resilient = new ResilientCodeHostingSource(source, circuitBreaker, retry);

    @Test
    void retriesAShortFailure() {
        source.failuresLeft = 2;

        assertThat(resilient.publicRepositories()).isEmpty();
        assertThat(source.calls.get()).isEqualTo(3);
    }

    @Test
    void reportsAFailureAsUnavailable() {
        source.failuresLeft = 10;

        assertThatThrownBy(resilient::publicRepositories)
                .isInstanceOf(CodeHostingUnavailableException.class)
                .hasRootCauseMessage("GitHub is down");
    }

    @Test
    void stopsCallingWhenTheSourceKeepsFailing() {
        source.failuresLeft = 100;

        for (int i = 0; i < 2; i++) {
            assertThatThrownBy(resilient::publicRepositories).isInstanceOf(CodeHostingUnavailableException.class);
        }
        int callsWhenOpened = source.calls.get();

        assertThatThrownBy(resilient::publicRepositories).hasCauseInstanceOf(CallNotPermittedException.class);
        assertThat(circuitBreaker.getState()).isEqualTo(CircuitBreaker.State.OPEN);
        assertThat(source.calls.get()).isEqualTo(callsWhenOpened);
    }

    private static class FlakySource implements CodeHostingSource {

        final AtomicInteger calls = new AtomicInteger();
        int failuresLeft;

        @Override
        public List<CodeRepository> publicRepositories() {
            calls.incrementAndGet();
            if (failuresLeft > 0) {
                failuresLeft--;
                throw new IllegalStateException("GitHub is down");
            }
            return List.of();
        }

        @Override
        public Map<String, Long> languagesOf(String repositoryName) {
            return Map.of();
        }

        @Override
        public List<CodeCommit> recentCommits(int limit) {
            return List.of();
        }

        @Override
        public Optional<ContributionCalendar> contributionCalendar() {
            return Optional.empty();
        }
    }
}

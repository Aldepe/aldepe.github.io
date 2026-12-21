package io.github.aldepe.portfolio.infrastructure.code;

import io.github.aldepe.portfolio.application.code.port.CodeHostingSource;
import io.github.aldepe.portfolio.application.code.port.CodeHostingUnavailableException;
import io.github.aldepe.portfolio.domain.code.CodeCommit;
import io.github.aldepe.portfolio.domain.code.CodeRepository;
import io.github.aldepe.portfolio.domain.code.ContributionCalendar;
import io.github.resilience4j.circuitbreaker.CallNotPermittedException;
import io.github.resilience4j.circuitbreaker.CircuitBreaker;
import io.github.resilience4j.retry.Retry;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.function.Supplier;

/**
 * Decorator that retries short failures and stops calling the source for a while
 * when it keeps failing (circuit breaker). Any failure ends up as a
 * CodeHostingUnavailableException, so callers only deal with one error.
 */
public class ResilientCodeHostingSource implements CodeHostingSource {

    private final CodeHostingSource delegate;
    private final CircuitBreaker circuitBreaker;
    private final Retry retry;

    public ResilientCodeHostingSource(CodeHostingSource delegate, CircuitBreaker circuitBreaker, Retry retry) {
        this.delegate = Objects.requireNonNull(delegate);
        this.circuitBreaker = Objects.requireNonNull(circuitBreaker);
        this.retry = Objects.requireNonNull(retry);
    }

    @Override
    public List<CodeRepository> publicRepositories() {
        return call(delegate::publicRepositories, "repositories");
    }

    @Override
    public Map<String, Long> languagesOf(String repositoryName) {
        return call(() -> delegate.languagesOf(repositoryName), "languages of " + repositoryName);
    }

    @Override
    public List<CodeCommit> recentCommits(int limit) {
        return call(() -> delegate.recentCommits(limit), "recent commits");
    }

    @Override
    public Optional<ContributionCalendar> contributionCalendar() {
        return call(delegate::contributionCalendar, "contribution calendar");
    }

    private <T> T call(Supplier<T> action, String what) {
        // Retry goes outside the circuit breaker, so every attempt counts as a call.
        Supplier<T> protectedAction =
                Retry.decorateSupplier(retry, CircuitBreaker.decorateSupplier(circuitBreaker, action));
        try {
            return protectedAction.get();
        } catch (CallNotPermittedException e) {
            throw new CodeHostingUnavailableException("Not calling the code host for " + what
                    + " because it failed too many times recently", e);
        } catch (CodeHostingUnavailableException e) {
            throw e;
        } catch (RuntimeException e) {
            throw new CodeHostingUnavailableException("Could not read " + what + " from the code host", e);
        }
    }
}

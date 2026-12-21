package io.github.aldepe.portfolio.infrastructure.code;

import io.github.aldepe.portfolio.application.code.port.CodeHostingSource;
import io.github.aldepe.portfolio.application.code.port.CodeHostingUnavailableException;
import io.github.aldepe.portfolio.domain.code.CodeCommit;
import io.github.aldepe.portfolio.domain.code.CodeRepository;
import io.github.aldepe.portfolio.domain.code.ContributionCalendar;
import java.time.Clock;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.function.Supplier;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Decorator that saves every good answer and serves the saved copy when the
 * source is not available. Only fails if there was never a good answer.
 */
public class LastGoodCopyCodeHostingSource implements CodeHostingSource {

    private static final Logger log = LoggerFactory.getLogger(LastGoodCopyCodeHostingSource.class);

    private final CodeHostingSource delegate;
    private final CodeSnapshotStore store;
    private final Clock clock;
    private volatile CodeSnapshot snapshot;

    public LastGoodCopyCodeHostingSource(CodeHostingSource delegate, CodeSnapshotStore store, Clock clock) {
        this.delegate = Objects.requireNonNull(delegate);
        this.store = Objects.requireNonNull(store);
        this.clock = Objects.requireNonNull(clock);
        this.snapshot = store.load().orElse(CodeSnapshot.empty());
    }

    @Override
    public List<CodeRepository> publicRepositories() {
        try {
            List<CodeRepository> fresh = delegate.publicRepositories();
            update(snapshot.withRepositories(fresh, clock.instant()));
            return fresh;
        } catch (CodeHostingUnavailableException e) {
            return saved("repositories", e, () -> snapshot.hasData() ? snapshot.repositories() : null);
        }
    }

    @Override
    public Map<String, Long> languagesOf(String repositoryName) {
        try {
            Map<String, Long> fresh = delegate.languagesOf(repositoryName);
            update(snapshot.withLanguages(repositoryName, fresh, clock.instant()));
            return fresh;
        } catch (CodeHostingUnavailableException e) {
            return saved("languages of " + repositoryName, e, () -> snapshot.languages().get(repositoryName));
        }
    }

    @Override
    public List<CodeCommit> recentCommits(int limit) {
        try {
            List<CodeCommit> fresh = delegate.recentCommits(limit);
            update(snapshot.withCommits(fresh, clock.instant()));
            return fresh;
        } catch (CodeHostingUnavailableException e) {
            return saved("recent commits", e, () -> snapshot.hasData()
                    ? snapshot.commits().stream().limit(limit).toList() : null);
        }
    }

    @Override
    public Optional<ContributionCalendar> contributionCalendar() {
        try {
            Optional<ContributionCalendar> fresh = delegate.contributionCalendar();
            // An empty answer is valid (no token), so only real data replaces the copy.
            fresh.ifPresent(calendar -> update(snapshot.withCalendar(calendar, clock.instant())));
            return fresh;
        } catch (CodeHostingUnavailableException e) {
            return Optional.of(saved("contribution calendar", e, snapshot::calendar));
        }
    }

    private <T> T saved(String what, CodeHostingUnavailableException error, Supplier<T> copy) {
        T value = copy.get();
        if (value == null) {
            throw error;
        }
        log.warn("Using saved {} from {} because: {}", what, snapshot.updatedAt(), error.getMessage());
        return value;
    }

    private synchronized void update(CodeSnapshot updated) {
        snapshot = updated;
        store.save(updated);
    }
}

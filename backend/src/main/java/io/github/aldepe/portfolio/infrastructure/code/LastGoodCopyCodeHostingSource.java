package io.github.aldepe.portfolio.infrastructure.code;

import io.github.aldepe.portfolio.application.code.port.CodeHostingSource;
import io.github.aldepe.portfolio.application.code.port.CodeHostingUnavailableException;
import io.github.aldepe.portfolio.domain.code.CodeRepository;
import java.time.Clock;
import java.util.List;
import java.util.Map;
import java.util.Objects;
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
            if (snapshot.updatedAt() == null) {
                throw e;
            }
            log.warn("Using saved repositories from {} because: {}", snapshot.updatedAt(), e.getMessage());
            return snapshot.repositories();
        }
    }

    @Override
    public Map<String, Long> languagesOf(String repositoryName) {
        try {
            Map<String, Long> fresh = delegate.languagesOf(repositoryName);
            update(snapshot.withLanguages(repositoryName, fresh, clock.instant()));
            return fresh;
        } catch (CodeHostingUnavailableException e) {
            Map<String, Long> saved = snapshot.languages().get(repositoryName);
            if (saved == null) {
                throw e;
            }
            log.warn("Using saved languages of {} because: {}", repositoryName, e.getMessage());
            return saved;
        }
    }

    private synchronized void update(CodeSnapshot updated) {
        snapshot = updated;
        store.save(updated);
    }
}

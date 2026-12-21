package io.github.aldepe.portfolio.infrastructure.code;

import io.github.aldepe.portfolio.application.code.port.CodeHostingSource;
import io.github.aldepe.portfolio.domain.code.CodeCommit;
import io.github.aldepe.portfolio.domain.code.CodeRepository;
import io.github.aldepe.portfolio.domain.code.ContributionCalendar;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.concurrent.Callable;
import org.springframework.cache.Cache;

/**
 * Decorator that keeps answers of another source in a cache for a while.
 * Errors are not cached, so the next call tries again.
 */
public class CachingCodeHostingSource implements CodeHostingSource {

    private static final String REPOSITORIES_KEY = "all";
    private static final String CALENDAR_KEY = "calendar";

    private final CodeHostingSource delegate;
    private final Cache repositories;
    private final Cache languages;
    private final Cache activity;

    public CachingCodeHostingSource(CodeHostingSource delegate, Cache repositories, Cache languages, Cache activity) {
        this.delegate = Objects.requireNonNull(delegate);
        this.repositories = Objects.requireNonNull(repositories);
        this.languages = Objects.requireNonNull(languages);
        this.activity = Objects.requireNonNull(activity);
    }

    @Override
    public List<CodeRepository> publicRepositories() {
        return fromCache(repositories, REPOSITORIES_KEY, delegate::publicRepositories);
    }

    @Override
    public Map<String, Long> languagesOf(String repositoryName) {
        return fromCache(languages, repositoryName, () -> delegate.languagesOf(repositoryName));
    }

    @Override
    public List<CodeCommit> recentCommits(int limit) {
        return fromCache(activity, "commits-" + limit, () -> delegate.recentCommits(limit));
    }

    @Override
    public Optional<ContributionCalendar> contributionCalendar() {
        return fromCache(activity, CALENDAR_KEY, delegate::contributionCalendar);
    }

    private static <T> T fromCache(Cache cache, String key, Callable<T> loader) {
        try {
            return cache.get(key, loader);
        } catch (Cache.ValueRetrievalException e) {
            // The cache wraps errors. Callers should see the original one.
            if (e.getCause() instanceof RuntimeException cause) {
                throw cause;
            }
            throw e;
        }
    }
}

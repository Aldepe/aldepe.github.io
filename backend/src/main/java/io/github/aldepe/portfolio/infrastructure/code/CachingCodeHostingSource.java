package io.github.aldepe.portfolio.infrastructure.code;

import io.github.aldepe.portfolio.application.code.port.CodeHostingSource;
import io.github.aldepe.portfolio.domain.code.CodeRepository;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.concurrent.Callable;
import org.springframework.cache.Cache;

/**
 * Decorator that keeps answers of another source in a cache for a while.
 * Errors are not cached, so the next call tries again.
 */
public class CachingCodeHostingSource implements CodeHostingSource {

    private static final String REPOSITORIES_KEY = "all";

    private final CodeHostingSource delegate;
    private final Cache repositories;
    private final Cache languages;

    public CachingCodeHostingSource(CodeHostingSource delegate, Cache repositories, Cache languages) {
        this.delegate = Objects.requireNonNull(delegate);
        this.repositories = Objects.requireNonNull(repositories);
        this.languages = Objects.requireNonNull(languages);
    }

    @Override
    public List<CodeRepository> publicRepositories() {
        return fromCache(repositories, REPOSITORIES_KEY, delegate::publicRepositories);
    }

    @Override
    public Map<String, Long> languagesOf(String repositoryName) {
        return fromCache(languages, repositoryName, () -> delegate.languagesOf(repositoryName));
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

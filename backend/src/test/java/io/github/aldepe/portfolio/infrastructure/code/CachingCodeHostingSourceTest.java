package io.github.aldepe.portfolio.infrastructure.code;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import io.github.aldepe.portfolio.application.code.port.CodeHostingSource;
import io.github.aldepe.portfolio.domain.code.CodeCommit;
import io.github.aldepe.portfolio.domain.code.CodeRepository;
import io.github.aldepe.portfolio.domain.code.ContributionCalendar;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;
import org.springframework.cache.concurrent.ConcurrentMapCache;

class CachingCodeHostingSourceTest {

    private final CountingSource source = new CountingSource();
    private final CachingCodeHostingSource cached = new CachingCodeHostingSource(
            source, new ConcurrentMapCache("repos"), new ConcurrentMapCache("languages"),
            new ConcurrentMapCache("activity"));

    @Test
    void callsTheRealSourceOnlyOnce() {
        cached.publicRepositories();
        cached.publicRepositories();
        cached.languagesOf("demo");
        cached.languagesOf("demo");

        assertThat(source.calls.get()).isEqualTo(2);
    }

    @Test
    void doesNotCacheErrors() {
        source.failNext = true;

        assertThatThrownBy(cached::publicRepositories).isInstanceOf(IllegalStateException.class);
        assertThat(cached.publicRepositories()).isEmpty();
        assertThat(source.calls.get()).isEqualTo(2);
    }

    private static class CountingSource implements CodeHostingSource {

        final AtomicInteger calls = new AtomicInteger();
        boolean failNext;

        @Override
        public List<CodeRepository> publicRepositories() {
            calls.incrementAndGet();
            if (failNext) {
                failNext = false;
                throw new IllegalStateException("GitHub is down");
            }
            return List.of();
        }

        @Override
        public Map<String, Long> languagesOf(String repositoryName) {
            calls.incrementAndGet();
            return Map.of("Java", 1L);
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

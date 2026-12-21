package io.github.aldepe.portfolio.infrastructure.config;

import io.github.aldepe.portfolio.application.code.GetFeaturedRepositoriesService;
import io.github.aldepe.portfolio.application.code.GetFeaturedRepositoriesUseCase;
import io.github.aldepe.portfolio.application.code.GetLanguageBreakdownService;
import io.github.aldepe.portfolio.application.code.GetContributionCalendarService;
import io.github.aldepe.portfolio.application.code.GetContributionCalendarUseCase;
import io.github.aldepe.portfolio.application.code.GetLanguageBreakdownUseCase;
import io.github.aldepe.portfolio.application.code.GetRecentCommitsService;
import io.github.aldepe.portfolio.application.code.GetRecentCommitsUseCase;
import io.github.aldepe.portfolio.application.code.port.CodeHostingSource;
import io.github.aldepe.portfolio.infrastructure.github.GitHubApi;
import io.github.aldepe.portfolio.infrastructure.code.CachingCodeHostingSource;
import io.github.aldepe.portfolio.infrastructure.code.JsonFileCodeSnapshotStore;
import io.github.aldepe.portfolio.infrastructure.code.JsonFileRepositoryDescriptions;
import io.github.aldepe.portfolio.infrastructure.code.LastGoodCopyCodeHostingSource;
import io.github.aldepe.portfolio.infrastructure.code.ResilientCodeHostingSource;
import io.github.aldepe.portfolio.infrastructure.github.ETagCacheInterceptor;
import io.github.aldepe.portfolio.infrastructure.github.GitHubCodeHostingSource;
import io.github.resilience4j.circuitbreaker.CircuitBreakerRegistry;
import io.github.resilience4j.retry.RetryRegistry;
import java.time.Clock;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.support.RestClientAdapter;
import org.springframework.web.service.invoker.HttpServiceProxyFactory;
import tools.jackson.databind.ObjectMapper;

@Configuration
@EnableCaching
@EnableConfigurationProperties(GitHubProperties.class)
class GitHubConfiguration {

    static final String REPOSITORIES_CACHE = "github-repositories";
    static final String LANGUAGES_CACHE = "github-languages";
    static final String ACTIVITY_CACHE = "github-activity";
    static final String RESILIENCE_NAME = "github";

    @Bean
    GitHubApi gitHubApi(RestClient.Builder builder, GitHubProperties properties) {
        RestClient.Builder client = builder.clone()
                .baseUrl(properties.baseUrl().toString())
                .defaultHeader("X-GitHub-Api-Version", "2022-11-28")
                .requestInterceptor(new ETagCacheInterceptor());
        if (properties.hasToken()) {
            client.defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + properties.token());
        }
        return HttpServiceProxyFactory.builderFor(RestClientAdapter.create(client.build()))
                .build()
                .createClient(GitHubApi.class);
    }

    /**
     * The GitHub adapter wrapped in decorators. Each one adds a single concern:
     * last good copy, then cache, then retries and circuit breaker, then the real calls.
     */
    @Bean
    CodeHostingSource codeHostingSource(GitHubApi api, GitHubProperties properties, CacheManager caches,
            CircuitBreakerRegistry circuitBreakers, RetryRegistry retries, ObjectMapper objectMapper) {
        CodeHostingSource gitHub = new GitHubCodeHostingSource(api, properties.username(), properties.hasToken());
        CodeHostingSource resilient = new ResilientCodeHostingSource(gitHub,
                circuitBreakers.circuitBreaker(RESILIENCE_NAME), retries.retry(RESILIENCE_NAME));
        CodeHostingSource cached = new CachingCodeHostingSource(resilient,
                caches.getCache(REPOSITORIES_CACHE), caches.getCache(LANGUAGES_CACHE), caches.getCache(ACTIVITY_CACHE));
        return new LastGoodCopyCodeHostingSource(cached,
                new JsonFileCodeSnapshotStore(properties.snapshotFile(), objectMapper), Clock.systemUTC());
    }

    @Bean
    GetFeaturedRepositoriesUseCase getFeaturedRepositoriesUseCase(CodeHostingSource source,
            GitHubProperties properties, ObjectMapper objectMapper) {
        var descriptions = new JsonFileRepositoryDescriptions(properties.descriptionsFile(), objectMapper);
        return new GetFeaturedRepositoriesService(source, descriptions, properties.featured(), properties.recentLimit());
    }

    @Bean
    GetLanguageBreakdownUseCase getLanguageBreakdownUseCase(CodeHostingSource source,
            GitHubProperties properties) {
        return new GetLanguageBreakdownService(source, properties.languageMinimumPercent());
    }

    @Bean
    GetRecentCommitsUseCase getRecentCommitsUseCase(CodeHostingSource source, GitHubProperties properties) {
        return new GetRecentCommitsService(source, properties.recentCommitsLimit());
    }

    @Bean
    GetContributionCalendarUseCase getContributionCalendarUseCase(CodeHostingSource source) {
        return new GetContributionCalendarService(source);
    }
}

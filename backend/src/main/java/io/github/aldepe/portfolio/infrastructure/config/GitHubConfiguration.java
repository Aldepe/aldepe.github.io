package io.github.aldepe.portfolio.infrastructure.config;

import io.github.aldepe.portfolio.application.code.GetFeaturedRepositoriesService;
import io.github.aldepe.portfolio.application.code.GetFeaturedRepositoriesUseCase;
import io.github.aldepe.portfolio.application.code.GetLanguageBreakdownService;
import io.github.aldepe.portfolio.application.code.GetLanguageBreakdownUseCase;
import io.github.aldepe.portfolio.application.code.port.CodeHostingSource;
import io.github.aldepe.portfolio.infrastructure.github.GitHubApi;
import io.github.aldepe.portfolio.infrastructure.code.CachingCodeHostingSource;
import io.github.aldepe.portfolio.infrastructure.github.ETagCacheInterceptor;
import io.github.aldepe.portfolio.infrastructure.github.GitHubCodeHostingSource;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.support.RestClientAdapter;
import org.springframework.web.service.invoker.HttpServiceProxyFactory;

@Configuration
@EnableCaching
@EnableConfigurationProperties(GitHubProperties.class)
class GitHubConfiguration {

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

    static final String REPOSITORIES_CACHE = "github-repositories";
    static final String LANGUAGES_CACHE = "github-languages";

    /**
     * The GitHub adapter wrapped in decorators. Each one adds a single concern.
     */
    @Bean
    CodeHostingSource codeHostingSource(GitHubApi api, GitHubProperties properties, CacheManager caches) {
        CodeHostingSource gitHub = new GitHubCodeHostingSource(api, properties.username());
        return new CachingCodeHostingSource(gitHub,
                caches.getCache(REPOSITORIES_CACHE), caches.getCache(LANGUAGES_CACHE));
    }

    @Bean
    GetFeaturedRepositoriesUseCase getFeaturedRepositoriesUseCase(CodeHostingSource source,
            GitHubProperties properties) {
        return new GetFeaturedRepositoriesService(source, properties.featured(), properties.recentLimit());
    }

    @Bean
    GetLanguageBreakdownUseCase getLanguageBreakdownUseCase(CodeHostingSource source,
            GitHubProperties properties) {
        return new GetLanguageBreakdownService(source, properties.languageMinimumPercent());
    }
}

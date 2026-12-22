package io.github.aldepe.portfolio.infrastructure.config;

import io.github.aldepe.portfolio.application.post.GetRecentPostsService;
import io.github.aldepe.portfolio.application.post.GetRecentPostsUseCase;
import io.github.aldepe.portfolio.application.post.ImportPostsService;
import io.github.aldepe.portfolio.application.post.ImportPostsUseCase;
import io.github.aldepe.portfolio.application.post.port.PostArchive;
import io.github.aldepe.portfolio.infrastructure.linkedin.LinkedInApi;
import io.github.aldepe.portfolio.infrastructure.linkedin.LinkedInSharesCsvArchive;
import io.github.aldepe.portfolio.infrastructure.linkedin.LinkedInSnapshotArchive;
import io.github.aldepe.portfolio.infrastructure.post.JsonFilePostStore;
import java.time.Clock;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.support.RestClientAdapter;
import org.springframework.web.service.invoker.HttpServiceProxyFactory;
import tools.jackson.databind.ObjectMapper;

@Configuration
@EnableConfigurationProperties(PostProperties.class)
class PostConfiguration {

    @Bean
    JsonFilePostStore postStore(PostProperties properties, ObjectMapper objectMapper) {
        return new JsonFilePostStore(properties.publishedFile(), objectMapper, Clock.systemUTC());
    }

    @Bean
    GetRecentPostsUseCase getRecentPostsUseCase(JsonFilePostStore store, PostProperties properties) {
        return new GetRecentPostsService(store, properties.recentLimit());
    }

    /**
     * With a LinkedIn token the posts come from the API; without one, from Shares.csv (ADR-0018).
     */
    @Bean
    ImportPostsUseCase importPostsUseCase(JsonFilePostStore store, PostProperties properties,
            RestClient.Builder builder) {
        PostArchive archive = properties.hasLinkedinToken()
                ? new LinkedInSnapshotArchive(linkedInApi(builder, properties), properties.publicVisibilities())
                : new LinkedInSharesCsvArchive(properties.exportFile(), properties.publicVisibilities());
        return new ImportPostsService(archive, store);
    }

    private static LinkedInApi linkedInApi(RestClient.Builder builder, PostProperties properties) {
        RestClient client = builder.clone()
                .baseUrl(properties.linkedinBaseUrl().toString())
                .defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + properties.linkedinToken())
                .build();
        return HttpServiceProxyFactory.builderFor(RestClientAdapter.create(client))
                .build()
                .createClient(LinkedInApi.class);
    }
}

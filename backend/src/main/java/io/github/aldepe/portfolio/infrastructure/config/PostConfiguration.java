package io.github.aldepe.portfolio.infrastructure.config;

import io.github.aldepe.portfolio.application.post.GetRecentPostsService;
import io.github.aldepe.portfolio.application.post.GetRecentPostsUseCase;
import io.github.aldepe.portfolio.application.post.ImportPostsService;
import io.github.aldepe.portfolio.application.post.ImportPostsUseCase;
import io.github.aldepe.portfolio.infrastructure.linkedin.LinkedInSharesCsvArchive;
import io.github.aldepe.portfolio.infrastructure.post.JsonFilePostStore;
import java.time.Clock;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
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

    @Bean
    ImportPostsUseCase importPostsUseCase(JsonFilePostStore store, PostProperties properties) {
        return new ImportPostsService(
                new LinkedInSharesCsvArchive(properties.exportFile(), properties.publicVisibilities()), store);
    }
}

package io.github.aldepe.portfolio.infrastructure.web.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
class OpenApiConfiguration {

    @Bean
    OpenAPI portfolioOpenApi() {
        return new OpenAPI().info(new Info()
                .title("Portfolio API")
                .version("v1")
                .description("Data behind my CV site: resume, projects and recent activity.")
                .license(new License().name("MIT").url("https://opensource.org/licenses/MIT")));
    }
}

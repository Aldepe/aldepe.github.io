package io.github.aldepe.portfolio.infrastructure.cli;

import io.github.aldepe.portfolio.infrastructure.export.ApiExporter;
import java.nio.file.Path;
import java.time.Clock;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.context.annotation.Profile;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.ObjectMapper;

/**
 * Starts with the app, exports the API to static files and stops the app.
 * Only active with the "export" profile, used by the publish workflow.
 */
@Component
@Profile("export")
class ExportSiteCommand implements ApplicationRunner {

    private final Environment environment;
    private final RestClient.Builder restClient;
    private final ObjectMapper objectMapper;
    private final ConfigurableApplicationContext context;
    private final Path outputDir;

    ExportSiteCommand(Environment environment, RestClient.Builder restClient, ObjectMapper objectMapper,
            ConfigurableApplicationContext context, @Value("${portfolio.export.output-dir}") Path outputDir) {
        this.environment = environment;
        this.restClient = restClient;
        this.objectMapper = objectMapper;
        this.context = context;
        this.outputDir = outputDir;
    }

    @Override
    public void run(ApplicationArguments args) {
        String baseUrl = "http://localhost:" + environment.getRequiredProperty("local.server.port");
        new ApiExporter(restClient.clone().baseUrl(baseUrl).build(), objectMapper, Clock.systemUTC())
                .export(outputDir);
        System.exit(SpringApplication.exit(context));
    }
}

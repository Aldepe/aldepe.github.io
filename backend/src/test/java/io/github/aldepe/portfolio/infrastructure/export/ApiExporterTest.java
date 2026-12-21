package io.github.aldepe.portfolio.infrastructure.export;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;

import io.github.aldepe.portfolio.application.code.port.CodeHostingSource;
import io.github.aldepe.portfolio.domain.code.CodeRepository;
import io.github.aldepe.portfolio.infrastructure.export.ApiExporter.ExportReport;
import java.io.IOException;
import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.ObjectMapper;

/**
 * Runs the exporter against the real app on a random port. Only GitHub and the translated CVs are replaced.
 */
@SpringBootTest(webEnvironment = WebEnvironment.RANDOM_PORT, properties = {
        "portfolio.resume.files.ca=file:src/test/resources/jsonresume/sample-resume.es.json",
        "portfolio.resume.files.es=file:src/test/resources/jsonresume/sample-resume.es.json"})
class ApiExporterTest {

    @LocalServerPort
    private int port;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private CodeHostingSource codeHostingSource;

    @TempDir
    Path output;

    @Test
    void exportsEveryEndpointAndSkipsTheOnesWithNothingToShow() throws IOException {
        given(codeHostingSource.publicRepositories()).willReturn(List.of(new CodeRepository("workout-api", null,
                URI.create("https://github.com/Aldepe/workout-api"), "Python", 0, 0, Instant.now(), null, false, false)));
        given(codeHostingSource.languagesOf("workout-api")).willReturn(Map.of("Python", 100L));
        given(codeHostingSource.recentCommits(10)).willReturn(List.of());
        given(codeHostingSource.contributionCalendar()).willReturn(Optional.empty());

        RestClient client = RestClient.builder().baseUrl("http://localhost:" + port).build();
        ExportReport report = new ApiExporter(client, objectMapper, Clock.systemUTC()).export(output);

        assertThat(report.exported()).contains("/api/v1/resume", "/api/v1/code/repositories",
                "/api/v1/code/languages", "/api/v1/code/commits", "/api/v1/posts");
        assertThat(report.skipped()).containsExactly("/api/v1/code/contributions");
        assertThat(Files.readString(output.resolve("api/v1/resume.json"))).contains("Delgado");
        assertThat(Files.readString(output.resolve("api/v1/code/languages.json"))).contains("Python");
        assertThat(report.exported()).contains("/api/v1/resume?lang=ca", "/api/v1/code/repositories?lang=es");
        assertThat(Files.readString(output.resolve("api/v1/resume.es.json"))).contains("Ana Prueba");
        assertThat(output.resolve("api/v1/code/repositories.ca.json")).exists();
        assertThat(output.resolve("api/v1/code/languages.ca.json")).doesNotExist();
        assertThat(Files.readString(output.resolve("api/openapi.json"))).doesNotContain("\"servers\"");
        assertThat(output.resolve("api/meta.json")).exists();
    }
}

package io.github.aldepe.portfolio.infrastructure.export;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.SerializationFeature;
import tools.jackson.databind.node.ObjectNode;

/**
 * Turns the running API into static files. It reads the OpenAPI document, calls every
 * GET endpoint without parameters and saves each answer as a JSON file with the same path.
 *
 * Endpoints that answer 404 (nothing to show) or 503 (data source down and no saved copy)
 * are skipped, so one missing section never stops the whole site from being published.
 */
public class ApiExporter {

    private static final Logger log = LoggerFactory.getLogger(ApiExporter.class);
    private static final String LANGUAGE_PARAMETER = "lang";

    private final RestClient client;
    private final ObjectMapper objectMapper;
    private final Clock clock;

    public ApiExporter(RestClient client, ObjectMapper objectMapper, Clock clock) {
        this.client = client;
        this.objectMapper = objectMapper;
        this.clock = clock;
    }

    public ExportReport export(Path outputDir) {
        ObjectNode openApi = (ObjectNode) client.get().uri("/v3/api-docs").retrieve().body(JsonNode.class);
        List<String> exported = new ArrayList<>();
        List<String> skipped = new ArrayList<>();

        for (Request request : requests(openApi)) {
            try {
                JsonNode body = client.get().uri(request.uri()).retrieve().body(JsonNode.class);
                write(outputDir, request.file(), body);
                exported.add(request.uri());
            } catch (HttpClientErrorException.NotFound | HttpServerErrorException.ServiceUnavailable e) {
                log.warn("Skipping {}: {}", request.uri(), e.getStatusCode());
                skipped.add(request.uri());
            }
        }

        // The static site cannot answer real requests, so the document must not point to a server.
        openApi.remove("servers");
        write(outputDir, "/api/openapi.json", openApi);

        ExportReport report = new ExportReport(clock.instant(), exported, skipped);
        write(outputDir, "/api/meta.json", objectMapper.valueToTree(report));
        log.info("Exported {} endpoint(s), skipped {}", exported.size(), skipped.size());
        return report;
    }

    /**
     * One request for every GET path with no placeholders left, like /api/v1/resume.
     * A path with a {@code lang} parameter also gets one request per language:
     * /api/v1/resume?lang=ca is saved as /api/v1/resume.ca.json.
     */
    private static List<Request> requests(JsonNode openApi) {
        List<Request> requests = new ArrayList<>();
        for (Map.Entry<String, JsonNode> entry : openApi.path("paths").properties()) {
            String path = entry.getKey();
            JsonNode get = entry.getValue().path("get");
            if (get.isMissingNode() || path.contains("{")) {
                continue;
            }
            requests.add(new Request(path, path + ".json"));
            for (String language : languagesOf(get)) {
                requests.add(new Request(path + "?" + LANGUAGE_PARAMETER + "=" + language, path + "." + language + ".json"));
            }
        }
        requests.sort(Comparator.comparing(Request::uri));
        return requests;
    }

    private static List<String> languagesOf(JsonNode operation) {
        for (JsonNode parameter : operation.path("parameters")) {
            if (LANGUAGE_PARAMETER.equals(parameter.path("name").asString())) {
                return parameter.path("schema").path("enum").valueStream().map(JsonNode::asString).toList();
            }
        }
        return List.of();
    }

    private record Request(String uri, String file) {
    }

    private void write(Path outputDir, String path, JsonNode content) {
        Path file = outputDir.resolve(path.substring(1));
        try {
            Files.createDirectories(file.getParent());
            objectMapper.writer(SerializationFeature.INDENT_OUTPUT).writeValue(file.toFile(), content);
        } catch (IOException e) {
            throw new IllegalStateException("Could not write " + file, e);
        }
    }

    public record ExportReport(Instant generatedAt, List<String> exported, List<String> skipped) {
    }
}

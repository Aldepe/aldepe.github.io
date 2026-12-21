package io.github.aldepe.portfolio.infrastructure.github;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.client.ClientHttpRequestExecution;
import org.springframework.http.client.ClientHttpRequestInterceptor;
import org.springframework.http.client.ClientHttpResponse;

/**
 * Remembers the ETag of each GET response and sends it back as If-None-Match.
 * When GitHub answers 304 Not Modified, the stored body is returned instead.
 * GitHub does not count 304 answers against the rate limit.
 */
public class ETagCacheInterceptor implements ClientHttpRequestInterceptor {

    private final Map<String, StoredResponse> responses = new ConcurrentHashMap<>();

    @Override
    public ClientHttpResponse intercept(HttpRequest request, byte[] body, ClientHttpRequestExecution execution)
            throws IOException {
        if (request.getMethod() != HttpMethod.GET) {
            return execution.execute(request, body);
        }
        String key = request.getURI().toString();
        StoredResponse stored = responses.get(key);
        if (stored != null) {
            request.getHeaders().setIfNoneMatch(stored.etag());
        }

        ClientHttpResponse response = execution.execute(request, body);

        if (stored != null && response.getStatusCode().isSameCodeAs(HttpStatus.NOT_MODIFIED)) {
            response.close();
            return stored.toResponse();
        }
        String etag = response.getHeaders().getETag();
        if (response.getStatusCode().is2xxSuccessful() && etag != null) {
            StoredResponse fresh = StoredResponse.read(etag, response);
            responses.put(key, fresh);
            return fresh.toResponse();
        }
        return response;
    }

    private record StoredResponse(String etag, HttpStatusCode status, HttpHeaders headers, byte[] body) {

        static StoredResponse read(String etag, ClientHttpResponse response) throws IOException {
            try (response) {
                HttpHeaders headers = new HttpHeaders();
                headers.addAll(response.getHeaders());
                return new StoredResponse(etag, response.getStatusCode(), headers, response.getBody().readAllBytes());
            }
        }

        ClientHttpResponse toResponse() {
            return new ClientHttpResponse() {
                @Override
                public HttpStatusCode getStatusCode() {
                    return status;
                }

                @Override
                public String getStatusText() {
                    return "";
                }

                @Override
                public HttpHeaders getHeaders() {
                    return headers;
                }

                @Override
                public InputStream getBody() {
                    return new ByteArrayInputStream(body);
                }

                @Override
                public void close() {
                    // Nothing to release, the body is in memory.
                }
            };
        }
    }
}
